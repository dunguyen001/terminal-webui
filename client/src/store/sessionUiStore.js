// Per-session UI store with Zustand
import { create } from 'zustand'

export const defaultSessionUI = { textareaValue: '', enterToExecute: false, appendNewline: true }

export const useSessionUIStore = create((set, get) => ({
  map: {}, // sessionId -> SessionUIState
  setPatch(sessionId, patch) {
    const cur = get().map[sessionId] || defaultSessionUI
    set({ map: { ...get().map, [sessionId]: { ...cur, ...patch } } })
  },
}))
