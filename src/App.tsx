import { useCallback, useEffect, useRef, useState } from 'react'
import type { Script, StudioMode } from './types'
import { createNewScriptContent } from './lib/samples'
import { loadScripts, saveScripts, uid } from './lib/storage'
import { downloadText, slugify } from './lib/utils'
import Library from './components/Library'
import Studio from './components/Studio'
import { DeleteScriptDialog, NewScriptDialog } from './components/dialogs'

const MODE_KEY = 'slugline.mode'

function readInitialMode(): StudioMode {
  try {
    const stored = localStorage.getItem(MODE_KEY)
    if (stored === 'write' || stored === 'split' || stored === 'preview') return stored
  } catch {
    // Ignore unavailable storage.
  }
  return window.innerWidth < 1080 ? 'write' : 'split'
}

export default function App() {
  const [scripts, setScripts] = useState<Script[]>(loadScripts)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [mode, setMode] = useState<StudioMode>(readInitialMode)
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved')
  const [newOpen, setNewOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const saveTimer = useRef<number | null>(null)
  const toastTimer = useRef<number | null>(null)

  const activeScript = activeId ? scripts.find((script) => script.id === activeId) ?? null : null
  const deleteTarget = deleteId ? scripts.find((script) => script.id === deleteId) ?? null : null

  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => saveScripts(scripts), 200)
    return () => window.clearTimeout(timer)
  }, [scripts])

  useEffect(() => {
    try {
      localStorage.setItem(MODE_KEY, mode)
    } catch {
      // Ignore unavailable storage.
    }
  }, [mode])

  useEffect(() => {
    const onBeforeUnload = () => saveScripts(scripts)
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [scripts])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      if (saveTimer.current) window.clearTimeout(saveTimer.current)
    }
  }, [])

  function markSaving() {
    setSaveState('saving')
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => setSaveState('saved'), 650)
  }

  function updateActive(patch: Partial<Pick<Script, 'title' | 'content'>>) {
    if (!activeId) return
    setScripts((previous) =>
      previous.map((script) =>
        script.id === activeId ? { ...script, ...patch, updatedAt: Date.now() } : script,
      ),
    )
    markSaving()
  }

  function openScript(id: string) {
    setActiveId(id)
    setSaveState('saved')
  }

  function createScript(title: string) {
    const now = Date.now()
    const script: Script = {
      id: uid('script'),
      title,
      content: createNewScriptContent(title),
      createdAt: now,
      updatedAt: now,
    }
    setScripts((previous) => [script, ...previous])
    setActiveId(script.id)
    setNewOpen(false)
    setSaveState('saved')
    showToast('New draft created')
  }

  function importScript(text: string, filename: string) {
    const titleMatch = text.match(/^Title:\s*(.+)$/im)
    const filenameTitle = filename
      .replace(/\.(fountain|txt)$/i, '')
      .replace(/[-_]+/g, ' ')
      .trim()
    const title = titleMatch?.[1].trim() || filenameTitle || 'Imported Screenplay'
    const now = Date.now()

    const script: Script = {
      id: uid('script'),
      title,
      content: text,
      createdAt: now,
      updatedAt: now,
    }

    setScripts((previous) => [script, ...previous])
    setActiveId(script.id)
    setSaveState('saved')
    showToast(`Imported “${title}”`)
  }

  function duplicateScript(id: string) {
    const source = scripts.find((script) => script.id === id)
    if (!source) return
    const now = Date.now()
    const copy: Script = {
      id: uid('script'),
      title: `${source.title.trim() || 'Untitled Screenplay'} (copy)`,
      content: source.content,
      createdAt: now,
      updatedAt: now,
    }
    setScripts((previous) => [copy, ...previous])
    showToast('Draft duplicated')
  }

  function confirmDelete() {
    if (!deleteId) return
    const target = scripts.find((script) => script.id === deleteId)
    setScripts((previous) => previous.filter((script) => script.id !== deleteId))
    if (activeId === deleteId) setActiveId(null)
    setDeleteId(null)
    showToast(target ? `Deleted “${target.title}”` : 'Draft deleted')
  }

  function exportScript() {
    if (!activeScript) return
    downloadText(`${slugify(activeScript.title)}.fountain`, activeScript.content)
    showToast('Fountain file downloaded')
  }

  async function printScript() {
    if (!activeScript) return
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready
      } catch {
        // Print anyway with the fallback Courier font.
      }
    }

    const previousTitle = document.title
    document.title = activeScript.title.trim() || 'Untitled Screenplay'
    const restore = () => {
      document.title = previousTitle
      window.removeEventListener('afterprint', restore)
    }
    window.addEventListener('afterprint', restore)
    window.print()
    window.setTimeout(restore, 1500)
  }

  return (
    <>
      {activeScript ? (
        <Studio
          script={activeScript}
          mode={mode}
          saveState={saveState}
          onMode={setMode}
          onChange={(content) => updateActive({ content })}
          onTitle={(title) => updateActive({ title })}
          onBack={() => setActiveId(null)}
          onExport={exportScript}
          onPrint={printScript}
          onToast={showToast}
        />
      ) : (
        <Library
          scripts={scripts}
          onOpen={openScript}
          onNew={() => setNewOpen(true)}
          onImport={importScript}
          onDuplicate={duplicateScript}
          onDelete={setDeleteId}
        />
      )}

      <NewScriptDialog open={newOpen} onClose={() => setNewOpen(false)} onCreate={createScript} />

      <DeleteScriptDialog
        open={deleteId !== null}
        scriptTitle={deleteTarget?.title ?? ''}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
      />

      {toast && (
        <div className="toast" role="status">
          <span className="toast-dot" />
          {toast}
        </div>
      )}
    </>
  )
}
