import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import { WebSocketServer } from 'ws';
import os from 'os';
import pty from 'node-pty';
import { v4 as uuidv4 } from 'uuid';

const PORT = process.env.PORT || 3001;
const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

// In-memory session store
const sessions = new Map(); // id -> { id, name, pty, createdAt }

function getDefaultShell() {
  if (process.platform === 'win32') return process.env.COMSPEC || 'powershell.exe';
  return process.env.SHELL || '/bin/bash';
}

function createSession({ name, shell, cols = 80, rows = 24, cwd = process.cwd() } = {}) {
  const id = uuidv4();
  const spawnShell = shell || getDefaultShell();
  const env = { ...process.env };
  const term = pty.spawn(spawnShell, [], {
    name: 'xterm-color',
    cols,
    rows,
    cwd,
    env,
  });
  const session = { id, name: name || `session-${id.slice(0, 6)}`, pty: term, createdAt: new Date().toISOString() };
  sessions.set(id, session);

  term.onExit(() => {
    sessions.delete(id);
  });

  return session;
}

// REST API
app.get('/api/sessions', (_req, res) => {
  const list = Array.from(sessions.values()).map(({ id, name, createdAt }) => ({ id, name, createdAt }));
  res.json(list);
});

app.post('/api/sessions', (req, res) => {
  try {
    const { name, shell, cols, rows, cwd } = req.body || {};
    const session = createSession({ name, shell, cols, rows, cwd });
    res.status(201).json({ id: session.id, name: session.name, createdAt: session.createdAt });
  } catch (e) {
    res.status(500).json({ error: e?.message || 'Failed to create session' });
  }
});

app.delete('/api/sessions/:id', (req, res) => {
  const { id } = req.params;
  const session = sessions.get(id);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  try {
    session.pty.kill();
  } catch {}
  sessions.delete(id);
  res.json({ ok: true });
});

app.post('/api/sessions/:id/resize', (req, res) => {
  const { id } = req.params;
  const { cols, rows } = req.body || {};
  const session = sessions.get(id);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (typeof cols === 'number' && typeof rows === 'number') {
    try {
      session.pty.resize(cols, rows);
    } catch (e) {
      return res.status(500).json({ error: e?.message || 'Resize failed' });
    }
  }
  res.json({ ok: true });
});

// Upgrade HTTP -> WS for terminal streaming
server.on('upgrade', (request, socket, head) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const match = url.pathname.match(/^\/ws\/sessions\/(.+)$/);
  if (!match) {
    socket.destroy();
    return;
  }
  const sessionId = match[1];
  const session = sessions.get(sessionId);
  if (!session) {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit('connection', ws, request, sessionId);
  });
});

wss.on('connection', (ws, _req, sessionId) => {
  const session = sessions.get(sessionId);
  if (!session) {
    ws.close();
    return;
  }

  const { pty: term } = session;

  const onData = (data) => {
    try {
      ws.send(data);
    } catch {}
  };
  term.onData(onData);

  ws.on('message', (msg) => {
    try {
      const str = msg.toString();
      // Support JSON control messages in future; for now raw input
      term.write(str);
    } catch {}
  });

  ws.on('close', () => {
    try {
      term.off('data', onData);
    } catch {}
  });
});

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
  console.log('Endpoints: GET/POST /api/sessions, DELETE /api/sessions/:id, WS /ws/sessions/:id');
  console.log(`Default shell: ${getDefaultShell()} (${os.platform()})`);
});

