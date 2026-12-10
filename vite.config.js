import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function getLanIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

function localSyncPlugin() {
  const dataDir = path.resolve(process.cwd(), 'data');
  const dataFile = path.join(dataDir, 'complaints.json');
  const patrolFile = path.join(dataDir, 'patrols.json');

  const handleJsonEndpoint = (filePath, emptyPayload, req, res) => {
    if (req.method === 'GET') {
      try {
        if (fs.existsSync(filePath)) {
          const raw = fs.readFileSync(filePath, 'utf-8');
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(raw);
          return;
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(emptyPayload));
      } catch (err) {
        res.statusCode = 500;
        res.end(JSON.stringify({ error: String(err) }));
      }
      return;
    }

    if (req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
          }
          fs.writeFileSync(filePath, JSON.stringify(parsed, null, 2), 'utf-8');
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: true, savedAt: new Date().toISOString() }));
        } catch (err) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: String(err) }));
        }
      });
      return;
    }

    res.statusCode = 405;
    res.end('Method Not Allowed');
  };

  return {
    name: 'seongnam-trail-sync-api',
    configureServer(server) {
      server.middlewares.use('/api/network-info', (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            ips: getLanIps(),
            port: server.config.server.port || 5173,
          })
        );
      });

      server.middlewares.use('/api/complaints', (req, res) =>
        handleJsonEndpoint(dataFile, { complaints: null }, req, res)
      );

      server.middlewares.use('/api/patrols', (req, res) =>
        handleJsonEndpoint(patrolFile, { patrols: null }, req, res)
      );
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), localSyncPlugin()],
  server: {
    port: 5173,
    host: true,
  },
});
