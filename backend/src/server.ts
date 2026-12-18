import http from 'node:http';
import { loadEnv } from './config/env.js';
import { getHealthStatus } from './handlers/health.js';

const env = loadEnv();

const server = http.createServer((req, res) => {
  const url = req.url ?? '/';
  const method = req.method ?? 'GET';

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (method === 'GET' && (url === '/health' || url === '/api/health')) {
    const payload = getHealthStatus();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(payload));
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(
    JSON.stringify({
      error: {
        code: 'NOT_FOUND',
        message: `Route ${method} ${url} not found`
      }
    })
  );
});

server.listen(env.PORT, () => {
  console.log(
    JSON.stringify({
      level: 'info',
      message: 'AirPitch backend dev server listening',
      port: env.PORT,
      mode: env.AIRPITCH_MODE
    })
  );
});
