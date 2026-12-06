import type { FormatKind } from './FountainEditor'

interface FormatToolbarProps {
  active: FormatKind | null
  onFormat: (kind: FormatKind) => void
}

interface FormatItem {
  kind: FormatKind
  label: string
  name: string
  shortcut: string
}

const ITEMS: FormatItem[] = [
  { kind: 'scene', label: 'Scene', name: 'Scene heading', shortcut: 'Alt+1' },
  { kind: 'action', label: 'Action', name: 'Action', shortcut: 'Alt+2' },
  { kind: 'character', label: 'Char.', name: 'Character cue', shortcut: 'Alt+3' },
  { kind: 'dialogue', label: 'Dial.', name: 'Dialogue', shortcut: 'Alt+4' },
  { kind: 'parenthetical', label: 'Paren.', name: 'Parenthetical', shortcut: 'Alt+5' },
  { kind: 'transition', label: 'Trans.', name: 'Transition', shortcut: 'Alt+6' },
  { kind: 'centered', label: 'Center', name: 'Centered text', shortcut: 'Alt+7' },
]

export default function FormatToolbar({ active, onFormat }: FormatToolbarProps) {
  return (
    <div className="format-toolbar" role="toolbar" aria-label="Format the current line">
      {ITEMS.map((item) => (
        <button
          key={item.kind}
          type="button"
          className={`format-btn ${active === item.kind ? 'active' : ''}`}
          onClick={() => onFormat(item.kind)}
          onMouseDown={(event) => event.preventDefault()}
          title={`${item.name} (${item.shortcut})`}
          aria-label={`${item.label} (${item.shortcut}) — ${item.name}`}
          aria-pressed={active === item.kind}
          aria-keyshortcuts={item.shortcut}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
