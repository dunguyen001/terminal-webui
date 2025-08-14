import React, { useEffect, useRef, useState } from 'react'
import { sessionUIStore } from '../store/sessionUiStore'
import { terminalRegistry } from '../store/terminalRegistry'
import { sendEnter, sendInput } from '../store/terminalActions'

export default function CommandTextarea({ sessionId, onToast }) {
  const [, force] = useState(0) // simple store re-render trigger
  const textareaRef = useRef(null)

  // Refresh store snapshot when sessionId changes
  useEffect(() => {
    // force a re-render to pull store state of new session
    force((x) => x + 1)
  }, [sessionId])

  // Global keybinding: Ctrl/Cmd+K to focus
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault()
        textareaRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const state = sessionUIStore.get(sessionId)

  const setValue = (v) => {
    sessionUIStore.set(sessionId, { textareaValue: v })
    force((x) => x + 1)
  }

  const handleExecute = () => {
    const state = sessionUIStore.get(sessionId)
    const raw = state.textareaValue
    if (!raw || raw.trim() === '') return onToast('Chưa có lệnh.')
    if (!terminalRegistry.isConnected(sessionId)) return onToast('Session chưa kết nối.')

    // Echo visually into terminal like manual typing
    try { terminalRegistry.getTerminal(sessionId)?.write(raw) } catch {}

    // Simulate user input sent to backend and optional Enter
    sendInput(sessionId, raw)
    if (state.appendNewline) sendEnter(sessionId)

    onToast('Đã gửi lệnh.')
  }

  const handleKeyDown = (e) => {
    const s = sessionUIStore.get(sessionId)
    if (s.enterToExecute && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleExecute()
    }
  }

  const s = state
  const isConnected = terminalRegistry.isConnected(sessionId)

  return (
    <div className="fixed right-4 bottom-4 z-50 w-[420px] rounded-lg border p-2.5 shadow-xl bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800">
      <div className="mb-1.5 text-xs text-slate-600 dark:text-slate-300">
        Command (session: <b>{sessionId}</b>)
      </div>
      <textarea
        ref={textareaRef}
        value={s.textareaValue}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Nhập lệnh CLI ở đây…"
        className="w-full min-h-[90px] resize-y bg-transparent text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md p-2 font-mono text-[13px] leading-tight placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
      />
      <div className="flex items-center gap-2 mt-2">
        <button
          onClick={handleExecute}
          disabled={!isConnected}
          className="px-3 py-1.5 rounded-md border text-sm border-blue-600 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Execute
        </button>
        <button
          onClick={() => setValue('')}
          className="px-3 py-1.5 rounded-md border text-sm border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          Clear
        </button>
        <label className="ml-auto text-xs text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 select-none">
          <input
            type="checkbox"
            checked={s.enterToExecute}
            onChange={(e) => {
              sessionUIStore.set(sessionId, { enterToExecute: e.target.checked })
              force((x) => x + 1)
            }}
          />
          <span>Enter = Execute</span>
        </label>
        <label
          className="ml-3 text-xs text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 select-none"
          title="Nếu tắt, Execute sẽ chỉ gõ vào terminal mà không gửi Enter"
        >
          <input
            type="checkbox"
            checked={s.appendNewline}
            onChange={(e) => {
              sessionUIStore.set(sessionId, { appendNewline: e.target.checked })
              force((x) => x + 1)
            }}
          />
          <span>Append Enter</span>
        </label>
      </div>
    </div>
  )
}
