import { useMemo, useRef, useState, type ChangeEvent } from 'react'
import type { Script } from '../types'
import { parseFountain } from '../lib/fountain'
import { layoutScript } from '../lib/layout'
import { relativeTime, wordLabel } from '../lib/utils'
import Brand from './Brand'

interface LibraryProps {
  scripts: Script[]
  onOpen: (id: string) => void
  onNew: () => void
  onImport: (text: string, filename: string) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
}

function clip(value: string, limit: number): string {
  const text = value.replace(/\n/g, ' ').trim()
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text
}

export default function Library({
  scripts,
  onOpen,
  onNew,
  onImport,
  onDuplicate,
  onDelete,
}: LibraryProps) {
  const [query, setQuery] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const entries = useMemo(() => {
    return scripts
      .map((script) => {
        const parsed = parseFountain(script.content)
        const layout = layoutScript(parsed)
        const scene = parsed.blocks.find((block) => block.type === 'scene')
        const action = parsed.blocks.find(
          (block) => block.type === 'action' && block.text.length > 12,
        )
        const character = parsed.blocks.find((block) => block.type === 'character')
        const dialogue = parsed.blocks.find((block) => block.type === 'dialogue')

        return {
          script,
          pages: layout.bodyPageCount,
          words: parsed.stats.words,
          scene: scene?.text ?? '',
          action: action?.text ?? '',
          character: character?.text ?? '',
          dialogue: dialogue?.text ?? '',
        }
      })
      .sort((a, b) => b.script.updatedAt - a.script.updatedAt)
  }, [scripts])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return entries
    return entries.filter(
      (entry) =>
        entry.script.title.toLowerCase().includes(needle) ||
        entry.script.content.toLowerCase().includes(needle),
    )
  }, [entries, query])

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    const text = await file.text()
    onImport(text, file.name)
    event.target.value = ''
  }

  return (
    <div className="library-screen">
      <header className="site-header">
        <Brand />
        <div className="site-header-actions">
          <button className="btn ghost" onClick={() => fileInputRef.current?.click()}>
            Import .fountain
          </button>
          <button className="btn primary" onClick={onNew}>
            <span className="btn-plus">+</span> New screenplay
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".fountain,.txt,text/plain"
            className="visually-hidden"
            aria-label="Import a Fountain script"
            onChange={handleImport}
            tabIndex={-1}
          />
        </div>
      </header>

      <main className="library-main">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" />
              Fountain-native screenwriting
            </p>
            <h1>
              Write the script.
              <br />
              <em>We'll handle the page.</em>
            </h1>
            <p className="hero-lede">
              A calm, fast workspace for screenwriters. Type in plain text, watch real screenplay
              pages take shape, and print a clean PDF when you're done.
            </p>
            <div className="hero-actions">
              <button className="btn primary large" onClick={onNew}>
                Start a new draft
              </button>
              <button className="btn ghost large" onClick={() => fileInputRef.current?.click()}>
                Import a script
              </button>
            </div>
            <p className="hero-note">Plain text in. Industry-standard pages out. No lock-in.</p>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="hero-page hero-page-back" />
            <div className="hero-page hero-page-mid" />
            <div className="hero-page hero-page-front">
              <span className="hp-number">1.</span>
              <p className="hp-scene">INT. COFFEE SHOP - DAY</p>
              <p className="hp-action">
                SARAH (30s, writer) sits at a corner table, laptop open, fingers flying.
              </p>
              <p className="hp-character">SARAH</p>
              <p className="hp-parenthetical">(to herself)</p>
              <p className="hp-dialogue">Finally. A format that just works.</p>
              <p className="hp-action">She smiles and keeps typing.</p>
            </div>
            <div className="hero-stamp">
              <span>Fountain</span>
              <span>native</span>
            </div>
          </div>
        </section>

        <section className="library-section">
          <div className="section-head">
            <div>
              <h2>Your drafts</h2>
              <p className="section-sub">
                {scripts.length} {scripts.length === 1 ? 'screenplay' : 'screenplays'} saved in this
                browser
              </p>
            </div>
            <label className="search-box">
              <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
                <circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <path d="M13.2 13.2L17 17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search drafts"
                aria-label="Search drafts"
              />
            </label>
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state">
              <p className="empty-kicker">No drafts found</p>
              <p className="empty-text">
                {query ? 'Try a different search term.' : 'Start your first screenplay in seconds.'}
              </p>
              <button className="btn primary" onClick={onNew}>
                New screenplay
              </button>
            </div>
          ) : (
            <div className="script-grid">
              {filtered.map((entry) => {
                const titleId = `script-title-${entry.script.id}`
                return (
                <article className="script-card" key={entry.script.id}>
                  <button
                    className="card-cover"
                    onClick={() => onOpen(entry.script.id)}
                    aria-labelledby={titleId}
                  >
                    <div className="mini-page" aria-hidden="true">
                      {entry.scene && <span className="mini-scene">{clip(entry.scene, 42)}</span>}
                      {entry.action && <span className="mini-action">{clip(entry.action, 88)}</span>}
                      {entry.character && (
                        <span className="mini-character">{clip(entry.character, 30)}</span>
                      )}
                      {entry.dialogue && (
                        <span className="mini-dialogue">{clip(entry.dialogue, 66)}</span>
                      )}
                      {!entry.scene && !entry.action && (
                        <span className="mini-empty">An empty page, waiting.</span>
                      )}
                    </div>
                    <span className="mini-pages" aria-hidden="true">
                      {entry.pages} {entry.pages === 1 ? 'page' : 'pages'}
                    </span>
                  </button>

                  <div className="card-body">
                    <h3 id={titleId}>
                      <button className="card-title-btn" onClick={() => onOpen(entry.script.id)}>
                        {entry.script.title.trim() || 'Untitled Screenplay'}
                      </button>
                    </h3>
                    <p className="card-meta">
                      Edited {relativeTime(entry.script.updatedAt)} · {wordLabel(entry.words)}
                    </p>
                    <div className="card-actions">
                      <button className="text-btn" onClick={() => onOpen(entry.script.id)}>
                        Open
                        <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
                          <path
                            d="M4 10h11M11 5.5l4.5 4.5-4.5 4.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                      <span className="card-actions-spacer" />
                      <button
                        className="icon-btn"
                        onClick={() => onDuplicate(entry.script.id)}
                        title="Duplicate draft"
                        aria-label={`Duplicate ${entry.script.title}`}
                      >
                        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
                          <rect x="7" y="7" width="8" height="9" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
                          <path d="M12.5 7V5.6A1.6 1.6 0 0010.9 4H5.6A1.6 1.6 0 004 5.6v7.3A1.6 1.6 0 005.6 14.5H7" fill="none" stroke="currentColor" strokeWidth="1.5" />
                        </svg>
                      </button>
                      <button
                        className="icon-btn danger"
                        onClick={() => onDelete(entry.script.id)}
                        title="Delete draft"
                        aria-label={`Delete ${entry.script.title}`}
                      >
                        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
                          <path d="M5.5 6h9M8 6V4.8A1.3 1.3 0 019.3 3.5h1.4A1.3 1.3 0 0112 4.8V6M6.5 6l.6 9.2A1.6 1.6 0 008.7 16.6h2.6a1.6 1.6 0 001.6-1.4L13.5 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </article>
                )
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <Brand compact />
        <p>Plain text in. Real screenplay pages out. Drafts stay in your browser.</p>
        <p className="footer-meta">Fountain syntax · print-ready PDF · .fountain export</p>
      </footer>
    </div>
  )
}
