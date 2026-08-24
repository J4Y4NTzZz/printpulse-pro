/**
 * PrintPulse Pro - Realtime Cloudflare Worker
 * High-performance edge gateway for 3D printer telemetry, command routing,
 * and duplex WebSocket synchronization between local connectors and dashboards.
 */

import { Env, ApiResponse } from './types';
import { PrinterSession } from './durable-objects/PrinterSession';
import {
  validatePrinterId,
  validateTelemetryPayload,
  validateCommandPayload,
  validateConnectPayload
} from './validation/validators';
import { authenticateRequest, unauthorizedResponse } from './middleware/auth';

// Export Durable Object class for Cloudflare runtime binding
export { PrinterSession };

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-PrintPulse-Token, X-Device-Token',
  'Access-Control-Max-Age': '86400'
};

function jsonResponse<T>(data: T, status: number = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS,
      ...extraHeaders
    }
  });
}

function errorResponse(error: string, status: number = 400, details?: unknown): Response {
  const payload: ApiResponse = {
    success: false,
    service: 'printpulse-realtime',
    timestamp: new Date().toISOString(),
    error,
    details
  };
  return jsonResponse(payload, status);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method.toUpperCase();

    // 1. Handle CORS Preflight
    if (method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: CORS_HEADERS
      });
    }

    // 2. Health & Version Endpoints
    if (method === 'GET' && path === '/health') {
      return jsonResponse({
        status: 'ok',
        service: 'printpulse-realtime'
      });
    }

    if (method === 'GET' && path === '/version') {
      return jsonResponse({
        service: env.SERVICE_NAME || 'printpulse-realtime',
        version: '0.1.0',
        environment: env.ENVIRONMENT || 'development',
        apiVersion: env.API_VERSION || 'v1',
        timestamp: new Date().toISOString()
      });
    }

    // 3. Match Route Patterns: /api/printers/:printerId/* and /ws/:printerId
    const printerApiRegex = /^\/api\/printers\/([^/]+)\/(connect|telemetry|command|state|ws)$/;
    const wsRegex = /^\/ws\/([^/]+)$/;

    const apiMatch = path.match(printerApiRegex);
    const wsMatch = path.match(wsRegex);

    if (apiMatch || wsMatch) {
      const printerIdParam = apiMatch ? apiMatch[1] : wsMatch![1];
      const action = apiMatch ? apiMatch[2] : 'ws';

      // Validate printerId format
      const idValidation = validatePrinterId(printerIdParam);
      if (!idValidation.isValid || !idValidation.data) {
        return errorResponse('Invalid printerId in URL path.', 400, idValidation.errors);
      }
      const printerId = idValidation.data;

      // Authenticate inbound request
      const auth = await authenticateRequest(request, env, printerId);
      if (!auth.isAuthenticated) {
        return unauthorizedResponse(auth.error || 'Authentication required.');
      }

      // Resolve or instantiate Durable Object instance for this printer ID
      const doId = env.PRINTER_SESSION.idFromName(printerId);
      const sessionStub = env.PRINTER_SESSION.get(doId);

      // --- Route: WebSocket Upgrade (/api/printers/:printerId/ws or /ws/:printerId) ---
      if (action === 'ws') {
        if (request.headers.get('Upgrade') !== 'websocket') {
          return errorResponse('Expected WebSocket upgrade request.', 426);
        }
        const forwardUrl = new URL(request.url);
        forwardUrl.pathname = '/session/websocket';
        forwardUrl.searchParams.set('printerId', printerId);
        return sessionStub.fetch(new Request(forwardUrl.toString(), request));
      }

      // --- Route: POST /api/printers/:printerId/connect ---
      if (action === 'connect' && method === 'POST') {
        let body: unknown = {};
        try {
          const text = await request.text();
          if (text.trim().length > 0) {
            body = JSON.parse(text);
          }
        } catch {
          return errorResponse('Malformed JSON in request body.', 400);
        }

        const connectVal = validateConnectPayload(body);
        if (!connectVal.isValid) {
          return errorResponse('Invalid connect payload structure.', 400, connectVal.errors);
        }

        return jsonResponse({
          success: true,
          printerId,
          connection: 'development',
          service: 'printpulse-realtime',
          connectorType: connectVal.data?.connectorType || 'simulated',
          message: 'Development connection established. Outbound session ready for telemetry.',
          timestamp: new Date().toISOString()
        });
      }

      // --- Route: POST /api/printers/:printerId/telemetry ---
      if (action === 'telemetry' && method === 'POST') {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return errorResponse('Malformed JSON in telemetry request body.', 400);
        }

        const telemetryVal = validateTelemetryPayload(body);
        if (!telemetryVal.isValid || !telemetryVal.data) {
          return errorResponse('Invalid telemetry payload format.', 400, telemetryVal.errors);
        }

        // Forward to Durable Object to update state and broadcast to WebSockets
        const doUrl = new URL(request.url);
        doUrl.pathname = '/session/telemetry';
        doUrl.searchParams.set('printerId', printerId);

        const doRes = await sessionStub.fetch(
          new Request(doUrl.toString(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(telemetryVal.data)
          })
        );

        const doResData = await doRes.json();
        return jsonResponse({
          success: true,
          printerId,
          message: 'Telemetry accepted and processed.',
          timestamp: new Date().toISOString(),
          details: doResData
        });
      }

      // --- Route: POST /api/printers/:printerId/command ---
      if (action === 'command' && method === 'POST') {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return errorResponse('Malformed JSON in command request body.', 400);
        }

        const cmdVal = validateCommandPayload(body);
        if (!cmdVal.isValid || !cmdVal.data) {
          return errorResponse('Invalid command payload format.', 400, cmdVal.errors);
        }

        // Forward to Durable Object session to queue or dispatch
        const doUrl = new URL(request.url);
        doUrl.pathname = '/session/command';
        doUrl.searchParams.set('printerId', printerId);

        const doRes = await sessionStub.fetch(
          new Request(doUrl.toString(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(cmdVal.data)
          })
        );

        const doResData = await doRes.json();
        return jsonResponse(doResData);
      }

      // --- Route: GET /api/printers/:printerId/state ---
      if (action === 'state' && method === 'GET') {
        const doUrl = new URL(request.url);
        doUrl.pathname = '/session/state';
        doUrl.searchParams.set('printerId', printerId);
        return sessionStub.fetch(new Request(doUrl.toString(), request));
      }

      return errorResponse(`Method ${method} not allowed for endpoint /api/printers/${printerId}/${action}.`, 405);
    }

    // 4. Default 404
    return errorResponse(`Endpoint not found: ${method} ${path}`, 404);
  }
};
