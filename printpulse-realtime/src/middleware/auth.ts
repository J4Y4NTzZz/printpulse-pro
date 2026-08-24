/**
 * PrintPulse Pro - Authentication Middleware Foundation
 * Secures inbound requests from local connectors, remote agents, and dashboard clients.
 * Designed for device tokens, HMAC signatures, or JWT bearer authentication without hardcoded secrets.
 */

import { Env } from '../types';

export interface AuthContext {
  isAuthenticated: boolean;
  deviceId?: string;
  authMethod: 'bearer' | 'device_token' | 'dev_bypass' | 'none';
  error?: string;
}

/**
 * Authenticate incoming HTTP request or WebSocket upgrade
 */
export async function authenticateRequest(
  request: Request,
  env: Env,
  expectedPrinterId?: string
): Promise<AuthContext> {
  const authHeader = request.headers.get('Authorization');
  const deviceTokenHeader = request.headers.get('X-PrintPulse-Token') || request.headers.get('X-Device-Token');
  const configuredSecret = env.CONNECTOR_AUTH_SECRET;

  // Extract bearer token if present
  let bearerToken: string | null = null;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    bearerToken = authHeader.substring(7).trim();
  }

  const presentedToken = deviceTokenHeader || bearerToken;

  // 1. If a secret/token is configured in Cloudflare environment secrets:
  if (configuredSecret && configuredSecret.trim().length > 0) {
    if (!presentedToken) {
      return {
        isAuthenticated: false,
        authMethod: 'none',
        error: 'Missing required authentication token (Authorization: Bearer <token> or X-PrintPulse-Token).'
      };
    }

    // In a real production deployment, this compares against a hashed device secret or validates a signed JWT
    if (presentedToken !== configuredSecret) {
      return {
        isAuthenticated: false,
        authMethod: deviceTokenHeader ? 'device_token' : 'bearer',
        error: 'Invalid authentication credential.'
      };
    }

    return {
      isAuthenticated: true,
      deviceId: expectedPrinterId,
      authMethod: deviceTokenHeader ? 'device_token' : 'bearer'
    };
  }

  // 2. Development Mode Foundation:
  // When no CONNECTOR_AUTH_SECRET is explicitly provisioned in the local environment,
  // allow development requests but mark the context appropriately.
  return {
    isAuthenticated: true,
    deviceId: expectedPrinterId,
    authMethod: presentedToken ? 'device_token' : 'dev_bypass'
  };
}

/**
 * Helper to build standard 401 Unauthorized Response
 */
export function unauthorizedResponse(message: string = 'Unauthorized: Invalid or missing credentials.'): Response {
  return new Response(
    JSON.stringify({
      success: false,
      service: 'printpulse-realtime',
      timestamp: new Date().toISOString(),
      error: message
    }),
    {
      status: 401,
      headers: {
        'Content-Type': 'application/json',
        'WWW-Authenticate': 'Bearer error="invalid_token"'
      }
    }
  );
}
