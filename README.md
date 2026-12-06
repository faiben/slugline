# Slugline

A calm, Fountain-native screenwriting workspace. Write in plain text, see real screenplay pages, and print a clean PDF. Drafts are stored locally in the browser for this MVP.

**Live app:** https://faiben.github.io/slugline/

> The app itself is reachable from any device. Drafts still live in each browser's `localStorage`, so they do not sync between devices yet — use **Export .fountain** to move a script.

## Features

- **Fountain editor** with live syntax highlighting and a distraction-free writing surface
- **Format toolbar** to turn the current line into Scene, Action, Character, Dialogue, Parenthetical, Transition, or Centered text
- **Real screenplay preview** paginated as US Letter pages (60-character line, 54 lines per page)
- **Title page** generated from Fountain title-page metadata
- **Print / Save PDF** with correct Courier layout, indents, page numbers, and page breaks
- **Import** `.fountain` / `.txt`, **export** `.fountain`
- **Draft library** with search, duplicate, and delete
- **Autosave** to `localStorage`, plus a saved indicator
- **Three layouts**: Write, Split, Pages
- **Keyboard shortcuts**: `Alt + 1…7` formats the current line, `Tab` / `Shift + Tab` indent and outdent, `Ctrl/Cmd + Enter` cycles layouts, `Ctrl/Cmd + S` confirms the local save

## Run locally

```bash
npm install
npm run dev
```

The dev server uses port `5180`. If that port is busy, Vite picks the next free port and prints it.

## Build

```bash
npm run build
npm run preview
```

`npm run build` uses the root path and is best for local preview. `npm run build:pages` builds with the `/slugline/` base used by GitHub Pages.

## Deployment

Pushes to `main` deploy automatically to GitHub Pages through `.github/workflows/deploy.yml`. The workflow installs dependencies, runs `npm run build:pages`, and publishes `dist`.

To deploy manually, run the workflow from the **Actions** tab or push to `main`. The published URL is:

```
https://faiben.github.io/slugline/
```

If you rename the repository, update the `--base` value in the `build:pages` script and the Pages URL in this README.

## Supported Fountain syntax

| Element | Syntax |
| --- | --- |
| Title page | `Title:`, `Credit:`, `Author:`, `Source:`, `Draft date:`, `Contact:`, `Copyright:` |
| Scene heading | `INT.`, `EXT.`, `EST.`, `INT./EXT.`, `I/E`; force with a leading `.` |
| Action | Plain lines; force with a leading `!` |
| Character | Uppercase cue after a blank line; force with `@` |
| Dialogue | Lines following a character cue |
| Parenthetical | `(quietly)` inside dialogue |
| Transition | `CUT TO:`; force with `>` |
| Centered | `> THE END <` |
| Section | `# Act One` (hidden from the page) |
| Synopsis | `= One-line summary` (hidden from the page) |
| Notes | `[[inline note]]` and `/* boneyard */` (hidden from the page) |
| Page break | `===` on its own line |
| Emphasis | `**bold**`, `*italic*`, `***bold italic***`, `_underline_` |
| Scene numbers | `#12#` at the end of a scene heading (parsed, not yet printed) |

## PDF notes

Use **Print / PDF**, choose **Save as PDF**, paper size **Letter**, and turn off browser headers/footers. The app uses `@page { size: letter; margin: 0 }` and renders its own 8.5 × 11 inch pages, so the printed page already includes the 1.5" left margin and 1" other margins.

## Project structure

```
src/
  components/
    Brand.tsx          Wordmark and logo
    Dialog.tsx         Accessible modal shell
    dialogs.tsx        New/delete draft dialogs
    FountainEditor.tsx Textarea + syntax-highlight overlay + format actions
    FormatToolbar.tsx  One-click element formatting for the current line
    Library.tsx        Draft library and landing page
    Preview.tsx        Paginated page renderer + print document
    Studio.tsx         Editor workspace shell
  lib/
    fountain.ts        Fountain parser and script stats
    highlight.ts       Line classification for the editor
    layout.ts          Screenplay line wrapping and pagination
    samples.ts         Seed drafts and new-draft template
    storage.ts         localStorage persistence
    utils.ts           Download, slug, date helpers
  App.tsx              State, routing between library and editor
  index.css            Design system and print styles
```

## Current limitations / next steps

This is the MVP. The natural next increments are:

1. Accounts and cloud sync (Neon/Postgres + an API)
2. Final Draft `.fdx` export
3. Revision colors, scene numbers in the margin, and `(MORE)` / `(CONT'D)` handling across page breaks
4. Share links and draft history
5. Real-time collaboration
6. PWA/offline install

## Browser storage

Drafts live under the `slugline.library.v1` key in `localStorage`. Clearing site data removes them, so use **Export .fountain** for backups.
