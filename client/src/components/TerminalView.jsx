import { useEffect, useRef } from 'react'
import { Terminal } from 'xterm'
import { FitAddon } from 'xterm-addon-fit'
import 'xterm/css/xterm.css'
import { wsUrlForSession } from '../api'
import { useTheme } from '../theme/ThemeProvider'

export default function TerminalView({ sessionId, initialCwd }) {
  const containerRef = useRef(null)
  const termRef = useRef(null)
  const fitRef = useRef(null)
  const wsRef = useRef(null)
  const initCdSentRef = useRef(false)
  const { appearance } = useTheme()

  useEffect(() => {
    const term = new Terminal({
      convertEol: true,
      cursorBlink: true,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
      theme: appearance === 'dark' ? { background: '#0f111a', foreground: '#d6deeb' } : { background: '#ffffff', foreground: '#1f2937' },
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    term.open(containerRef.current)
    fit.fit()

    termRef.current = term
    fitRef.current = fit

    initCdSentRef.current = false
    const ws = new WebSocket(wsUrlForSession(sessionId))
    ws.binaryType = 'arraybuffer'
    ws.onmessage = (ev) => {
      const data = typeof ev.data === 'string' ? ev.data : new TextDecoder().decode(ev.data)
      term.write(data)
      // After receiving first shell output, send initial cd once
      if (!initCdSentRef.current && initialCwd && typeof initialCwd === 'string') {
        const quoted = initialCwd.replace(/"/g, '\\"')
        const cmd = `cd "${quoted}"\r\n`
        try { ws.send(cmd) } catch {}
        initCdSentRef.current = true
      }
    }
    ws.onopen = () => {
      term.focus()
      // Fallback: if we haven't sent it yet, try shortly after open
      if (initialCwd && typeof initialCwd === 'string') {
        setTimeout(() => {
          if (!initCdSentRef.current && ws.readyState === WebSocket.OPEN) {
            const quoted = initialCwd.replace(/"/g, '\\"')
            const cmd = `cd "${quoted}"\r\n`
            try { ws.send(cmd) } catch {}
            initCdSentRef.current = true
          }
        }, 100)
      }
    }
    ws.onerror = () => {
      term.writeln('\r\n[connection error]')
    }
    ws.onclose = () => {
      term.writeln('\r\n[disconnected]')
    }
    wsRef.current = ws

    const d = term.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(data)
      }
    })

    const onResize = () => {
      try { fit.fit() } catch {}
    }
    window.addEventListener('resize', onResize)

    return () => {
      d.dispose()
      window.removeEventListener('resize', onResize)
      try { ws.close() } catch {}
      try { term.dispose() } catch {}
    }
  }, [sessionId, appearance])

  return <div className="h-full p-3" ref={containerRef} />
}
