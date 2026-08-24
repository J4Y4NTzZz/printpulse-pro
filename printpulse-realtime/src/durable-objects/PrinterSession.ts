/**
 * PrintPulse Pro - PrinterSession Durable Object
 * Single-point-of-coordination for a specific 3D printer's live telemetry,
 * active WebSocket sessions (Connector & Dashboard clients), and state caching.
 */

import {
  Env,
  NormalizedPrinterTelemetry,
  PrinterCommandPayload,
  PrinterStatus,
  WsMessage
} from '../types';
import { validateTelemetryPayload, validateCommandPayload } from '../validation/validators';

interface SessionState {
  printerId: string;
  status: PrinterStatus;
  lastTelemetry: NormalizedPrinterTelemetry | null;
  lastSeen: string | null;
  connectedClientsCount: number;
  connectorConnected: boolean;
}

export class PrinterSession implements DurableObject {
  private state: DurableObjectState;
  private env: Env;
  private printerId: string = '';
  private status: PrinterStatus = 'idle';
  private lastTelemetry: NormalizedPrinterTelemetry | null = null;
  private lastSeen: string | null = null;

  // Active WebSocket clients (dashboard subscribers and connector nodes)
  private sockets: Set<WebSocket> = new Set();
  private connectorSocket: WebSocket | null = null;

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;

    // Load any persisted state on startup
    this.state.blockConcurrencyWhile(async () => {
      const stored = await this.state.storage.get<SessionState>('session_state');
      if (stored) {
        this.printerId = stored.printerId || '';
        this.status = stored.status || 'idle';
        this.lastTelemetry = stored.lastTelemetry || null;
        this.lastSeen = stored.lastSeen || null;
      }
    });
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Extract printerId from query if present
    const qPrinterId = url.searchParams.get('printerId');
    if (qPrinterId && !this.printerId) {
      this.printerId = qPrinterId;
    }

    // 1. WebSocket Upgrade Handler
    if (request.headers.get('Upgrade') === 'websocket') {
      return this.handleWebSocketUpgrade(request, url);
    }

    // 2. HTTP State Query
    if (request.method === 'GET' && path.endsWith('/state')) {
      return new Response(
        JSON.stringify({
          success: true,
          printerId: this.printerId,
          status: this.status,
          lastSeen: this.lastSeen,
          lastTelemetry: this.lastTelemetry,
          connectorConnected: this.connectorSocket !== null,
          connectedSubscribers: this.sockets.size
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 3. HTTP Telemetry Ingest
    if (request.method === 'POST' && path.endsWith('/telemetry')) {
      try {
        const body = await request.json();
        const validation = validateTelemetryPayload(body);
        if (!validation.isValid || !validation.data) {
          return new Response(
            JSON.stringify({ success: false, errors: validation.errors }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }

        await this.updateTelemetry(validation.data);

        return new Response(
          JSON.stringify({
            success: true,
            message: 'Telemetry received and broadcasted.',
            timestamp: new Date().toISOString()
          }),
          { headers: { 'Content-Type': 'application/json' } }
        );
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'Invalid JSON payload';
        return new Response(
          JSON.stringify({ success: false, error: errorMsg }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // 4. HTTP Command Dispatch
    if (request.method === 'POST' && path.endsWith('/command')) {
      try {
        const body = await request.json();
        const validation = validateCommandPayload(body);
        if (!validation.isValid || !validation.data) {
          return new Response(
            JSON.stringify({ success: false, errors: validation.errors }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }

        const result = await this.dispatchCommand(validation.data);

        return new Response(
          JSON.stringify(result),
          { headers: { 'Content-Type': 'application/json' } }
        );
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'Invalid JSON payload';
        return new Response(
          JSON.stringify({ success: false, error: errorMsg }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    return new Response('Not Found', { status: 404 });
  }

  /**
   * Handle WebSocket handshake and connection lifecycle
   */
  private async handleWebSocketUpgrade(request: Request, url: URL): Promise<Response> {
    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];

    const clientType = url.searchParams.get('client') || 'subscriber'; // 'connector' or 'subscriber'

    server.accept();
    this.sockets.add(server);

    if (clientType === 'connector') {
      this.connectorSocket = server;
    }

    // Send initial greeting / state snapshot
    const initialGreeting: WsMessage = {
      type: 'auth_ack',
      printerId: this.printerId,
      timestamp: new Date().toISOString(),
      payload: {
        status: this.status,
        lastTelemetry: this.lastTelemetry
      }
    };
    server.send(JSON.stringify(initialGreeting));

    // Listen to messages
    server.addEventListener('message', async (event: MessageEvent) => {
      try {
        const rawData = typeof event.data === 'string' ? event.data : new TextDecoder().decode(event.data as ArrayBuffer);
        const msg = JSON.parse(rawData) as WsMessage;

        await this.handleWsMessage(server, msg);
      } catch (err) {
        server.send(
          JSON.stringify({
            type: 'event',
            timestamp: new Date().toISOString(),
            payload: { error: 'Malformed WebSocket JSON message' }
          })
        );
      }
    });

    const closeHandler = () => {
      this.sockets.delete(server);
      if (this.connectorSocket === server) {
        this.connectorSocket = null;
        this.broadcast({
          type: 'event',
          printerId: this.printerId,
          timestamp: new Date().toISOString(),
          payload: { event: 'connector_disconnected' }
        });
      }
    };

    server.addEventListener('close', closeHandler);
    server.addEventListener('error', closeHandler);

    return new Response(null, {
      status: 101,
      webSocket: client
    } as unknown as ResponseInit);
  }

  /**
   * Process incoming WebSocket message frame
   */
  private async handleWsMessage(socket: WebSocket, msg: WsMessage): Promise<void> {
    switch (msg.type) {
      case 'ping':
        socket.send(
          JSON.stringify({
            type: 'pong',
            timestamp: new Date().toISOString(),
            payload: { ok: true }
          })
        );
        break;

      case 'telemetry': {
        const val = validateTelemetryPayload(msg.payload);
        if (val.isValid && val.data) {
          await this.updateTelemetry(val.data);
          socket.send(
            JSON.stringify({
              type: 'telemetry_ack',
              timestamp: new Date().toISOString(),
              payload: { ok: true }
            })
          );
        } else {
          socket.send(
            JSON.stringify({
              type: 'telemetry_ack',
              timestamp: new Date().toISOString(),
              payload: { ok: false, errors: val.errors }
            })
          );
        }
        break;
      }

      case 'command': {
        const val = validateCommandPayload(msg.payload);
        if (val.isValid && val.data) {
          const result = await this.dispatchCommand(val.data);
          socket.send(
            JSON.stringify({
              type: 'command_ack',
              timestamp: new Date().toISOString(),
              payload: result
            })
          );
        }
        break;
      }

      default:
        break;
    }
  }

  /**
   * Ingest and broadcast new telemetry snapshot
   */
  private async updateTelemetry(telemetry: NormalizedPrinterTelemetry): Promise<void> {
    this.lastTelemetry = telemetry;
    this.lastSeen = new Date().toISOString();
    if (telemetry.status) {
      this.status = telemetry.status;
    }

    // Persist latest state to Durable Object storage
    await this.state.storage.put('session_state', {
      printerId: this.printerId,
      status: this.status,
      lastTelemetry: this.lastTelemetry,
      lastSeen: this.lastSeen,
      connectedClientsCount: this.sockets.size,
      connectorConnected: this.connectorSocket !== null
    });

    // Broadcast to all active subscribers
    this.broadcast({
      type: 'telemetry',
      printerId: this.printerId,
      timestamp: this.lastSeen,
      payload: telemetry
    });
  }

  /**
   * Dispatch remote command to local connector or development simulator
   */
  private async dispatchCommand(command: PrinterCommandPayload): Promise<Record<string, unknown>> {
    const timestamp = new Date().toISOString();

    // If a physical/local connector is connected via WebSocket, forward the command
    if (this.connectorSocket) {
      this.connectorSocket.send(
        JSON.stringify({
          type: 'command',
          printerId: this.printerId,
          timestamp,
          payload: command
        })
      );
      return {
        success: true,
        printerId: this.printerId,
        command: command.command,
        dispatchedTo: 'local_connector',
        message: `Command "${command.command}" forwarded to active connector.`,
        timestamp
      };
    }

    // Otherwise return development foundation response
    return {
      success: true,
      printerId: this.printerId,
      command: command.command,
      dispatchedTo: 'development_stub',
      message: `Command "${command.command}" accepted in development mode (no hardware connected).`,
      timestamp
    };
  }

  /**
   * Broadcast message to all active WebSocket clients
   */
  private broadcast(message: WsMessage): void {
    const serialized = JSON.stringify(message);
    for (const ws of this.sockets) {
      try {
        ws.send(serialized);
      } catch {
        this.sockets.delete(ws);
      }
    }
  }
}
