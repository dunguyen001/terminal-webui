# Terminal Web UI

Web app to manage and run terminal sessions in the browser. React frontend + Node.js backend using PTY and WebSockets.

## Structure

- `server/`: Express REST API + WebSocket + `node-pty` session manager.
- `client/`: React + Vite + `xterm` terminal UI.

## Features

- Create multiple shell sessions from the browser
- Stream terminal I/O over WebSocket
- List, select and close sessions
- Basic terminal rendering with `xterm.js`

## Prerequisites

- Node.js 18+
- macOS/Linux recommended (Windows supported with PowerShell)

## Setup

Install dependencies (requires network access):

```bash
# With pnpm workspaces (recommended)
pnpm install

# Or with npm in each package
cd server && npm install
cd ../client && npm install
```

## Run

Dev mode with pnpm (runs server + client):

```bash
pnpm dev
# Server: http://localhost:3001  |  Client: http://localhost:5173
```

Start individually with npm:

```bash
cd server && npm start        # backend
cd ../client && npm run dev   # frontend
```

The client is configured to call the server at `http://localhost:3001` (override via `VITE_API_BASE`).

## API

- `GET /api/sessions` — list sessions
- `POST /api/sessions` — create a session
- `DELETE /api/sessions/:id` — close a session
- `WS /ws/sessions/:id` — bidirectional terminal stream

## Notes

- Resize support is basic (auto-fit on window resize). Hook `POST /api/sessions/:id/resize` from the client if you need exact pty sizing.
- Sessions are in-memory and end when the server exits. Add persistence if needed.

### Optional: Directory Picker (server-side)

To enable the Working directory picker UI (browses server directories only), start the server with:

```bash
ALLOW_FS_BROWSE=1 FS_BASE_DIR="$(pwd)" pnpm -C server dev
```

- `ALLOW_FS_BROWSE=1`: turn on limited server-side browsing API.
- `FS_BASE_DIR`: root directory the browser can see (defaults to server `cwd`).
