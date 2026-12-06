export type BlockType =
  | 'scene'
  | 'action'
  | 'character'
  | 'parenthetical'
  | 'dialogue'
  | 'transition'
  | 'centered'
  | 'pagebreak'
  | 'section'
  | 'synopsis'

export interface Block {
  type: BlockType
  text: string
  sceneNumber?: string
  level?: number
}

export interface TitlePage {
  title?: string
  credit?: string
  author?: string
  source?: string
  draftDate?: string
  contact?: string
  copyright?: string
  notes?: string
}

export interface ScriptStats {
  words: number
  scenes: number
  characters: string[]
}

export interface ParsedScript {
  titlePage: TitlePage
  blocks: Block[]
  stats: ScriptStats
}

const TITLE_KEYS: Record<string, keyof TitlePage> = {
  title: 'title',
  credit: 'credit',
  author: 'author',
  authors: 'author',
  source: 'source',
  'draft date': 'draftDate',
  contact: 'contact',
  copyright: 'copyright',
  notes: 'notes',
}

const SCENE_RE = /^(INT|EXT|EST|INT\.\/EXT|INT\/EXT|I\/E)[.\s]/i
const TRANSITION_RE = /^[A-Z0-9 .'\-/]+TO:$/

export function isSceneHeading(line: string): boolean {
  const text = line.trim()
  if (!text) return false
  return SCENE_RE.test(text)
}

export function isTransition(line: string): boolean {
  const text = line.trim()
  if (!text) return false
  return TRANSITION_RE.test(text) && text === text.toUpperCase()
}

export function isCharacterCue(line: string): boolean {
  const text = line.trim()
  if (!text || text.length > 50) return false
  if (SCENE_RE.test(text)) return false
  if (TRANSITION_RE.test(text)) return false
  if (/^[().#>=\-]/.test(text)) return false

  const letters = text.replace(/[^A-Za-z]/g, '')
  if (!letters) return false
  const upper = text.replace(/[^A-Z]/g, '')
  return upper.length / letters.length >= 0.85
}

interface TitleSplit {
  titlePage: TitlePage
  bodyStart: number
}

export function splitTitlePage(lines: string[]): TitleSplit {
  const titlePage: TitlePage = {}
  let cursor = 0

  while (cursor < lines.length && lines[cursor].trim() === '') cursor += 1

  const first = lines[cursor]?.match(/^([A-Za-z][A-Za-z ]{0,20}):\s*(.*)$/)
  if (!first || !TITLE_KEYS[first[1].toLowerCase()]) {
    return { titlePage, bodyStart: 0 }
  }

  let activeKey: keyof TitlePage | null = null
  let activeValue = ''

  const flush = () => {
    if (activeKey) titlePage[activeKey] = activeValue.trim()
  }

  for (; cursor < lines.length; cursor += 1) {
    const line = lines[cursor]
    if (line.trim() === '') {
      flush()
      cursor += 1
      break
    }

    const match = line.match(/^([A-Za-z][A-Za-z ]{0,20}):\s*(.*)$/)
    const mapped = match ? TITLE_KEYS[match[1].toLowerCase()] : undefined

    if (match && mapped) {
      flush()
      activeKey = mapped
      activeValue = match[2]
    } else if (activeKey) {
      activeValue += (activeValue ? '\n' : '') + line.trim()
    } else {
      break
    }
  }

  flush()

  while (cursor < lines.length && lines[cursor].trim() === '') cursor += 1
  if (/^={3,}$/.test(lines[cursor]?.trim() ?? '')) {
    cursor += 1
    while (cursor < lines.length && lines[cursor].trim() === '') cursor += 1
  }

  return { titlePage, bodyStart: cursor }
}

function stripBoneyards(lines: string[]): string[] {
  let inBoneyard = false

  return lines.map((line) => {
    let out = ''
    let rest = line

    while (rest.length > 0) {
      if (inBoneyard) {
        const end = rest.indexOf('*/')
        if (end === -1) return out
        rest = rest.slice(end + 2)
        inBoneyard = false
      } else {
        const start = rest.indexOf('/*')
        if (start === -1) {
          out += rest
          break
        }
        out += rest.slice(0, start)
        const end = rest.indexOf('*/', start + 2)
        if (end === -1) {
          inBoneyard = true
          break
        }
        rest = rest.slice(end + 2)
      }
    }

    return out
  })
}

const NOTE_RE = /\[\[[^\]]*\]\]/g

function stripNotes(text: string): string {
  return text.replace(NOTE_RE, '').replace(/\s+$/, '')
}

function extractSceneNumber(line: string): { text: string; number?: string } {
  const match = line.match(/#([^#]+)#\s*$/)
  if (!match) return { text: line }
  return {
    text: line.slice(0, match.index).trim(),
    number: match[1].trim(),
  }
}

function isSpecialStart(line: string): boolean {
  const text = line.trim()
  if (!text) return true
  if (text.startsWith('#') || text.startsWith('=') || text.startsWith('>') || text.startsWith('@')) return true
  if (text.startsWith('.')) return true
  if (text.startsWith('!')) return true
  if (text.startsWith('/*') || text.startsWith('[[')) return true
  if (isSceneHeading(text) || isTransition(text)) return true
  return false
}

export function parseFountain(source: string): ParsedScript {
  const normalized = source.replace(/\r\n?/g, '\n')
  const rawLines = normalized.split('\n')
  const { titlePage, bodyStart } = splitTitlePage(rawLines)
  const lines = stripBoneyards(rawLines.slice(bodyStart))
  const blocks: Block[] = []

  let index = 0
  let previousBlank = true

  while (index < lines.length) {
    const raw = lines[index]
    const line = stripNotes(raw.trim())

    if (!line) {
      previousBlank = true
      index += 1
      continue
    }

    if (line.startsWith('#')) {
      const level = (line.match(/^#+/) ?? ['#'])[0].length
      blocks.push({ type: 'section', text: line.replace(/^#+\s*/, ''), level })
      previousBlank = false
      index += 1
      continue
    }

    if (line.startsWith('=')) {
      if (/^={3,}$/.test(line)) {
        blocks.push({ type: 'pagebreak', text: '' })
      } else {
        blocks.push({ type: 'synopsis', text: line.replace(/^=\s*/, '') })
      }
      previousBlank = false
      index += 1
      continue
    }

    if (line.startsWith('[[') || line.startsWith('/*')) {
      previousBlank = false
      index += 1
      continue
    }

    if (line.startsWith('.') && !line.startsWith('..')) {
      const cleaned = extractSceneNumber(line.slice(1).trim())
      blocks.push({ type: 'scene', text: cleaned.text.toUpperCase(), sceneNumber: cleaned.number })
      previousBlank = false
      index += 1
      continue
    }

    if (line.startsWith('!')) {
      blocks.push({ type: 'action', text: line.slice(1).trim() })
      previousBlank = false
      index += 1
      continue
    }

    if (line.startsWith('>')) {
      const inner = line.replace(/^>\s*/, '').replace(/\s*<$/, '').trim()
      if (line.endsWith('<')) {
        blocks.push({ type: 'centered', text: inner })
      } else {
        blocks.push({ type: 'transition', text: inner.toUpperCase() })
      }
      previousBlank = false
      index += 1
      continue
    }

    if (isSceneHeading(line)) {
      const cleaned = extractSceneNumber(line)
      blocks.push({ type: 'scene', text: cleaned.text.toUpperCase(), sceneNumber: cleaned.number })
      previousBlank = false
      index += 1
      continue
    }

    if (isTransition(line)) {
      blocks.push({ type: 'transition', text: line.toUpperCase() })
      previousBlank = false
      index += 1
      continue
    }

    const forcedCharacter = line.startsWith('@')
    const characterText = forcedCharacter ? line.slice(1).trim() : line
    const nextLine = lines[index + 1]?.trim() ?? ''

    if (
      forcedCharacter ||
      (nextLine !== '' && previousBlank && isCharacterCue(characterText))
    ) {
      blocks.push({ type: 'character', text: characterText.toUpperCase() })
      index += 1

      while (index < lines.length) {
        const dialogueLine = stripNotes(lines[index].trim())
        if (!dialogueLine) break

        if (dialogueLine.startsWith('(') && dialogueLine.endsWith(')')) {
          blocks.push({ type: 'parenthetical', text: dialogueLine })
          index += 1
          continue
        }

        const parts: string[] = []
        while (index < lines.length) {
          const candidate = stripNotes(lines[index].trim())
          if (!candidate) break
          if (candidate.startsWith('(') && candidate.endsWith(')')) break
          parts.push(candidate)
          index += 1
        }

        if (parts.length > 0) {
          blocks.push({ type: 'dialogue', text: parts.join('\n') })
        }
      }

      previousBlank = false
      continue
    }

    const actionParts: string[] = [line]
    index += 1

    while (index < lines.length) {
      const candidate = stripNotes(lines[index].trim())
      if (!candidate) break
      if (isSpecialStart(candidate)) break
      if (isCharacterCue(candidate)) break
      actionParts.push(candidate)
      index += 1
    }

    blocks.push({ type: 'action', text: actionParts.join('\n') })
    previousBlank = false
  }

  const bodyText = blocks
    .filter((block) => block.type !== 'section' && block.type !== 'synopsis' && block.type !== 'pagebreak')
    .map((block) => block.text)
    .join(' ')

  const words = bodyText.split(/\s+/).filter(Boolean).length
  const scenes = blocks.filter((block) => block.type === 'scene').length
  const characters = Array.from(
    new Set(
      blocks
        .filter((block) => block.type === 'character')
        .map((block) => block.text.replace(/\s*\(.*\)$/, '').trim()),
    ),
  )

  return {
    titlePage,
    blocks,
    stats: { words, scenes, characters },
  }
}

export interface StatsSummary {
  words: number
  scenes: number
  characters: number
  pages: number
}

export function summarize(source: string, pages: number): StatsSummary {
  const parsed = parseFountain(source)
  return {
    words: parsed.stats.words,
    scenes: parsed.stats.scenes,
    characters: parsed.stats.characters.length,
    pages,
  }
}
