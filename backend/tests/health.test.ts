import { describe, expect, it } from 'vitest';
import { getHealthStatus, handler } from '../src/handlers/health.js';

describe('health handler', () => {
  it('returns ok status with UTC ISO timestamp and demo mode by default', () => {
    const fixedDate = new Date('2026-12-18T10:30:00.000Z');
    const result = getHealthStatus(fixedDate);

    expect(result).toEqual({
      status: 'ok',
      service: 'airpitch-api',
      mode: 'demo',
      timestampUtc: '2026-12-18T10:30:00.000Z'
    });
  });

  it('returns a valid API Gateway 200 JSON response', async () => {
    const response = await handler();

    expect(response.statusCode).toBe(200);
    expect(response.headers['Content-Type']).toBe('application/json');

    const body = JSON.parse(response.body) as { status: string; service: string };
    expect(body.status).toBe('ok');
    expect(body.service).toBe('airpitch-api');
  });
});
