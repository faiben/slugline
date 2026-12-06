import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ParsedScript, TitlePage } from '../lib/fountain'
import {
  CHAR_WIDTH,
  PAGE_GAP,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  type Layout,
  type Page,
} from '../lib/layout'

const INLINE_RE = /(\*\*\*[^*\n]+\*\*\*|\*\*[^*\n]+\*\*|\*[^*\n]+\*|_[^_\n]+_)/g

function renderInline(text: string): ReactNode {
  if (!text) return null

  return text.split(INLINE_RE).map((part, index) => {
    if (part.startsWith('***') && part.endsWith('***')) {
      return (
        <strong key={index}>
          <em>{part.slice(3, -3)}</em>
        </strong>
      )
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index}>{part.slice(1, -1)}</em>
    }
    if (part.startsWith('_') && part.endsWith('_')) {
      return <u key={index}>{part.slice(1, -1)}</u>
    }
    return <span key={index}>{part}</span>
  })
}

function hasTitlePage(titlePage: TitlePage): boolean {
  return Boolean(
    titlePage.title ||
      titlePage.credit ||
      titlePage.author ||
      titlePage.source ||
      titlePage.draftDate ||
      titlePage.contact ||
      titlePage.copyright,
  )
}

function TitlePageView({ titlePage }: { titlePage: TitlePage }) {
  return (
    <div className="page title-page">
      <div className="title-page-inner">
        {titlePage.title && <h1 className="tp-title">{titlePage.title}</h1>}
        {titlePage.credit && <p className="tp-credit">{titlePage.credit}</p>}
        {titlePage.author && <p className="tp-author">{titlePage.author}</p>}
      </div>
      <div className="tp-bottom">
        {titlePage.source && <p>{titlePage.source}</p>}
        {titlePage.draftDate && <p>{titlePage.draftDate}</p>}
        {titlePage.contact && <p className="tp-contact">{titlePage.contact}</p>}
        {titlePage.copyright && <p>{titlePage.copyright}</p>}
      </div>
    </div>
  )
}

function ScreenplayPage({ page }: { page: Page }) {
  return (
    <div className="page screenplay-page">
      <span className="page-number">{page.number}.</span>
      <div className="page-content">
        {page.lines.length === 0 && (
          <p className="empty-page-note screen-only">Your first page begins in the editor.</p>
        )}
        {page.lines.map((line, index) => (
          <div
            key={index}
            className={`page-line kind-${line.kind}`}
            style={{
              marginLeft: line.indent * CHAR_WIDTH,
              width: line.width * CHAR_WIDTH,
              textAlign: line.align,
            }}
          >
            {renderInline(line.text)}
          </div>
        ))}
      </div>
    </div>
  )
}

interface PreviewProps {
  parsed: ParsedScript
  layout: Layout
}

export default function Preview({ parsed, layout }: PreviewProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const titlePage = hasTitlePage(parsed.titlePage)
  const pageCount = layout.pages.length + (titlePage ? 1 : 0)
  const stackHeight = pageCount * PAGE_HEIGHT + (pageCount - 1) * PAGE_GAP

  useEffect(() => {
    const element = scrollRef.current
    if (!element) return

    const measure = () => {
      const available = element.clientWidth - 48
      const next = Math.min(1, Math.max(0.5, available / PAGE_WIDTH))
      setScale(next)
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="preview-scroll" ref={scrollRef}>
      <div
        className="preview-stack"
        style={{ width: PAGE_WIDTH * scale, height: stackHeight * scale }}
      >
        <div
          className="preview-pages"
          style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}
        >
          {titlePage && <TitlePageView titlePage={parsed.titlePage} />}
          {layout.pages.map((page) => (
            <ScreenplayPage key={page.number} page={page} />
          ))}
        </div>
      </div>
    </div>
  )
}

export function PrintDocument({ parsed, layout }: PreviewProps) {
  return (
    <div className="print-root" aria-hidden="true">
      {hasTitlePage(parsed.titlePage) && <TitlePageView titlePage={parsed.titlePage} />}
      {layout.pages.map((page) => (
        <ScreenplayPage key={page.number} page={page} />
      ))}
    </div>
  )
}
