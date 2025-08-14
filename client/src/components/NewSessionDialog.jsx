import { useState } from 'react'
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
  function openServerBrowser() { setBrowseOpen(true) }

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
              <div className="text-sm mb-1 text-slate-600 dark:text-slate-300">Name</div>
              <input
                className="w-full rounded-md border px-3 py-2 outline-none bg-white text-slate-900 border-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700 dark:placeholder:text-slate-500"
                placeholder="Optional name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              <div className="text-sm mb-1 text-slate-600 dark:text-slate-300">Shell</div>
              <input
                className="w-full rounded-md border px-3 py-2 outline-none bg-white text-slate-900 border-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700 dark:placeholder:text-slate-500"
                placeholder="e.g. /bin/zsh or powershell.exe"
                value={shell}
                onChange={(e) => setShell(e.target.value)}
              />
            </label>
            <label>
              <div className="text-sm mb-1 text-slate-600 dark:text-slate-300">Working directory</div>
              <div className="flex items-center gap-2">
                <input
                  className="flex-1 rounded-md border px-3 py-2 outline-none bg-white text-slate-900 border-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700 dark:placeholder:text-slate-500"
                  placeholder="Absolute path on this device (or use button)"
                  value={cwd}
                  onChange={(e) => setCwd(e.target.value)}
                />
                <IconButton type='button' variant="soft" onClick={openServerBrowser} title="Select folder" aria-label="Select folder">
                  <MagnifyingGlassIcon />
                </IconButton>
              </div>
              <div className="text-xs mt-1 text-slate-500 dark:text-slate-400">Click the folder to browse the full device (server-side) and select an absolute path.</div>
            </label>
            <Flex gap="3">
              <label className="flex-1">
                <div className="text-sm mb-1 text-slate-600 dark:text-slate-300">Cols</div>
                <input
                  className="w-full rounded-md border px-3 py-2 outline-none bg-white text-slate-900 border-slate-300 focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700"
                  inputMode="numeric"
                  value={cols}
                  onChange={(e) => setCols(e.target.value)}
                />
              </label>
              <label className="flex-1">
                <div className="text-sm mb-1 text-slate-600 dark:text-slate-300">Rows</div>
                <input
                  className="w-full rounded-md border px-3 py-2 outline-none bg-white text-slate-900 border-slate-300 focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700"
                  inputMode="numeric"
                  value={rows}
                  onChange={(e) => setRows(e.target.value)}
                />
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
      <DirectoryPicker open={browseOpen} onOpenChange={setBrowseOpen} onSelect={(p) => { setCwd(p); setBrowseOpen(false); }} />
    </Dialog.Root>
  )
}
