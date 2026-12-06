import type { Script } from '../types'
import { createSampleScripts } from './samples'

const STORAGE_KEY = 'slugline.library.v1'

export function uid(prefix = 's'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function isScript(value: unknown): value is Script {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<Script>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.content === 'string' &&
    typeof candidate.createdAt === 'number' &&
    typeof candidate.updatedAt === 'number'
  )
}

export function loadScripts(): Script[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createSampleScripts()

    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return createSampleScripts()

    return parsed.filter(isScript)
  } catch {
    return createSampleScripts()
  }
}

export function saveScripts(scripts: Script[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scripts))
  } catch {
    // Storage can be unavailable (private mode, quota). The app still works in memory.
  }
}
