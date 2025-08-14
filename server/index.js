import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import { WebSocketServer } from 'ws';
import os from 'os';
import pty from '@lydell/node-pty';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs/promises';
import path from 'path';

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

  console.log(`[createSession] Attempting to spawn PTY with cwd: ${cwd}`); // <--- Thêm dòng này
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

app.post('/api/sessions', async (req, res) => {
  try {
    let { name, shell, cols, rows, cwd } = req.body || {};
    if (typeof cwd === 'string' && cwd.trim()) {
      // Expand ~ to home and resolve non-absolute paths from base dir
      if (cwd.startsWith('~')) cwd = path.join(os.homedir(), cwd.slice(1));
      cwd = path.resolve(cwd);

      console.log(`Creating session with cwd: ${cwd}`, cwd);
      // Validate directory exists
      try {
        const st = await fs.stat(cwd);
        if (!st.isDirectory()) return res.status(400).json({ error: 'Working directory is not a directory' });
      } catch {
        return res.status(400).json({ error: 'Working directory not found' });
      }
    } else {
      cwd = undefined;
    }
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
// Optional, secure file-system browsing for selecting server-side directories
const FS_BROWSE_ENABLED = process.env.ALLOW_FS_BROWSE === '1';
// Allow full-device browsing by default; override with FS_BASE_DIR if needed
const FS_BASE_DIR = path.resolve(process.env.FS_BASE_DIR || path.parse(process.cwd()).root);

function isWithinBase(p) {
  const rel = path.relative(FS_BASE_DIR, p);
  return !rel.startsWith('..') && !path.isAbsolute(rel);
}

app.get('/api/fs', async (req, res) => {
  // if (!FS_BROWSE_ENABLED) return res.status(403).json({ error: 'FS browsing disabled' });
  try {
    const q = (req.query.path || '').toString();
    let target = q ? path.resolve(q) : FS_BASE_DIR;
    // Removed: if (!isWithinBase(target)) target = FS_BASE_DIR;

    const dirents = await fs.readdir(target, { withFileTypes: true });
    const dirs = dirents.filter(d => d.isDirectory()).map(d => ({
      name: d.name,
      path: path.join(target, d.name),
      type: 'dir',
    })).sort((a, b) => a.name.localeCompare(b.name));

    let parent = null;
    const parentPath = path.dirname(target);
    // Removed: if (isWithinBase(parentPath)) parent = parentPath;
    parent = parentPath;
    
    // Ensure parent is not the same as target or already at root
    if (parent === target || parent === path.parse(target).root && target !== path.parse(target).root) {
        parent = null;
    }
    // Set parent to root if current is a direct child of root
    if (target !== path.parse(target).root && parent === path.parse(target).root) {
        parent = path.parse(target).root;
    }


    res.json({ base: FS_BASE_DIR, path: target, parent, entries: dirs });
  } catch (e) {
    res.status(500).json({ error: e?.message || 'Failed to list directories' });
  }
});
