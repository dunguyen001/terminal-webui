import { useEffect, useState } from 'react'
import { createSession, deleteSession, listSessions } from './api'
import TerminalView from './components/TerminalView'
import { Theme, Button, IconButton, Heading, ScrollArea, Separator, Tabs } from '@radix-ui/themes'
import { PlusIcon, Cross2Icon, MoonIcon, SunIcon } from '@radix-ui/react-icons'
import { useToast } from './components/ToastProvider'
import NewSessionDialog from './components/NewSessionDialog'
import { useTheme } from './theme/ThemeProvider'
import { terminalRegistry } from './store/terminalRegistry'
import PresetList from './components/PresetList'
import CommandTextarea from './components/CommandTextarea'

export default function App() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentId, setCurrentId] = useState(null)
  const [creating, setCreating] = useState(false)
  const [openNew, setOpenNew] = useState(false)
  const [sessionCwds, setSessionCwds] = useState({})
  const toast = useToast()
  const { appearance, toggle } = useTheme()

  async function refresh() {
    setLoading(true)
    try {
      const data = await listSessions()
      setSessions(data)
      // Prune any terminals for sessions that no longer exist server-side
      try { terminalRegistry.prune(data.map(s => s.id)) } catch {}
      if (data.length && !currentId) setCurrentId(data[0].id)
      if (!data.find(s => s.id === currentId)) setCurrentId(data[0]?.id || null)
    } catch (e) {
      toast.show({ title: 'Load failed', description: e.message })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [])

  // Dispose all terminals on app unmount to avoid leaks
  useEffect(() => {
    return () => {
      terminalRegistry.disposeAll()
    }
  }, [])

  // Keep terminal themes in sync with app appearance
  useEffect(() => {
    terminalRegistry.setAppearance(appearance)
    return () => {}
  }, [appearance])

  async function onCreate(payload) {
    setCreating(true)
    try {
      const s = await createSession(payload)
      await refresh()
      setCurrentId(s.id)
      setOpenNew(false)
      if (payload?.cwd) {
        setSessionCwds(prev => ({ ...prev, [s.id]: payload.cwd }))
      }
      toast.show({ title: 'Session created', description: s.name })
    } catch (e) {
      toast.show({ title: 'Create failed', description: e.message })
    } finally {
      setCreating(false)
    }
  }

  async function onDelete(id) {
    try {
      await deleteSession(id)
      await refresh()
      if (id === currentId) setCurrentId(null)
      // Dispose the terminal/ws for this session to avoid leaks
      terminalRegistry.disposeSession(id)
      toast.show({ title: 'Session closed' })
    } catch (e) {
      toast.show({ title: 'Delete failed', description: e.message })
    }
  }

  const current = sessions.find(s => s.id === currentId)

  return (
    <Theme appearance={appearance} accentColor="blue" grayColor="slate">
      <div className="h-full grid" style={{ gridTemplateColumns: '280px 1fr' }}>
        <aside className="border-r border-slate-800 h-full">
          <div className="p-3 flex items-center gap-2">
            <Heading size="3" className="flex-1">Sessions</Heading>
            <IconButton variant="soft" onClick={toggle} title="Toggle theme" aria-label="Toggle theme">
              {appearance === 'dark' ? <SunIcon /> : <MoonIcon />}
            </IconButton>
            <Button disabled={creating} onClick={() => setOpenNew(true)} variant="soft" className="shrink-0">
              <PlusIcon /> New
            </Button>
          </div>
          <Separator size="4" className="opacity-30" />
          <ScrollArea type="hover" scrollbars="vertical" className="h-[calc(100%-56px)]">
            <div className="p-2 space-y-2">
              {loading ? (
                <div className="text-slate-400 text-sm opacity-80 p-2">Loading…</div>
              ) : sessions.length === 0 ? (
                <div className="text-slate-400 text-sm p-3">No sessions. Create one to begin.</div>
              ) : (
                sessions.map(s => (
                  <div
                    key={s.id}
                    onClick={() => setCurrentId(s.id)}
                    className={`group flex items-center justify-between gap-2 p-3 rounded-md border cursor-pointer transition-colors ${s.id === currentId ? 'border-blue-500 bg-blue-500/10' : 'border-slate-800 hover:bg-slate-800/40'}`}
                  >
                    <div>
                      <div className="font-medium">{s.name}</div>
                      <div className="text-xs text-slate-400">{new Date(s.createdAt).toLocaleTimeString()}</div>
                    </div>
                    <IconButton
                      variant="soft"
                      color="red"
                      onClick={(e) => { e.stopPropagation(); onDelete(s.id) }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label="Delete session"
                    >
                      <Cross2Icon />
                    </IconButton>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </aside>
        <main className="h-full">
          {sessions.length > 0 ? (
            <div className="h-full flex flex-col">
              <div className="px-3 pt-3">
                <Tabs.Root value={currentId || sessions[0].id} onValueChange={setCurrentId}>
                  <Tabs.List>
                    {sessions.map(s => (
                      <Tabs.Trigger key={s.id} value={s.id}>{s.name}</Tabs.Trigger>
                    ))}
                  </Tabs.List>
                </Tabs.Root>
                <div className="mt-3">
                  <PresetList
                    activeSessionId={currentId}
                    isSessionConnected={currentId ? terminalRegistry.isConnected(currentId) : false}
                    onToast={(m) => toast.show({ description: m })}
                  />
                </div>
              </div>
              <div className="flex-1 px-3 pb-3">
                {current && (
                  <div className="grid grid-cols-10 gap-3 h-[520px]">
                    <div className="col-span-6 h-full min-h-0">
                      <TerminalView sessionId={current.id} initialCwd={sessionCwds[current.id]} />
                    </div>
                    <div className="col-span-4 h-full min-h-0">
                      <CommandTextarea
                        sessionId={current.id}
                        onToast={(m) => toast.show({ description: m })}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full grid place-items-center text-slate-400">Select or create a session.</div>
          )}
        </main>
      </div>
      <NewSessionDialog open={openNew} onOpenChange={setOpenNew} onCreate={onCreate} creating={creating} />
    </Theme>
  )
}
