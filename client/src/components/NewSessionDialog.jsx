import { useRef, useState } from 'react'
import { Button, Dialog, Flex, Separator, IconButton } from '@radix-ui/themes'
import { MagnifyingGlassIcon } from '@radix-ui/react-icons'
import DirectoryPicker from './DirectoryPicker'

const unixDefault = '/bin/bash'
const winDefault = 'powershell.exe'

export default function NewSessionDialog({ open, onOpenChange, onCreate, creating }) {
  const [name, setName] = useState('')
  const [shell, setShell] = useState(typeof navigator !== 'undefined' && navigator.userAgent.includes('Windows') ? winDefault : unixDefault)
  const [cwd, setCwd] = useState('')
  const [browseOpen, setBrowseOpen] = useState(false)
  const [cols, setCols] = useState('80')
  const [rows, setRows] = useState('24')
  const fileInputRef = useRef(null)

  async function pickLocalFolder() {
    try {
      if (typeof window !== 'undefined' && 'showDirectoryPicker' in window) {
        const handle = await window.showDirectoryPicker()
        // Browsers do not expose absolute paths; best we can do is folder name
        // This will work if the server cwd is relative to where it runs
        setCwd((prev) => handle?.name || prev)
        return
      }
    } catch (e) {
      // Swallow cancellation errors
    }
    // Fallback: hidden <input type="file" webkitdirectory>
    try { fileInputRef.current?.click() } catch {}
  }

  function onLocalFolderChosen(e) {
    const files = e?.target?.files
    if (!files || files.length === 0) return
    // Derive top-level folder name from webkitRelativePath
    const rel = files[0].webkitRelativePath || ''
    const top = rel.split('/')[0] || ''
    if (top) setCwd(top)
    // reset input so same selection can be chosen again
    try { e.target.value = '' } catch {}
  }

  function submit(e) {
    e?.preventDefault?.()
    const payload = {
      name: name || undefined,
      shell: shell || undefined,
      cwd: cwd || undefined,
      cols: Number(cols) || undefined,
      rows: Number(rows) || undefined,
    }
    onCreate(payload)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Content maxWidth="480px">
        <Dialog.Title>New Session</Dialog.Title>
        <Dialog.Description size="2">
          Configure the initial shell and size. Leave fields blank for defaults.
        </Dialog.Description>
        <Separator my="3" size="4" className="opacity-30" />
        <form onSubmit={submit}>
          <Flex direction="column" gap="3">
            <label>
              <div className="text-sm text-slate-400 mb-1">Name</div>
              <input className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-slate-200 outline-none focus:ring-2 focus:ring-blue-600/50" placeholder="Optional name" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              <div className="text-sm text-slate-400 mb-1">Shell</div>
              <input className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-slate-200 outline-none focus:ring-2 focus:ring-blue-600/50" placeholder="e.g. /bin/zsh or powershell.exe" value={shell} onChange={(e) => setShell(e.target.value)} />
            </label>
            <label>
              <div className="text-sm text-slate-400 mb-1">Working directory</div>
              <div className="flex items-center gap-2">
                <input className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-slate-200 outline-none focus:ring-2 focus:ring-blue-600/50" placeholder="Optional path (absolute or relative on server)" value={cwd} onChange={(e) => setCwd(e.target.value)} />
                <IconButton variant="soft" onClick={pickLocalFolder} title="Pick local folder" aria-label="Pick local folder">
                  <MagnifyingGlassIcon />
                </IconButton>
                <input ref={fileInputRef} type="file" style={{ display: 'none' }} webkitdirectory="true" directory="true" multiple onChange={onLocalFolderChosen} />
              </div>
              <div className="text-xs text-slate-500 mt-1">Use the folder button to pick locally (name only), or the search to browse server paths.</div>
            </label>
            <Flex gap="3">
              <label className="flex-1">
                <div className="text-sm text-slate-400 mb-1">Cols</div>
                <input className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-slate-200 outline-none focus:ring-2 focus:ring-blue-600/50" inputMode="numeric" value={cols} onChange={(e) => setCols(e.target.value)} />
              </label>
              <label className="flex-1">
                <div className="text-sm text-slate-400 mb-1">Rows</div>
                <input className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-slate-200 outline-none focus:ring-2 focus:ring-blue-600/50" inputMode="numeric" value={rows} onChange={(e) => setRows(e.target.value)} />
              </label>
            </Flex>
          </Flex>
          <Flex mt="4" gap="3" justify="end">
            <Dialog.Close>
              <Button variant="soft" color="gray">Cancel</Button>
            </Dialog.Close>
            <Button type="submit" disabled={creating}>{creating ? 'Creating…' : 'Create'}</Button>
          </Flex>
        </form>
      </Dialog.Content>
      <DirectoryPicker open={browseOpen} onOpenChange={setBrowseOpen} onSelect={(p) => setCwd(p)} />
    </Dialog.Root>
  )
}
