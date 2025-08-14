import { useEffect, useRef } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { terminalRegistry } from '../store/terminalRegistry'
import { subscribe } from '../store/terminalActions'

export default function TerminalView({ sessionId, initialCwd }) {
  const containerRef = useRef(null)
  const { appearance } = useTheme()

  useEffect(() => {
    // Attach the existing/new terminal for this session; keep history alive
    terminalRegistry.attach(sessionId, containerRef.current, initialCwd, appearance)

    const onResize = () => {
      try {
        const st = terminalRegistry.getOrCreate(sessionId, initialCwd, appearance)
        st.fit.fit()
      } catch {}
    }
    window.addEventListener('resize', onResize)

    // Subscribe to simulated input/enter events for this session
    const offInput = subscribe('terminal-input', (ev) => {
      const { sessionId: sid, data } = ev.detail || {}
      if (sid !== sessionId || typeof data !== 'string') return
      try { terminalRegistry.send(sessionId, data) } catch {}
    })
    const offEnter = subscribe('terminal-enter', (ev) => {
      const { sessionId: sid } = ev.detail || {}
      if (sid !== sessionId) return
      try { terminalRegistry.send(sessionId, '\r') } catch {}
    })

    return () => {
      window.removeEventListener('resize', onResize)
      offInput()
      offEnter()
      terminalRegistry.detach(sessionId, containerRef.current)
    }
  }, [sessionId, appearance])

  return <div className="h-full p-3 bg-gray-100 dark:bg-gray-800" ref={containerRef} />
}
