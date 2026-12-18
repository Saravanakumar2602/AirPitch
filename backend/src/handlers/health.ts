import type { HealthResponse } from '@airpitch/shared';
import { loadEnv } from '../config/env.js';

export interface ApiGatewayHttpResult {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

export function getHealthStatus(now: Date = new Date()): HealthResponse {
  const env = loadEnv();
  const mode = env.AIRPITCH_MODE === 'live' && env.OPENAQ_API_KEY.length > 0 ? 'live' : 'demo';

  return {
    status: 'ok',
    service: 'airpitch-api',
    mode,
    timestampUtc: now.toISOString()
  };
}

export async function handler(): Promise<ApiGatewayHttpResult> {
  const payload = getHealthStatus();

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify(payload)
  };
}
