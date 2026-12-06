import type { Block, ParsedScript } from './fountain'

export const PAGE_WIDTH = 816
export const PAGE_HEIGHT = 1056
export const CHAR_WIDTH = 9.6
export const LINES_PER_PAGE = 54
export const CHARS_PER_LINE = 60
export const PAGE_GAP = 36

export type LineKind = Block['type'] | 'blank'

export interface PageLine {
  text: string
  kind: LineKind
  indent: number
  width: number
  align?: 'left' | 'right' | 'center'
}

export interface Page {
  number: number
  lines: PageLine[]
}

export interface Layout {
  pages: Page[]
  bodyPageCount: number
}

interface Unit {
  lines: PageLine[]
  isScene: boolean
  pageBreak?: boolean
}

function blankLine(): PageLine {
  return { text: '', kind: 'blank', indent: 0, width: CHARS_PER_LINE }
}

function wrapText(text: string, width: number): string[] {
  const output: string[] = []

  for (const rawLine of text.split('\n')) {
    const words = rawLine.split(/\s+/).filter(Boolean)
    if (words.length === 0) {
      output.push('')
      continue
    }

    let current = ''

    for (const word of words) {
      if (!current) {
        current = word
      } else if (current.length + 1 + word.length <= width) {
        current += ` ${word}`
      } else {
        output.push(current)
        current = word
      }

      while (current.length > width) {
        output.push(current.slice(0, width))
        current = current.slice(width)
      }
    }

    if (current) output.push(current)
  }

  return output.length > 0 ? output : ['']
}

function makeLines(
  text: string,
  kind: LineKind,
  indent: number,
  width: number,
  align?: 'left' | 'right' | 'center',
): PageLine[] {
  return wrapText(text, width).map((line) => ({ text: line, kind, indent, width, align }))
}

function blockLines(block: Block): PageLine[] {
  switch (block.type) {
    case 'scene':
      return makeLines(block.text, 'scene', 0, CHARS_PER_LINE)
    case 'action':
      return makeLines(block.text, 'action', 0, CHARS_PER_LINE)
    case 'character':
      return makeLines(block.text, 'character', 22, 38)
    case 'parenthetical':
      return makeLines(block.text, 'parenthetical', 16, 30)
    case 'dialogue':
      return makeLines(block.text, 'dialogue', 10, 35)
    case 'transition':
      return makeLines(block.text, 'transition', 0, CHARS_PER_LINE, 'right')
    case 'centered':
      return makeLines(block.text, 'centered', 0, CHARS_PER_LINE, 'center')
    default:
      return []
  }
}

function buildUnits(blocks: Block[]): Unit[] {
  const units: Unit[] = []
  let index = 0

  while (index < blocks.length) {
    const block = blocks[index]

    if (block.type === 'pagebreak') {
      units.push({ lines: [], isScene: false, pageBreak: true })
      index += 1
      continue
    }

    if (block.type === 'section' || block.type === 'synopsis') {
      index += 1
      continue
    }

    if (block.type === 'character') {
      const lines = blockLines(block)
      index += 1

      while (index < blocks.length) {
        const next = blocks[index]
        if (next.type !== 'parenthetical' && next.type !== 'dialogue') break
        lines.push(...blockLines(next))
        index += 1
      }

      lines.push(blankLine())
      units.push({ lines, isScene: false })
      continue
    }

    const lines = blockLines(block)
    lines.push(blankLine())
    units.push({ lines, isScene: block.type === 'scene' })
    index += 1
  }

  return units
}

export function layoutScript(parsed: ParsedScript): Layout {
  const units = buildUnits(parsed.blocks)
  const pages: Page[] = []
  let current: PageLine[] = []

  function flush() {
    while (current.length > 0 && current[current.length - 1].text === '') {
      current.pop()
    }
    if (current.length > 0) {
      pages.push({ number: pages.length + 1, lines: current })
    }
    current = []
  }

  for (const unit of units) {
    if (unit.pageBreak) {
      flush()
      continue
    }

    if (unit.isScene && current.length > 0 && current.length + 2 > LINES_PER_PAGE) {
      flush()
    }

    if (unit.lines.length <= LINES_PER_PAGE && current.length + unit.lines.length > LINES_PER_PAGE) {
      flush()
    }

    for (const line of unit.lines) {
      if (current.length >= LINES_PER_PAGE) flush()
      if (line.text === '' && current.length === 0) continue
      current.push(line)
    }
  }

  flush()

  if (pages.length === 0) {
    pages.push({ number: 1, lines: [] })
  }

  return { pages, bodyPageCount: pages.length }
}
