import { Terminal } from 'xterm'
import { FitAddon } from 'xterm-addon-fit'
import 'xterm/css/xterm.css'
import { wsUrlForSession } from '../api'

// Simple in-memory registry to persist a Terminal and WebSocket per session
// Keeps scrollback history and continues receiving output while inactive.

const MAX_SCROLLBACK = 5000

class SessionTerminal {
  constructor(id, initialCwd, theme) {
    this.id = id
    this.initialCwd = initialCwd
    this.theme = theme
    this.term = new Terminal({
      convertEol: true,
      cursorBlink: true,
      scrollback: MAX_SCROLLBACK,
      fontFamily:
        'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
      theme,
    })
    this.fit = new FitAddon()
    this.term.loadAddon(this.fit)
    this.ws = null
    this.initCdSent = false
    this.dataDisposable = null
    this.attachedContainer = null
    this._openWebSocket()
  }

  _openWebSocket() {
    const ws = new WebSocket(wsUrlForSession(this.id))
    ws.binaryType = 'arraybuffer'

    ws.onmessage = (ev) => {
      const data =
        typeof ev.data === 'string' ? ev.data : new TextDecoder().decode(ev.data)
      this.term.write(data)
      if (!this.initCdSent && this.initialCwd && typeof this.initialCwd === 'string') {
        const quoted = this.initialCwd.replace(/\"/g, '\\"')
        const cmd = `cd \"${quoted}\"\r\n`
        try {
          ws.send(cmd)
        } catch {}
        this.initCdSent = true
      }
    }

    ws.onopen = () => {
      // Fallback if first output didn't arrive yet
      if (this.initialCwd && typeof this.initialCwd === 'string') {
        setTimeout(() => {
          if (!this.initCdSent && ws.readyState === WebSocket.OPEN) {
            const quoted = this.initialCwd.replace(/\"/g, '\\"')
            const cmd = `cd \"${quoted}\"\r\n`
            try {
              ws.send(cmd)
            } catch {}
            this.initCdSent = true
          }
        }, 100)
      }
    }

    ws.onerror = () => {
      this.term.writeln('\r\n[connection error]')
    }

    ws.onclose = () => {
      this.term.writeln('\r\n[disconnected]')
    }

    this.dataDisposable = this.term.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(data)
        } catch {}
      }
    })

    this.ws = ws
  }

  attach(container) {
    // If already opened, move the element if needed; otherwise open fresh
    if (!this.term.element) {
      this.term.open(container)
    } else if (this.term.element.parentElement !== container) {
      container.appendChild(this.term.element)
    }

    this.attachedContainer = container
    try {
      this.fit.fit()
    } catch {}
    this.term.focus()
  }

  detach(container) {
    if (this.term && this.term.element && this.term.element.parentElement === container) {
      try {
        container.removeChild(this.term.element)
      } catch {}
    }
    if (this.attachedContainer === container) this.attachedContainer = null
  }

  setTheme(theme) {
    this.theme = theme
    try {
      this.term.options = { ...this.term.options, theme }
    } catch {}
  }

  dispose() {
    try {
      if (this.dataDisposable) this.dataDisposable.dispose()
    } catch {}
    try {
      if (this.ws) this.ws.close()
    } catch {}
    try {
      this.term?.dispose()
    } catch {}
    this.ws = null
    this.attachedContainer = null
  }
}

class TerminalRegistry {
  constructor() {
    this.map = new Map() // sessionId -> SessionTerminal
  }

  themeForAppearance(appearance) {
    return appearance === 'dark'
      ? { background: '#0f111a', foreground: '#d6deeb' }
      : { background: '#ffffff', foreground: '#1f2937' }
  }

  getOrCreate(id, initialCwd, appearance) {
    if (this.map.has(id)) return this.map.get(id)
    const theme = this.themeForAppearance(appearance)
    const st = new SessionTerminal(id, initialCwd, theme)
    this.map.set(id, st)
    return st
  }

  attach(id, container, initialCwd, appearance) {
    const st = this.getOrCreate(id, initialCwd, appearance)
    st.attach(container)
    return st
  }

  detach(id, container) {
    const st = this.map.get(id)
    if (st) st.detach(container)
  }

  // Helpers for UI integrations
  getSessionTerminal(id) {
    return this.map.get(id) || null
  }

  getTerminal(id) {
    return this.getSessionTerminal(id)?.term || null
  }

  isConnected(id) {
    const ws = this.getSessionTerminal(id)?.ws
    return !!ws && ws.readyState === WebSocket.OPEN
  }

  send(id, data) {
    const st = this.getSessionTerminal(id)
    const ws = st?.ws
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(data)
        return true
      } catch {}
    }
    return false
  }

  setAppearance(appearance) {
    const theme = this.themeForAppearance(appearance)
    for (const st of this.map.values()) {
      st.setTheme(theme)
    }
  }

  disposeSession(id) {
    const st = this.map.get(id)
    if (!st) return
    st.dispose()
    this.map.delete(id)
  }

  disposeAll() {
    for (const [id, st] of this.map) {
      st.dispose()
      this.map.delete(id)
    }
  }

  getIds() {
    return Array.from(this.map.keys())
  }

  prune(validIds = []) {
    const valid = new Set(validIds)
    for (const id of this.getIds()) {
      if (!valid.has(id)) {
        this.disposeSession(id)
      }
    }
  }
}

export const terminalRegistry = new TerminalRegistry()
