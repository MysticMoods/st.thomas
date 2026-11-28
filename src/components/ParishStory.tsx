'use client'

import { motion, useReducedMotion } from 'framer-motion'

import { useLang } from '@/lib/i18n'
import type { AboutContent } from '@/lib/types'
import { cn } from '@/lib/utils'

import { SmartImage } from './ui/SmartImage'

type Story = NonNullable<AboutContent['story']>
type Milestone = Story['milestones'][number]

/**
 * The parish's history as dated milestones: a year in gold, a short account,
 * and the archive's own photographs where there are any. A line runs down the
 * left on a phone and down the middle on a wide screen.
 */
export function ParishStory({ story }: { story: Story }) {
  const { t } = useLang()
  if (!story.milestones.length) return null

  return (
    <div className="mt-24 lg:mt-32">
      <div className="mx-auto max-w-2xl text-center">
        <span className="eyebrow">{t(story.eyebrow)}</span>
        <h3 className="mt-4 heading-lg">{t(story.title)}</h3>
        <span className="mx-auto mt-6 block gold-rule w-16" aria-hidden="true" />
        <p className="mt-6 body-text">{t(story.lede)}</p>
      </div>

      <ol className="relative mx-auto mt-14 max-w-5xl lg:mt-20">
        <span
          className="absolute bottom-0 left-[0.6rem] top-2 w-px bg-gradient-to-b from-gold-400/70 via-gold-400/40 to-transparent lg:left-1/2 lg:-translate-x-1/2"
          aria-hidden="true"
        />
        {story.milestones.map((m, i) => (
          <Entry key={`${m.year}-${i}`} m={m} right={i % 2 === 1} />
        ))}
      </ol>
    </div>
  )
}

function Entry({ m, right }: { m: Milestone; right: boolean }) {
  const { t } = useLang()
  const reduce = useReducedMotion()
  const pictures = [
    m.image ? { src: m.image, caption: m.caption } : null,
    m.image2 ? { src: m.image2, caption: m.caption2 } : null,
  ].filter(Boolean) as { src: string; caption?: Milestone['caption'] }[]

  return (
    <motion.li
      initial={reduce ? undefined : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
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
            pictures.length > 1 ? 'grid-cols-2' : 'max-w-xs grid-cols-1',
            right ? 'lg:col-start-1 lg:row-start-1 lg:ml-auto' : 'lg:col-start-2',
          )}
        >
          {pictures.map((p) => (
            <figure key={p.src}>
              <div className="overflow-hidden rounded-sm border border-[rgb(var(--line))] shadow-sacred">
                <SmartImage
                  src={p.src}
                  alt={p.caption ? t(p.caption) : ''}
                  width={800}
                  height={1000}
                  sizes="(max-width: 1024px) 45vw, 260px"
                  wrapperClassName="aspect-[4/5] w-full"
                  className="h-full w-full object-cover"
                />
              </div>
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
