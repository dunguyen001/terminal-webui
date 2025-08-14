// Lightweight event bus for simulating terminal user inputs

const bus = new EventTarget()

export function sendInput(sessionId, data) {
  bus.dispatchEvent(
    new CustomEvent('terminal-input', { detail: { sessionId, data } })
  )
}

export function sendEnter(sessionId) {
  bus.dispatchEvent(new CustomEvent('terminal-enter', { detail: { sessionId } }))
}

export function subscribe(type, handler) {
  bus.addEventListener(type, handler)
  return () => bus.removeEventListener(type, handler)
}

