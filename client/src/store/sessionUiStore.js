// Simple per-session UI store for command textarea and options

export class SessionUIStore {
  constructor() {
    this.map = new Map() // sessionId -> { textareaValue, enterToExecute, appendNewline }
    this.defaultState = { textareaValue: '', enterToExecute: false, appendNewline: true }
  }

  get(sessionId) {
    if (!this.map.has(sessionId)) this.map.set(sessionId, { ...this.defaultState })
    return this.map.get(sessionId)
  }

  set(sessionId, patch) {
    const cur = this.get(sessionId)
    this.map.set(sessionId, { ...cur, ...patch })
  }
}

export const sessionUIStore = new SessionUIStore()
