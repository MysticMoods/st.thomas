'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { useState } from 'react'

import { useLang } from '@/lib/i18n'
import type { AboutContent } from '@/lib/types'
import { cn } from '@/lib/utils'

import { ArchiveViewer, type ArchivePicture } from './ArchiveViewer'
import { Icon } from './ui/Icon'
import { SmartImage } from './ui/SmartImage'

type Story = NonNullable<AboutContent['story']>
type Milestone = Story['milestones'][number]
type Open = (p: ArchivePicture) => void

const EASE = [0.16, 1, 0.3, 1] as const

/**
 * The parish's history as dated milestones: a year in gold, a short account,
 * and the archive's own photographs where there are any. A line runs down the
 * left on a phone and down the middle on a wide screen. Every archive picture
 * opens whole, so a handwritten letter can be read.
 */
export function ParishStory({ story }: { story: Story }) {
  const { t } = useLang()
  const [viewing, setViewing] = useState<ArchivePicture | null>(null)
  if (!story.milestones.length) return null

  return (
    <div className="mt-24 lg:mt-32">
      <div className="mx-auto max-w-2xl text-center">
        <span className="eyebrow">{t(story.eyebrow)}</span>
        <h3 className="mt-4 heading-lg">{t(story.title)}</h3>
        <span className="mx-auto mt-6 block gold-rule w-16" aria-hidden="true" />
        <p className="mt-6 body-text">{t(story.lede)}</p>
      </div>

      {story.tribute ? <Tribute tribute={story.tribute} onOpen={setViewing} /> : null}

      <ol className="relative mx-auto mt-14 max-w-5xl lg:mt-20">
        <span
          className="absolute bottom-0 left-[0.6rem] top-2 w-px bg-gradient-to-b from-gold-400/70 via-gold-400/40 to-transparent lg:left-1/2 lg:-translate-x-1/2"
          aria-hidden="true"
        />
        {story.milestones.map((m, i) => (
          <Entry key={`${m.year}-${i}`} m={m} right={i % 2 === 1} onOpen={setViewing} />
        ))}
      </ol>

      <ArchiveViewer picture={viewing} onClose={() => setViewing(null)} />
    </div>
  )
}

/** The man who gave the land, given room of his own. */
function Tribute({ tribute, onOpen }: { tribute: NonNullable<Story['tribute']>; onOpen: Open }) {
  const { t } = useLang()
  const reduce = useReducedMotion()

  return (
    <motion.figure
      initial={reduce ? undefined : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.9, ease: EASE }}
      className="relative mx-auto mt-14 grid max-w-4xl overflow-hidden rounded-sm border border-gold-400/25 bg-gradient-to-b from-navy-900 to-navy-950 shadow-sacred sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:mt-20"
    >
      <Picture
        p={{ src: tribute.image, full: tribute.full, caption: tribute.name }}
        onOpen={onOpen}
        sizes="(max-width: 640px) 100vw, 400px"
        frame="aspect-[4/5] w-full"
        plain
      />
      <figcaption className="flex flex-col justify-center gap-4 p-8 sm:p-10 lg:p-12">
        <span className="font-sans text-2xs uppercase tracking-[0.24em] text-gold-300">{t(tribute.eyebrow)}</span>
        <h4 className="font-display text-3xl leading-tight text-white sm:text-4xl">{t(tribute.name)}</h4>
        <p className="font-sans text-2xs uppercase tracking-[0.18em] text-stone-300/80">{t(tribute.role)}</p>
        <span className="h-px w-16 bg-gold-line" aria-hidden="true" />
        <p className="font-serif text-lg leading-relaxed text-stone-200/90">{t(tribute.text)}</p>
      </figcaption>
    </motion.figure>
  )
}

function Entry({ m, right, onOpen }: { m: Milestone; right: boolean; onOpen: Open }) {
  const { t } = useLang()
  const reduce = useReducedMotion()
  const pictures = [
    m.image ? { src: m.image, full: m.full, caption: m.caption } : null,
    m.image2 ? { src: m.image2, full: m.full2, caption: m.caption2 } : null,
  ].filter(Boolean) as ArchivePicture[]

  return (
    <motion.li
      initial={reduce ? undefined : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, ease: EASE }}
      className="relative pb-12 pl-10 last:pb-0 lg:grid lg:grid-cols-2 lg:gap-16 lg:pl-0 lg:pb-16"
    >
      {/* the node on the line */}
      <span
        className="absolute left-[0.6rem] top-1.5 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-gold-400 bg-[rgb(var(--page))] lg:left-1/2"
        aria-hidden="true"
      />

      <div className={cn('lg:pt-0', right ? 'lg:col-start-2' : 'lg:text-right')}>
        <p className="font-display text-3xl leading-none text-gold-600 tabular-nums dark:text-gold-400 sm:text-4xl">
          {m.year}
        </p>
        <h4 className="mt-3 font-display text-xl leading-snug text-[rgb(var(--ink))] sm:text-2xl">{t(m.title)}</h4>
        <p className="mt-3 font-sans text-[0.95rem] leading-relaxed text-[rgb(var(--muted))]">{t(m.body)}</p>
      </div>

      {pictures.length ? (
        <div
          className={cn(
            'mt-6 grid gap-3 lg:mt-0',
            pictures.length > 1 ? 'grid-cols-2' : 'max-w-md grid-cols-1',
            right ? 'lg:col-start-1 lg:row-start-1 lg:ml-auto' : 'lg:col-start-2',
          )}
        >
          {pictures.map((p) => (
            <figure key={p.src}>
              <Picture
                p={p}
                onOpen={onOpen}
                sizes={pictures.length > 1 ? '(max-width: 1024px) 45vw, 260px' : '(max-width: 1024px) 90vw, 448px'}
                // a pair stands upright side by side; a single picture (a house, a
                // building) is shown wide, as it was photographed
                frame={pictures.length > 1 ? 'aspect-[4/5] w-full' : 'aspect-[3/2] w-full'}
              />
              {p.caption ? (
                <figcaption className="mt-2 font-sans text-2xs uppercase tracking-[0.16em] text-[rgb(var(--muted))]">
                  {t(p.caption)}
                </figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      ) : null}
    </motion.li>
  )
}

/** A picture that opens whole when pressed. */
function Picture({
  p,
  onOpen,
  sizes,
  frame,
  plain = false,
}: {
  p: ArchivePicture
  onOpen: Open
  sizes: string
  frame: string
  /** No border of its own: it sits inside a panel that has one. */
  plain?: boolean
}) {
  const { t } = useLang()
  const label = p.caption ? t(p.caption) : t({ en: 'Archive picture', ml: 'ആർക്കൈവ് ചിത്രം' })

  return (
    <button
      type="button"
      onClick={() => onOpen(p)}
      aria-label={`${label} — ${t({ en: 'view full size', ml: 'പൂർണ്ണ വലുപ്പത്തിൽ കാണുക' })}`}
      className={cn(
        'group relative block w-full cursor-zoom-in overflow-hidden text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400',
        !plain && 'rounded-sm border border-[rgb(var(--line))] shadow-sacred',
      )}
    >
      <SmartImage
        src={p.src}
        alt={label}
        width={800}
        height={1000}
        zoom
        sizes={sizes}
        wrapperClassName={frame}
        className="h-full w-full object-cover"
      />
      <span
        className="absolute bottom-2 right-2 grid h-8 w-8 place-items-center rounded-sm bg-navy-950/70 text-gold-300 opacity-90 backdrop-blur-sm transition-opacity group-hover:opacity-100"
        aria-hidden="true"
      >
        <Icon name="search" className="h-3.5 w-3.5" />
      </span>
    </button>
  )
}
