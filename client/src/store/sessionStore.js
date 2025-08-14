import { create } from 'zustand';
import { createSession, deleteSession, listSessions } from '../api';
import { terminalRegistry } from './terminalRegistry';

export const useSessionStore = create((set, get) => ({
  sessions: [],
  loading: false,
  currentId: null,
  sessionCwds: {},
  creating: false,

  refreshSessions: async () => {
    set({ loading: true });
    try {
      const data = await listSessions();
      set((state) => {
        const newState = { sessions: data, loading: false };
        if (data.length && !state.currentId) newState.currentId = data[0].id;
        if (!data.find(s => s.id === state.currentId)) newState.currentId = data[0]?.id || null;
        return newState;
      });
    } catch (e) {
      console.error('Failed to load sessions:', e);
      // You might want to add a toast/notification here later
    } finally {
      set({ loading: false });
    }
  },

  createAndSetSession: async (payload) => {
    set({ creating: true });
    try {
      const s = await createSession(payload);
      await get().refreshSessions(); // Refresh to include new session
      set((state) => {
        const newSessionCwds = payload?.cwd ? { ...state.sessionCwds, [s.id]: payload.cwd } : state.sessionCwds;
        return { currentId: s.id, sessionCwds: newSessionCwds };
      });
      // You might want to add a toast/notification here later
    } catch (e) {
      console.error('Failed to create session:', e);
      // You might want to add a toast/notification here later
    } finally {
      set({ creating: false });
    }
  },

  deleteAndRemoveSession: async (id) => {
    try {
      await deleteSession(id);
      await get().refreshSessions(); // Refresh to ensure correct state after deletion
      try { terminalRegistry.disposeSession(id) } catch {}
      set((state) => {
        const newSessionCwds = { ...state.sessionCwds };
        delete newSessionCwds[id];
        return { sessionCwds: newSessionCwds };
      });
      // You might want to add a toast/notification here later
    } catch (e) {
      console.error('Failed to delete session:', e);
      // You might want to add a toast/notification here later
    }
  },

  setCurrentSession: (id) => set({ currentId: id }),
}));
