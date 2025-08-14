// Phase 1: Hardcoded CLI presets (client-side only)

export const CLI_PRESETS = [
  {
    id: 'codex_sandbox',
    label: 'codex (sandbox + approval)',
    command: 'codex --sandbox workspace-write --ask-for-approval on-request',
    tags: ['codex', 'sandbox'],
  },
  {
    id: 'groq_default',
    label: 'groq',
    command: 'groq',
  },
]

