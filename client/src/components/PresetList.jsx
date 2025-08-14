import React from 'react'
import { CLI_PRESETS } from '../presets'
import { useSessionUIStore } from '../store/sessionUiStore'

export default function PresetList({ activeSessionId, isSessionConnected, onToast }) {
  const setPatch = useSessionUIStore((s) => s.setPatch)

  const handleInsert = (cmd) => {
    if (!activeSessionId) return onToast('Chưa chọn session.')
    if (!isSessionConnected) return onToast('Session chưa kết nối.')
    setPatch(activeSessionId, { textareaValue: cmd })
    onToast('Đã chèn lệnh vào Command Textarea.')
  }

  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {CLI_PRESETS.map((p) => (
        <button
          key={p.id}
          onClick={() => handleInsert(p.command)}
          title={p.command}
          className="text-sm"
          style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #333' }}
        >
          {p.label}
        </button>
      ))}
    </div>
  )
}
