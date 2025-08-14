import { useEffect, useState } from 'react'
import { Button, Dialog, Flex, Separator, Text } from '@radix-ui/themes'
import { listDirs } from '../api'
import { ChevronRightIcon, ChevronLeftIcon } from '@radix-ui/react-icons'

export default function DirectoryPicker({ open, onOpenChange, onSelect }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [base, setBase] = useState('')
  const [current, setCurrent] = useState('')
  const [entries, setEntries] = useState([])
  const [parent, setParent] = useState(null)

  async function load(path) {
    setLoading(true); setError('')
    try {
      const data = await listDirs(path)
      setBase(data.base); setCurrent(data.path); setEntries(data.entries || []); setParent(data.parent || null)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { if (open) load() }, [open])

  function Breadcrumbs() {
    if (!current) return null
    const rel = current.startsWith(base) ? current.slice(base.length) : current
    const parts = rel.split('/').filter(Boolean)
    const crumbs = [base, ...parts.map((_, i) => base + '/' + parts.slice(0, i + 1).join('/'))]
    return (
      <div className="text-xs text-slate-400 truncate">
        {crumbs.map((p, i) => (
          <span key={p} className="truncate">
            {i > 0 && ' / '}<button className="hover:underline" onClick={() => load(p)}>{i === 0 ? base : p.slice(base.length + 1)}</button>
          </span>
        ))}
      </div>
    )
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Content maxWidth="640px">
        <Dialog.Title>Select Directory</Dialog.Title>
        <Dialog.Description size="2">Browsing server paths (restricted to base)</Dialog.Description>
        <Separator my="3" size="4" className="opacity-30" />
        <Flex direction="column" gap="3">
          <Breadcrumbs />
          {error && <Text color="red" size="2">{error}</Text>}
          <div className="max-h-80 overflow-auto border border-slate-800 rounded-md">
            {loading ? (
              <div className="p-3 text-slate-400 text-sm">Loading…</div>
            ) : entries.length === 0 ? (
              <div className="p-3 text-slate-400 text-sm">No subdirectories</div>
            ) : (
              <ul>
                {parent && (
                  <li>
                    <button className="w-full text-left px-3 py-2 hover:bg-slate-800/50 flex items-center gap-2" onClick={() => load(parent)}>
                      <ChevronLeftIcon /> ..
                    </button>
                  </li>
                )}
                {entries.map(e => (
                  <li key={e.path}>
                    <button className="w-full text-left px-3 py-2 hover:bg-slate-800/50 flex items-center gap-2" onClick={() => load(e.path)}>
                      <ChevronRightIcon /> {e.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Flex>
        <Flex mt="4" gap="3" justify="end">
          <Dialog.Close>
            <Button variant="soft" color="gray">Cancel</Button>
          </Dialog.Close>
          <Button onClick={() => { onSelect?.(current); onOpenChange?.(false); }}>Select</Button>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  )
}

