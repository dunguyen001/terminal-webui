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
    try { 
      terminalRegistry.getTerminal(sessionId)?.write(raw + "\r\n") // simulate Enter

      console.log(`Echoed command to terminal: ${raw}`)
    } catch {}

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
    <div
      style={{
        position: 'fixed',
        right: 16,
        bottom: 16,
        zIndex: 50,
        width: 420,
        background: '#0f1116',
        border: '1px solid #2b2f3a',
        borderRadius: 10,
        padding: 10,
        boxShadow: '0 8px 24px rgba(0,0,0,.4)',
      }}
    >
      <div style={{ marginBottom: 6, fontSize: 12, opacity: 0.8 }}>
        Command (session: <b>{sessionId}</b>)
      </div>
      <textarea
        ref={textareaRef}
        value={s.textareaValue}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Nhập lệnh CLI ở đây…"
        style={{
          width: '100%',
          minHeight: 90,
          resize: 'vertical',
          background: '#0b0d13',
          color: '#eaeaf0',
          border: '1px solid #272a34',
          borderRadius: 8,
          padding: 8,
          fontFamily:
            'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          fontSize: 13,
          lineHeight: '1.35',
        }}
      />
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button
          onClick={handleExecute}
          disabled={!isConnected}
          style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #2d6cdf' }}
        >
          Execute
        </button>
        <button
          onClick={() => setValue('')}
          style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #333' }}
        >
          Clear
        </button>
        <label style={{ marginLeft: 'auto', fontSize: 12 }}>
          <input
            type="checkbox"
            checked={s.enterToExecute}
            onChange={(e) => {
              sessionUIStore.set(sessionId, { enterToExecute: e.target.checked })
              force((x) => x + 1)
            }}
          />{' '}
          Enter = Execute
        </label>
        <label style={{ marginLeft: 12, fontSize: 12 }} title="Nếu tắt, Execute sẽ chỉ gõ vào terminal mà không gửi Enter">
          <input
            type="checkbox"
            checked={s.appendNewline}
            onChange={(e) => {
              sessionUIStore.set(sessionId, { appendNewline: e.target.checked })
              force((x) => x + 1)
            }}
          />{' '}
          Append Enter
        </label>
      </div>
    </div>
  )
}
