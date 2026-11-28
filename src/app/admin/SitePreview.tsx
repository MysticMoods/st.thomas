'use client'

import { useRef, useState } from 'react'

import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/utils'

/** The public pages, in the order people meet them. */
const PAGES = [
  { path: '/', name: 'Home' },
  { path: '/hall', name: 'Parish hall' },
  { path: '/office', name: 'Parish office' },
  { path: '/obituary', name: 'Obituary' },
  { path: '/privacy', name: 'Privacy' },
  { path: '/credits', name: 'Credits' },
]

const WIDTHS = {
  desktop: { label: 'Computer', width: '100%' },
  phone: { label: 'Phone', width: '390px' },
} as const
type Width = keyof typeof WIDTHS

/**
 * The live site inside the dashboard, already in editing mode: every section
 * carries its own Edit button, and a save shows here at once. The page in the
 * frame knows it is framed (AdminMode), so it drops its own staff strip and
 * is never counted as a visit.
 */
export function SitePreview() {
  const frame = useRef<HTMLIFrameElement>(null)
  const [path, setPath] = useState('/')
  const [width, setWidth] = useState<Width>('desktop')
  const [loading, setLoading] = useState(true)

  function go(next: string) {
    setLoading(true)
    setPath(next)
    if (frame.current) frame.current.src = next
  }

  // Follow links clicked inside the frame, so the picker says where you are.
  function onLoad() {
    setLoading(false)
    try {
      const here = frame.current?.contentWindow?.location
      if (here) setPath(here.pathname + here.hash)
    } catch {
      /* same origin, so this is readable; a failure only leaves the label stale */
    }
  }

  const current = PAGES.find((p) => p.path === path.split('#')[0])?.path ?? ''

  return (
    <section className="flex h-[calc(100vh-8.5rem)] min-h-[32rem] flex-col overflow-hidden rounded-sm border border-[rgb(var(--line))] bg-[rgb(var(--card))]">
      <div className="flex flex-wrap items-center gap-2 border-b border-[rgb(var(--line))] px-4 py-3">
        <span className="mr-1 flex items-center gap-2 font-sans text-2xs font-semibold uppercase tracking-[0.16em] text-gold-600 dark:text-gold-400">
          <Icon name="sparkle" className="h-3.5 w-3.5" />
          Editing
        </span>

        <label className="sr-only" htmlFor="preview-page">
          Page
        </label>
        <select
          id="preview-page"
          value={current}
          onChange={(e) => go(e.target.value)}
          className="field !w-auto !py-2 !text-sm"
        >
          {current ? null : <option value="">{path}</option>}
          {PAGES.map((p) => (
            <option key={p.path} value={p.path}>
              {p.name}
            </option>
          ))}
        </select>

        <div className="flex rounded-sm border border-[rgb(var(--line))]" role="group" aria-label="Screen size">
          {(Object.keys(WIDTHS) as Width[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setWidth(key)}
              aria-pressed={width === key}
              title={WIDTHS[key].label}
              className={cn(
                'px-3 py-2 font-sans text-2xs uppercase tracking-[0.14em] transition-colors',
                width === key ? 'bg-gold-400 text-navy-950' : 'text-[rgb(var(--muted))] hover:text-gold-500',
              )}
            >
              {WIDTHS[key].label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setLoading(true)
            frame.current?.contentWindow?.location.reload()
          }}
          className="rounded-sm border border-[rgb(var(--line))] px-3 py-2 font-sans text-2xs uppercase tracking-[0.14em] text-[rgb(var(--muted))] transition-colors hover:border-gold-400 hover:text-gold-500"
        >
          Reload
        </button>

        <a
          href={path}
          target="_blank"
          rel="noreferrer"
          className="ml-auto flex items-center gap-1.5 rounded-sm border border-[rgb(var(--line))] px-3 py-2 font-sans text-2xs uppercase tracking-[0.14em] text-[rgb(var(--muted))] transition-colors hover:border-gold-400 hover:text-gold-500"
        >
          Open in new tab
          <Icon name="arrowRight" className="h-3 w-3" />
        </a>
      </div>

      <p className="border-b border-[rgb(var(--line))] bg-gold-400/10 px-4 py-2 font-sans text-2xs text-[rgb(var(--muted))]">
        Every section carries an <strong className="text-[rgb(var(--ink))]">Edit</strong> button. Changes
        save straight to the live site.
      </p>

      <div className="relative flex flex-1 justify-center overflow-hidden bg-[rgb(var(--page-alt))]">
        {loading ? <div className="skeleton absolute inset-0 opacity-60" aria-hidden="true" /> : null}
        <iframe
          ref={frame}
          src="/"
          title="The parish site, open for editing"
          onLoad={onLoad}
          style={{ width: WIDTHS[width].width }}
          className={cn(
            'relative h-full max-w-full bg-white transition-[width] duration-300',
            width === 'phone' && 'border-x border-[rgb(var(--line))]',
          )}
        />
      </div>
    </section>
  )
}
