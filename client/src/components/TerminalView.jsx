import { useEffect, useRef } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { terminalRegistry } from '../store/terminalRegistry'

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

    return () => {
      window.removeEventListener('resize', onResize)
      terminalRegistry.detach(sessionId, containerRef.current)
    }
  }, [sessionId, appearance])

  return <div className="h-full p-3" ref={containerRef} />
}

