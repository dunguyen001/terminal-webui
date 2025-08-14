import * as Toast from '@radix-ui/react-toast'
import { createContext, useContext, useMemo, useState } from 'react'

const ToastCtx = createContext(null)

export function useToast() {
  return useContext(ToastCtx)
}

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const api = useMemo(() => ({
    show({ title, description, duration = 4000 }) {
      const id = Math.random().toString(36).slice(2)
      setToasts((prev) => [...prev, { id, title, description, open: true, duration }])
    },
  }), [])

  const updateToast = (id, patch) => {
    setToasts((ts) => ts.map(t => t.id === id ? { ...t, ...patch } : t))
  }
  const removeToast = (id) => setToasts((ts) => ts.filter(t => t.id !== id))

  return (
    <ToastCtx.Provider value={api}>
      <Toast.Provider swipeDirection="right">
        {children}

        {toasts.map(t => (
          <Toast.Root
            key={t.id}
            open={t.open}
            onOpenChange={(open) => open ? updateToast(t.id, { open }) : removeToast(t.id)}
            duration={t.duration}
            className="bg-slate-900/95 border border-slate-800 text-slate-200 rounded-md p-3 shadow-lg grid gap-1 w-[320px]"
          >
            {t.title && <Toast.Title className="font-medium">{t.title}</Toast.Title>}
            {t.description && <Toast.Description className="text-sm text-slate-400">{t.description}</Toast.Description>}
          </Toast.Root>
        ))}

        <Toast.Viewport className="fixed top-4 right-4 z-50 flex flex-col gap-2 outline-none" />
      </Toast.Provider>
    </ToastCtx.Provider>
  )
}

