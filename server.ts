import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { initDatabase } from './server/db.ts';
import { verifySessionToken, type UserRole } from './server/auth.ts';
import { registerApiRoutes, type BroadcastFn } from './server/routes.ts';

async function startServer(): Promise<void> {
  initDatabase();

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  interface AuthedSocket {
    ws: WebSocket;
    userId: number;
    role: UserRole;
  }

  const authedClients = new Set<AuthedSocket>();

  wss.on('connection', (ws) => {
    let clientRecord: AuthedSocket | null = null;

    const authTimeout = setTimeout(() => {
      if (!clientRecord && ws.readyState === WebSocket.OPEN) {
        ws.close(4001, 'Kimlik doğrulama zaman aşımı');
      }
    }, 5000);

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as { type?: string; token?: string };
        if (msg.type === 'auth' && typeof msg.token === 'string') {
          const user = verifySessionToken(msg.token);
          if (!user) {
            ws.close(4003, 'Geçersiz oturum');
            return;
          }
          clearTimeout(authTimeout);
          clientRecord = { ws, userId: user.id, role: user.role };
          authedClients.add(clientRecord);
          ws.send(JSON.stringify({ type: 'auth:ok', role: user.role }));
        }
      } catch {
        // Ignore malformed messages
      }
    });

    ws.on('close', () => {
      clearTimeout(authTimeout);
      if (clientRecord) {
        authedClients.delete(clientRecord);
      }
    });
  });

  const broadcast: BroadcastFn = (event) => {
    const payload = JSON.stringify({ type: event.type });
    for (const client of authedClients) {
      if (client.ws.readyState !== WebSocket.OPEN) continue;
      if (!event.targetRoles.includes(client.role)) continue;
      if (event.targetUserId && client.userId !== event.targetUserId) continue;
      client.ws.send(payload);
    }
  };

  registerApiRoutes(app, broadcast);

  // Unknown /api routes return JSON 404 instead of SPA fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API uç noktası bulunamadı.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
