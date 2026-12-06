import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import type { Script, StudioMode } from '../types'
import { parseFountain } from '../lib/fountain'
import { layoutScript } from '../lib/layout'
import type { HighlightKind } from '../lib/highlight'
import { pageLabel, wordLabel } from '../lib/utils'
import Brand from './Brand'
import FormatToolbar from './FormatToolbar'
import FountainEditor, { type EditorHandle, type FormatKind } from './FountainEditor'
import Preview, { PrintDocument } from './Preview'

interface StudioProps {
  script: Script
  mode: StudioMode
  saveState: 'saved' | 'saving'
  onMode: (mode: StudioMode) => void
  onChange: (content: string) => void
  onTitle: (title: string) => void
  onBack: () => void
  onExport: () => void
  onPrint: () => void
  onToast: (message: string) => void
}

const MODES: { id: StudioMode; label: string }[] = [
  { id: 'write', label: 'Write' },
  { id: 'split', label: 'Split' },
  { id: 'preview', label: 'Pages' },
]

function toFormatKind(kind: HighlightKind | null): FormatKind | null {
  switch (kind) {
    case 'scene':
    case 'action':
    case 'character':
    case 'parenthetical':
    case 'dialogue':
    case 'transition':
    case 'centered':
      return kind
    default:
      return null
  }
}

export default function Studio({
  script,
  mode,
  saveState,
  onMode,
  onChange,
  onTitle,
  onBack,
  onExport,
  onPrint,
  onToast,
}: StudioProps) {
  const deferredContent = useDeferredValue(script.content)
  const parsed = useMemo(() => parseFountain(deferredContent), [deferredContent])
  const layout = useMemo(() => layoutScript(parsed), [parsed])
  const editorRef = useRef<EditorHandle>(null)
  const [cursorKind, setCursorKind] = useState<HighlightKind | null>(null)
  const activeFormat = toFormatKind(cursorKind)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const modifier = event.metaKey || event.ctrlKey
      if (!modifier) return

      if (event.key === 'Enter') {
        event.preventDefault()
        const next: StudioMode = mode === 'write' ? 'preview' : mode === 'preview' ? 'split' : 'write'
        onMode(next)
      }

      if (event.key.toLowerCase() === 's') {
        event.preventDefault()
        onToast('Draft saved locally')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mode, onMode, onToast])

  return (
    <>
      <div className="studio">
        <header className="studio-bar">
        <div className="studio-bar-left">
          <button className="back-btn" onClick={onBack} aria-label="Back to drafts" title="Back to drafts">
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
              <path
                d="M11.5 5L6.5 10l5 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <Brand compact />
          <span className="bar-divider" />
          <input
            className="script-title-input"
            value={script.title}
            onChange={(event) => onTitle(event.target.value)}
            spellCheck={false}
            aria-label="Script title"
          />
        </div>

        <div className="studio-bar-right">
          <span className={`save-state ${saveState}`} title="Drafts are saved in this browser">
            <span className="save-dot" />
            <span className="save-label">{saveState === 'saving' ? 'Saving' : 'Saved'}</span>
          </span>

          <div className="mode-switch" role="group" aria-label="Workspace layout">
            {MODES.map((item) => (
              <button
                key={item.id}
                className={`mode-btn ${mode === item.id ? 'active' : ''}`}
                onClick={() => onMode(item.id)}
                aria-pressed={mode === item.id}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button className="btn ghost small" onClick={onExport} title="Download a .fountain file">
            <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
              <path
                d="M10 3v9M6.5 8.5L10 12l3.5-3.5M4 14.5v1A1.5 1.5 0 005.5 17h9a1.5 1.5 0 001.5-1.5v-1"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="btn-label">Export .fountain</span>
          </button>

          <button className="btn primary small" onClick={onPrint} title="Print or save a PDF">
            <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
              <path
                d="M6 7V3.8h8V7M6 14H4.8A1.8 1.8 0 013 12.2V9.8A1.8 1.8 0 014.8 8h10.4A1.8 1.8 0 0117 9.8v2.4a1.8 1.8 0 01-1.8 1.8H14M6 11h8v5.2H6z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="btn-label">Print / PDF</span>
          </button>
        </div>
      </header>

      <main className={`studio-body mode-${mode}`} aria-label="Screenplay workspace">
        <section className="editor-pane" aria-label="Editor">
          <div className="pane-head">
            <span className="pane-title">Draft</span>
            <FormatToolbar
              active={activeFormat}
              onFormat={(kind) => editorRef.current?.applyFormat(kind)}
            />
          </div>
          <FountainEditor
            ref={editorRef}
            value={script.content}
            onChange={onChange}
            onContextChange={setCursorKind}
          />
        </section>

        <section className="preview-pane" aria-label="Screenplay preview">
          <div className="pane-head">
            <span className="pane-title">Pages</span>
            <span className="pane-hint">{pageLabel(layout.bodyPageCount)}</span>
          </div>
          <Preview parsed={parsed} layout={layout} />
        </section>
      </main>

      <footer className="status-bar">
        <span className="status-left">
          <span className="status-dot" />
          Local draft · autosaved
        </span>
        <span className="status-right">
          <span>{pageLabel(layout.bodyPageCount)}</span>
          <span>{wordLabel(parsed.stats.words)}</span>
          <span>
            {parsed.stats.scenes} {parsed.stats.scenes === 1 ? 'scene' : 'scenes'}
          </span>
          <span>
            {parsed.stats.characters.length}{' '}
            {parsed.stats.characters.length === 1 ? 'character' : 'characters'}
          </span>
        </span>
      </footer>

      </div>
      <PrintDocument parsed={parsed} layout={layout} />
    </>
  )
}
