import {
  forwardRef,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  type KeyboardEvent,
} from 'react'
import { isCharacterCue, isSceneHeading, isTransition } from '../lib/fountain'
import { highlightFountain, type HighlightKind } from '../lib/highlight'

export type FormatKind =
  | 'scene'
  | 'action'
  | 'character'
  | 'parenthetical'
  | 'dialogue'
  | 'transition'
  | 'centered'

export interface EditorHandle {
  applyFormat: (kind: FormatKind) => void
  focus: () => void
}

interface FountainEditorProps {
  value: string
  onChange: (value: string) => void
  /** Reports the Fountain element on the caret's line, for toolbar state. */
  onContextChange?: (kind: HighlightKind | null) => void
}

export const FORMAT_KINDS: FormatKind[] = [
  'scene',
  'action',
  'character',
  'dialogue',
  'parenthetical',
  'transition',
  'centered',
]

/** Remove Fountain element markers so a line can be re-formatted. */
function stripMarkers(raw: string): string {
  let body = raw.trim()
  if (/^[@!>]/.test(body) || (body.startsWith('.') && !body.startsWith('..'))) {
    body = body.slice(1).trim()
  }
  if (body.endsWith('<')) body = body.slice(0, -1).trim()
  return body
}

/** Return true when the caret line is already inside a dialogue block. */
function hasCueAbove(source: string, lineStart: number): boolean {
  if (lineStart === 0) return false

  const before = source.slice(0, lineStart)
  const lines = before.split('\n')
  let index = lines.length - 1

  // The split ends with the empty string produced by the newline at lineStart.
  if (lines[index] === '') index -= 1

  const block: string[] = []
  while (index >= 0 && lines[index].trim() !== '') {
    block.unshift(lines[index].trim())
    index -= 1
  }

  if (block.length === 0) return false
  const first = block[0]
  return first.startsWith('@') || isCharacterCue(first)
}

interface BlockFormat {
  lines: string[]
  /** Selection relative to the start of the replaced block. */
  select?: [number, number]
}

function formatLine(raw: string, kind: FormatKind): BlockFormat {
  const body = stripMarkers(raw)
  const empty = body.length === 0

  switch (kind) {
    case 'scene': {
      const text = empty ? 'INT. LOCATION - DAY' : body
      const upper = text.toUpperCase()
      const prefix = isSceneHeading(upper) ? '' : '.'
      const result = `${prefix}${upper}`
      return {
        lines: [result],
        select: empty ? [prefix.length, result.length] : undefined,
      }
    }

    case 'action': {
      const text = empty ? 'Describe the action.' : body
      // Only force with "!" when the plain line would be mistaken for
      // another element. Ordinary prose stays clean.
      const needsForce =
        isSceneHeading(text) ||
        isTransition(text) ||
        isCharacterCue(text) ||
        /^[#=@>]/.test(text)
      const result = needsForce ? `!${text}` : text
      return {
        lines: [result],
        select: empty ? [needsForce ? 1 : 0, result.length] : undefined,
      }
    }

    case 'character': {
      const text = empty ? 'CHARACTER' : body.toUpperCase()
      const result = `@${text}`
      return {
        lines: [result],
        select: empty ? [1, result.length] : undefined,
      }
    }

    case 'parenthetical': {
      const text = empty ? 'beat' : body
      const wrapped =
        text.startsWith('(') && text.endsWith(')') ? text : `(${text})`
      return {
        lines: [wrapped],
        select: empty ? [1, wrapped.length - 1] : undefined,
      }
    }

    case 'dialogue': {
      const text = empty ? 'Dialogue goes here.' : body
      return {
        lines: [text],
        select: empty ? [0, text.length] : undefined,
      }
    }

    case 'transition': {
      const text = (empty ? 'CUT TO' : body).toUpperCase()
      const withColon = text.endsWith(':') ? text : `${text}:`
      const result = `> ${withColon}`
      return {
        lines: [result],
        select: empty ? [2, result.length] : undefined,
      }
    }

    case 'centered': {
      const text = empty ? 'THE END' : body
      const result = `> ${text} <`
      return {
        lines: [result],
        select: empty ? [2, 2 + text.length] : undefined,
      }
    }
  }
}

const FountainEditor = forwardRef<EditorHandle, FountainEditorProps>(
  function FountainEditor({ value, onChange, onContextChange }, ref) {
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const highlightRef = useRef<HTMLPreElement>(null)
    const pendingSelection = useRef<[number, number] | null>(null)
    const lines = useMemo(() => highlightFountain(value), [value])
    const linesRef = useRef(lines)
    linesRef.current = lines

    useLayoutEffect(() => {
      const textarea = textareaRef.current
      const pending = pendingSelection.current
      if (!textarea || !pending) return
      pendingSelection.current = null
      textarea.focus()
      textarea.setSelectionRange(pending[0], pending[1])
      reportContext()
    }, [value])

    function focus() {
      textareaRef.current?.focus()
    }

    function reportContext() {
      const textarea = textareaRef.current
      if (!textarea || !onContextChange) return
      const lineIndex = textarea.value.slice(0, textarea.selectionStart).split('\n').length - 1
      onContextChange(linesRef.current[lineIndex]?.kind ?? null)
    }

    function replaceBlock(
      source: string,
      lineStart: number,
      lineEnd: number,
      replacement: string,
      select: [number, number] | null,
    ) {
      const textarea = textareaRef.current
      const next = source.slice(0, lineStart) + replacement + source.slice(lineEnd)
      const target: [number, number] = select
        ? [lineStart + select[0], lineStart + select[1]]
        : [lineStart + replacement.length, lineStart + replacement.length]
      pendingSelection.current = target
      onChange(next)

      requestAnimationFrame(() => {
        // The layout effect handles the normal case once the new value is
        // committed. This fallback covers a no-op replacement.
        if (!textarea || !pendingSelection.current) return
        pendingSelection.current = null
        textarea.focus()
        textarea.setSelectionRange(target[0], target[1])
        reportContext()
      })
    }

    function applyFormat(kind: FormatKind) {
      const textarea = textareaRef.current
      if (!textarea) return

      const source = textarea.value
      const selectionStart = textarea.selectionStart
      const selectionEnd = textarea.selectionEnd
      const lineStart = source.lastIndexOf('\n', selectionStart - 1) + 1
      const foundEnd = source.indexOf('\n', selectionEnd)
      const lineEnd = foundEnd === -1 ? source.length : foundEnd
      const rawLines = source.slice(lineStart, lineEnd).split('\n')

      if (kind === 'dialogue') {
        const texts = rawLines
          .map((line) => stripMarkers(line))
          .filter((line) => line.length > 0)
        const body = texts.length > 0 ? texts : ['Dialogue goes here.']
        const inDialogue = hasCueAbove(source, lineStart)

        if (inDialogue) {
          replaceBlock(source, lineStart, lineEnd, body.join('\n'), null)
          return
        }

        const replacement = ['CHARACTER', ...body].join('\n')
        replaceBlock(source, lineStart, lineEnd, replacement, [0, 'CHARACTER'.length])
        return
      }

      const formatted = rawLines.map((line) => {
        if (!line.trim()) return line
        return formatLine(line, kind).lines.join('\n')
      })

      let select: [number, number] | null = null
      if (rawLines.length === 1) {
        const single = formatLine(rawLines[0], kind)
        formatted[0] = single.lines.join('\n')
        select = single.select ?? null
      }

      replaceBlock(source, lineStart, lineEnd, formatted.join('\n'), select)
    }

    useImperativeHandle(ref, () => ({ applyFormat, focus }))

    function handleScroll() {
      const textarea = textareaRef.current
      const highlight = highlightRef.current
      if (!textarea || !highlight) return
      highlight.scrollTop = textarea.scrollTop
      highlight.scrollLeft = textarea.scrollLeft
    }

    function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
      const textarea = event.currentTarget
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const formatIndex = Number(event.key) - 1

      if (
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        Number.isInteger(formatIndex) &&
        formatIndex >= 0 &&
        formatIndex < FORMAT_KINDS.length
      ) {
        event.preventDefault()
        applyFormat(FORMAT_KINDS[formatIndex])
        return
      }

      if (event.key !== 'Tab') return
      event.preventDefault()

      if (event.shiftKey) {
        const lineStart = value.lastIndexOf('\n', start - 1) + 1
        let remove = 0
        while (remove < 2 && value[lineStart + remove] === ' ') remove += 1
        if (remove === 0) return

        const next = value.slice(0, lineStart) + value.slice(lineStart + remove)
        pendingSelection.current = [
          Math.max(lineStart, start - remove),
          Math.max(lineStart, end - remove),
        ]
        onChange(next)
        return
      }

      const next = `${value.slice(0, start)}  ${value.slice(end)}`
      pendingSelection.current = [start + 2, start + 2]
      onChange(next)
    }

    return (
      <div className="fountain-editor">
        <pre className="editor-highlight" ref={highlightRef} aria-hidden="true">
          {lines.map((line, index) => {
            const newline = index < lines.length - 1 ? '\n' : ''
            if (line.kind === 'title') {
              const colon = line.text.indexOf(':')
              if (colon > 0) {
                return (
                  <span key={index} className="hl hl-title">
                    <span className="hl-key">{line.text.slice(0, colon + 1)}</span>
                    {line.text.slice(colon + 1)}
                    {newline}
                  </span>
                )
              }
            }
            return (
              <span key={index} className={`hl hl-${line.kind}`}>
                {line.text}
                {newline}
              </span>
            )
          })}
          {'\u200b'}
        </pre>

        <textarea
          ref={textareaRef}
          className="editor-textarea"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          onSelect={reportContext}
          onKeyUp={reportContext}
          onClick={reportContext}
          onFocus={reportContext}
          spellCheck
          autoCapitalize="sentences"
          autoCorrect="on"
          wrap="soft"
          aria-label="Screenplay text in Fountain format"
        />
      </div>
    )
  },
)

export default FountainEditor
