import { isCharacterCue, isSceneHeading, isTransition, splitTitlePage } from './fountain'

export type HighlightKind =
  | 'scene'
  | 'action'
  | 'character'
  | 'parenthetical'
  | 'dialogue'
  | 'transition'
  | 'centered'
  | 'section'
  | 'synopsis'
  | 'pagebreak'
  | 'note'
  | 'title'
  | 'blank'

export interface HighlightLine {
  text: string
  kind: HighlightKind
}

export function highlightFountain(source: string): HighlightLine[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const { bodyStart } = splitTitlePage(lines)
  const result: HighlightLine[] = []

  let inBoneyard = false
  let inDialogue = false
  let previousBlank = true

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]

    if (index < bodyStart) {
      result.push({ text: line, kind: 'title' })
      continue
    }

    if (inBoneyard) {
      if (line.includes('*/')) inBoneyard = false
      result.push({ text: line, kind: 'note' })
      continue
    }

    if (line.includes('/*')) {
      if (!line.includes('*/')) inBoneyard = true
      result.push({ text: line, kind: 'note' })
      continue
    }

    const text = line.trim()

    if (!text) {
      inDialogue = false
      previousBlank = true
      result.push({ text: line, kind: 'blank' })
      continue
    }

    if (inDialogue) {
      const kind = text.startsWith('(') && text.endsWith(')') ? 'parenthetical' : 'dialogue'
      result.push({ text: line, kind })
      previousBlank = false
      continue
    }

    if (text.startsWith('#')) {
      result.push({ text: line, kind: 'section' })
      previousBlank = false
      continue
    }

    if (text.startsWith('=')) {
      result.push({ text: line, kind: /^={3,}$/.test(text) ? 'pagebreak' : 'synopsis' })
      previousBlank = false
      continue
    }

    if (text.startsWith('[[') || text.startsWith('/*')) {
      result.push({ text: line, kind: 'note' })
      previousBlank = false
      continue
    }

    if (text.startsWith('.') && !text.startsWith('..')) {
      result.push({ text: line, kind: 'scene' })
      previousBlank = false
      continue
    }

    if (text.startsWith('!')) {
      result.push({ text: line, kind: 'action' })
      previousBlank = false
      continue
    }

    if (text.startsWith('>')) {
      result.push({ text: line, kind: text.endsWith('<') ? 'centered' : 'transition' })
      previousBlank = false
      continue
    }

    if (isSceneHeading(text)) {
      result.push({ text: line, kind: 'scene' })
      previousBlank = false
      continue
    }

    if (isTransition(text)) {
      result.push({ text: line, kind: 'transition' })
      previousBlank = false
      continue
    }

    const forcedCharacter = text.startsWith('@')
    const cue = forcedCharacter ? text.slice(1).trim() : text
    const nextLine = lines[index + 1]?.trim() ?? ''

    if (forcedCharacter || (nextLine !== '' && previousBlank && isCharacterCue(cue))) {
      result.push({ text: line, kind: 'character' })
      inDialogue = true
      previousBlank = false
      continue
    }

    result.push({ text: line, kind: 'action' })
    previousBlank = false
  }

  return result
}
