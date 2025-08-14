const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001';

export async function listSessions() {
  const res = await fetch(`${API_BASE}/api/sessions`);
  if (!res.ok) throw new Error('Failed to list sessions');
  return res.json();
}

export async function createSession(payload = {}) {
  const res = await fetch(`${API_BASE}/api/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to create session');
  return res.json();
}

export async function deleteSession(id) {
  const res = await fetch(`${API_BASE}/api/sessions/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete session');
  return res.json();
}

export function wsUrlForSession(id) {
  const base = (import.meta.env.VITE_API_BASE || 'http://localhost:3001').replace(/^http/, 'ws');
  return `${base}/ws/sessions/${id}`;
}

