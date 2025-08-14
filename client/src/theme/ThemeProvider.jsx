import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const ThemeCtx = createContext({ appearance: 'dark', toggle: () => {}, setAppearance: () => {} })

export function useTheme() { return useContext(ThemeCtx) }

export default function ThemeProvider({ children }) {
  const [appearance, setAppearance] = useState('dark')

  useEffect(() => {
    const stored = localStorage.getItem('theme')
    if (stored === 'light' || stored === 'dark') {
      setAppearance(stored)
    } else {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      setAppearance(prefersDark ? 'dark' : 'light')
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('theme', appearance)
    const root = document.documentElement
    if (appearance === 'dark') root.classList.add('dark')
    else root.classList.remove('dark')
  }, [appearance])

  const value = useMemo(() => ({
    appearance,
    setAppearance,
    toggle: () => setAppearance((p) => (p === 'dark' ? 'light' : 'dark')),
  }), [appearance])

  return (
    <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>
  )
}

