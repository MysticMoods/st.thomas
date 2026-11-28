'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { ui, useLang } from '@/lib/i18n'
import { useTheme } from '@/lib/theme'
import type { L, SiteContent } from '@/lib/types'
import { cn } from '@/lib/utils'

import { SiteSearch } from './SiteSearch'
import { Icon } from './ui/Icon'
import { ParishEmblem } from './ui/ParishEmblem'

type NavLink = {
  /** Section id on the homepage, or a route of its own. */
  id: string
  label: L
  href?: string
  /** Hidden from the horizontal bar, still listed in the drawer. */
  drawerOnly?: boolean
}

const LINKS: NavLink[] = [

  { id: 'top', label: ui.nav.home },
  { id: 'about', label: ui.nav.about },
  { id: 'priests', label: ui.nav.priests },
  { id: 'committee', label: ui.nav.committee },
  { id: 'past-priests', label: ui.nav.pastPriests, drawerOnly: true },
  { id: 'mass-timings', label: ui.nav.mass },
  { id: 'chapels', label: ui.nav.chapels, drawerOnly: true },
  { id: 'weekly-events', label: ui.nav.events },
  { id: 'ministries', label: ui.nav.ministries },
  { id: 'media', label: ui.nav.media, drawerOnly: true },
  { id: 'notices', label: ui.nav.notices },
  { id: 'gallery', label: ui.nav.gallery },
  { id: 'obituary', label: ui.nav.obituary, href: '/obituary' },
  { id: 'hall', label: ui.nav.hall, href: '/hall' },
  { id: 'office', label: ui.nav.office, href: '/office' },
  { id: 'members', label: ui.nav.members, drawerOnly: true },
  { id: 'contact', label: ui.nav.contact },
]

/**
 * The hall is a site of its own. Its header keeps the way home and then lists
 * that page's sections instead — the parish menu is a drawer away, and nobody
 * booking a hall is looking for the catechism timetable.
 */
const HALL_LINKS: NavLink[] = [
  { id: 'top', label: ui.nav.home, href: '/' },
  { id: 'venue', label: { en: 'The venue', ml: 'വേദി' } },
  { id: 'halls', label: { en: 'The halls', ml: 'ഹാളുകൾ' } },
  { id: 'day', label: { en: 'The day', ml: 'ദിവസം' } },
  { id: 'facilities', label: { en: 'What is included', ml: 'ഉൾപ്പെടുന്നത്' } },
  { id: 'book', label: { en: 'Availability', ml: 'ലഭ്യത' } },
  { id: 'reviews', label: { en: 'Reviews', ml: 'അഭിപ്രായങ്ങൾ' } },
  { id: 'faq', label: { en: 'Good to know', ml: 'അറിഞ്ഞിരിക്കാൻ' } },
]

export function Navigation({
  site,
  overHero = true,
  variant = 'site',
}: {
  site: SiteContent
  /**
   * False on a page that opens with ordinary light content instead of the
   * hero photograph. The transparent bar draws its labels in white, which is
   * unreadable over a pale page, so those pages start solid.
   */
  overHero?: boolean
  /** 'hall' swaps the parish sections for the hall page's own. */
  variant?: 'site' | 'hall'
}) {
  const links = variant === 'hall' ? HALL_LINKS : LINKS
  /** The bar itself, which has to stay inside one line at 1440px. */
  const barLinks = links.filter((link) => !link.drawerOnly)
  const { t, lang, setLang } = useLang()
  const { theme, toggle } = useTheme()
  const [solid, setSolid] = useState(!overHero)
  const [open, setOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const pathname = usePathname()
  // On a page of its own — /obituary — the highlight belongs to that link, not
  // to Home; there are no homepage sections here for the observer to watch.
  const routeLink = links.find((link) => link.href && link.href === pathname)
  const [active, setActive] = useState(routeLink ? routeLink.id : 'top')

  // Malayalam labels run roughly half as wide again as their English
  // equivalents, so the horizontal nav needs tighter spacing and more room
  // before it fits. Below its threshold the header falls back to the drawer.
  const wide = lang === 'ml'

  useEffect(() => {
    if (!overHero) {
      setSolid(true)
      return
    }
    const onScroll = () => setSolid(window.scrollY > 80)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [overHero])

  /**
   * Which link the gold rule sits under.
   *
   * This was an IntersectionObserver sorting the entries it was handed by how
   * much of each section was showing, and it was wrong three ways.
   *
   * The observer only reports sections whose visibility *changed*, so a scroll
   * that moved one section out of the band and nothing into it arrived as a
   * callback with nothing intersecting — and the rule stayed under whichever
   * link it was already under, a section or two behind the reading.
   *
   * `intersectionRatio` is a fraction of the section, not of the screen, so a
   * short section showing entirely scored 1 while the long one actually filling
   * the window scored 0.02. The rule jumped to the wrong link and stayed there.
   *
   * And four sections — the past priests, the chapels, the media wall, the
   * family units — are in the drawer but not on the bar. Reading one of those
   * set the highlight to a link the bar does not have, so the rule vanished
   * until the next section arrived.
   *
   * So: measure where the sections are, ask which one the reading line is in,
   * and if it is one of the four, keep the rule under the bar link that stretch
   * of the page belongs to. Nothing is left to what changed since last time.
   */
  useEffect(() => {
    if (routeLink) return

    const sections = links.filter((link) => !link.href)

    let frame = 0
    const measure = () => {
      frame = 0

      const header = document.querySelector('.site-header')
      // The line the reader is actually reading at: just below the bar.
      const line =
        window.scrollY + (header instanceof HTMLElement ? header.offsetHeight : 78) + 24

      const placed = sections
        .map((link) => {
          const el = document.getElementById(link.id)
          return el ? { link, top: el.getBoundingClientRect().top + window.scrollY } : null
        })
        .filter((entry): entry is { link: NavLink; top: number } => entry !== null)
        .sort((a, b) => a.top - b.top)

      if (placed.length === 0) return

      // The last section that has started by the time the reader gets here.
      // At the very top nothing has, and Home is the answer.
      let index = -1
      for (let i = 0; i < placed.length; i += 1) {
        if (placed[i].top <= line) index = i
      }

      // The final section is often shorter than the window, so its top never
      // reaches the line and it could never be current. At the foot of the page
      // it is what is being read, whatever the arithmetic says.
      const atFoot =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      if (atFoot) index = placed.length - 1

      if (index < 0) {
        setActive(placed[0].link.id)
        return
      }

      // A drawer-only section keeps the rule under the bar link whose stretch of
      // the page it falls in, rather than taking it off the bar altogether.
      let owner = placed[index].link
      for (let i = index; i >= 0; i -= 1) {
        if (!placed[i].link.drawerOnly) {
          owner = placed[i].link
          break
        }
      }

      setActive(owner.id)
    }

    // One measurement a frame at most, and one now so the rule is right before
    // the reader has scrolled at all.
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(measure)
    }
    measure()

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    // Photographs finishing loading move every section below them.
    const sizes = new ResizeObserver(onScroll)
    sizes.observe(document.body)

    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      sizes.disconnect()
    }
  }, [routeLink, links])

  // The two keys people already press without being told.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing =
        event.target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearching(true)
      }
      if (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey) {
        event.preventDefault()
        setSearching(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const onNavigate = (link: NavLink) => {
    setOpen(false)

    // A link with its own route leaves the page.
    if (link.href) {
      window.location.href = link.href
      return
    }

    // Section links work from /obituary too — they go home first.
    const el = document.getElementById(link.id)
    if (!el) {
      window.location.href = link.id === 'top' ? '/' : `/#${link.id}`
      return
    }

    // Land the section below the header rather than behind it — the bar is
    // one row on a phone and two on a laptop, so measure it rather than guess.
    const header = document.querySelector('.site-header')
    const clearance = (header instanceof HTMLElement ? header.offsetHeight : 78) + 12
    const top = link.id === 'top' ? 0 : el.getBoundingClientRect().top + window.scrollY - clearance
    window.scrollTo({ top, behavior: 'smooth' })
  }

  return (
    <>
      <a
        href="#about"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-sm focus:bg-gold-400 focus:px-4 focus:py-2 focus:font-sans focus:text-sm focus:text-navy-950"
      >
        Skip to content
      </a>

      <header
        className={cn(
          'site-header no-print fixed inset-x-0 top-0 z-50 transition-all duration-700 ease-sacred',
          solid
            ? 'border-b border-[rgb(var(--line))] bg-[rgb(var(--page))]/90 py-2.5 shadow-[0_1px_30px_-12px_rgba(11,21,38,0.35)] backdrop-blur-xl'
            : 'border-b border-transparent py-5',
        )}
      >
        <div className="container">
          <nav className="flex items-center justify-between gap-6" aria-label="Primary">
          <button
            type="button"
            onClick={() => onNavigate(links[0])}
            className="group flex shrink-0 items-center gap-3 text-left"
          >
            <ParishEmblem
              variant="gold"
              className={cn(
                'transition-all duration-700 ease-sacred',
                solid ? 'h-9 w-9' : 'h-11 w-11',
              )}
            />
            <span className="hidden shrink-0 whitespace-nowrap sm:block">
              <span
                className={cn(
                  'block font-display text-[0.95rem] leading-tight tracking-wide transition-colors duration-500 lg:text-base',
                  solid ? 'text-[rgb(var(--ink))]' : 'text-white text-shadow-sacred',
                )}
              >
                {t(site.parish.name)}
              </span>
              <span
                className={cn(
                  'block font-sans text-[0.6rem] uppercase tracking-[0.3em] transition-colors duration-500',
                  solid ? 'text-gold-600 dark:text-gold-400' : 'text-gold-200/90',
                )}
              >
                {t(site.parish.place)}
              </span>
            </span>
          </button>


          {/* never allow the controls to be pushed past the viewport edge */}
          <div className="flex shrink-0 items-center gap-2">
            <div
              className={cn(
                'hidden items-center rounded-sm border p-0.5 sm:flex',
                solid ? 'border-[rgb(var(--line))]' : 'border-white/25',
              )}
            >
              {(['en', 'ml'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  aria-pressed={lang === code}
                  className={cn(
                    'rounded-[7px] px-2.5 py-1.5 font-sans text-[0.68rem] font-semibold uppercase tracking-[0.12em] transition-all duration-300',
                    lang === code
                      ? 'bg-gold-400 text-navy-950'
                      : solid
                        ? 'text-[rgb(var(--muted))] hover:text-gold-600'
                        : 'text-white/80 hover:text-white',
                    code === 'ml' && 'font-malayalam tracking-normal',
                  )}
                >
                  {code === 'en' ? 'EN' : 'മലയാളം'}
                </button>
              ))}
            </div>

            {/* giving gets its own button — it is never buried in the list */}
            <button
              type="button"
              onClick={() => onNavigate({ id: 'donate', label: ui.nav.donate })}
              className={cn(
                'hidden rounded-sm px-4 py-2.5 font-sans text-[0.68rem] font-semibold uppercase tracking-[0.14em] transition-all duration-300 sm:block',
                solid
                  ? 'bg-gold-400 text-navy-950 hover:bg-gold-300'
                  : 'border border-gold-300/70 text-gold-100 hover:bg-gold-400 hover:text-navy-950',
              )}
            >
              {t(ui.nav.donate)}
            </button>

            <button
              type="button"
              onClick={() => setSearching(true)}
              aria-label={t({ en: 'Search this site', ml: 'ഈ സൈറ്റിൽ തിരയുക' })}
              className={cn(
                'grid h-9 w-9 place-items-center rounded-sm border transition-all duration-300',
                solid
                  ? 'border-[rgb(var(--line))] text-[rgb(var(--muted))] hover:border-gold-400 hover:text-gold-500'
                  : 'border-white/25 text-white/85 hover:border-gold-300 hover:text-gold-200',
              )}
            >
              <Icon name="search" className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggle}
              aria-label={t(theme === 'dark' ? ui.common.lightMode : ui.common.darkMode)}
              className={cn(
                'grid h-9 w-9 place-items-center rounded-sm border transition-all duration-300',
                solid
                  ? 'border-[rgb(var(--line))] text-[rgb(var(--muted))] hover:border-gold-400 hover:text-gold-500'
                  : 'border-white/25 text-white/85 hover:border-gold-300 hover:text-gold-200',
              )}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={t(ui.common.menu)}
              aria-expanded={open}
              className={cn(
                'grid h-9 w-9 place-items-center rounded-sm border transition-all duration-300',
                solid
                  ? 'border-[rgb(var(--line))] text-[rgb(var(--ink))] hover:border-gold-400'
                  : 'border-white/25 text-white hover:border-gold-300',
              )}
            >
              <Icon name="menu" className="h-4 w-4" />
            </button>
          </div>
          </nav>

          <ul
            className={cn(
              'hidden flex-wrap items-center justify-center gap-x-0.5 gap-y-1 pt-2',
              // Malayalam labels are wider, so they need more room before the
              // full row fits; below that everything lives in the menu.
              // A short list fits far sooner than the full parish menu does.
              barLinks.length <= 8 ? (wide ? 'lg:flex' : 'md:flex') : wide ? 'xl:flex' : 'lg:flex',
              solid ? 'border-t border-[rgb(var(--line))]' : 'border-t border-white/15',
            )}
          >
            {barLinks.map((link) => (
              <li key={link.id}>
                <button
                  type="button"
                  onClick={() => onNavigate(link)}
                  aria-current={active === link.id ? 'true' : undefined}
                  className={cn(
                    'relative whitespace-nowrap rounded-sm py-2 font-sans font-medium uppercase transition-colors duration-300',
                    wide
                      ? 'px-1.5 text-[0.6rem] tracking-[0.04em] 2xl:px-2.5 2xl:text-[0.66rem] 2xl:tracking-[0.08em]'
                      : 'px-2 text-[0.64rem] tracking-[0.08em] xl:px-3 xl:text-[0.72rem] xl:tracking-[0.16em]',
                    solid
                      ? 'text-[rgb(var(--muted))] hover:text-gold-600 dark:hover:text-gold-300'
                      : 'text-white/85 hover:text-gold-200',
                    active === link.id && (solid ? 'text-gold-600 dark:text-gold-300' : 'text-gold-200'),
                  )}
                >
                  {t(link.label)}
                  {active === link.id ? (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute inset-x-3 -bottom-0.5 h-px bg-gold-400"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </header>

      <SiteSearch open={searching} onClose={() => setSearching(false)} />

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="fixed inset-0 z-[70]"
          >
            <div
              className="absolute inset-0 bg-navy-950/85 backdrop-blur-md"
              onClick={() => setOpen(false)}
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="absolute right-0 top-0 flex h-full w-full max-w-sm flex-col border-l border-gold-500/25 bg-[rgb(var(--page))] px-7 pb-10 pt-6"
              role="dialog"
              aria-modal="true"
            >
              <div className="flex items-center justify-between">
                <ParishEmblem variant="gold" className="h-10 w-10" />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t(ui.common.close)}
                  className="grid h-10 w-10 place-items-center rounded-sm border border-[rgb(var(--line))] text-[rgb(var(--ink))] hover:border-gold-400"
                >
                  <Icon name="close" className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-10 flex-1 overflow-y-auto">
                <ul className="flex flex-col gap-1">
                  {links.map((link, i) => (
                    <motion.li
                      key={link.id}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + i * 0.045, duration: 0.5 }}
                    >
                      <button
                        type="button"
                        onClick={() => onNavigate(link)}
                        className="w-full border-b border-[rgb(var(--line))] py-4 text-left font-display text-xl text-[rgb(var(--ink))] transition-colors hover:text-gold-500"
                      >
                        {t(link.label)}
                      </button>
                    </motion.li>
                  ))}
                </ul>

                {/* The hall bar carries only the hall. The rest of the parish
                    is still one tap away, here, rather than lost. */}
                {variant === 'hall' ? (
                  <>
                    <p className="eyebrow mt-8">{t(ui.nav.parishSite)}</p>
                    <ul className="mt-3 flex flex-col gap-1">
                      {LINKS.filter((link) => link.id !== 'hall' && link.id !== 'top').map((link) => (
                        <li key={link.id}>
                          <button
                            type="button"
                            onClick={() => onNavigate(link)}
                            className="w-full border-b border-[rgb(var(--line))] py-3 text-left font-sans text-sm text-[rgb(var(--muted))] transition-colors hover:text-gold-500"
                          >
                            {t(link.label)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => onNavigate({ id: 'donate', label: ui.nav.donate })}
                className="btn-primary mt-6 w-full"
              >
                {t(ui.nav.donate)}
                <Icon name="heart" className="h-4 w-4" />
              </button>

              <a
                // signing in always opens the dashboard, which opens on the site, ready to edit
                href="/admin"
                target="_top"
                className="mt-6 flex items-center justify-center gap-2 rounded-sm border border-[rgb(var(--line))] py-3 font-sans text-2xs uppercase tracking-[0.16em] text-[rgb(var(--muted))] transition-colors hover:border-gold-400 hover:text-gold-500"
              >
                <Icon name="lock" className="h-3.5 w-3.5" />
                {t(ui.footer.admin)}
              </a>

              <div className="mt-4 flex items-center gap-2">
                {(['en', 'ml'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={cn(
                      'flex-1 rounded-sm border px-4 py-3 font-sans text-xs font-semibold uppercase tracking-[0.14em] transition-colors',
                      lang === code
                        ? 'border-gold-400 bg-gold-400 text-navy-950'
                        : 'border-[rgb(var(--line))] text-[rgb(var(--muted))]',
                      code === 'ml' && 'font-malayalam tracking-normal',
                    )}
                  >
                    {code === 'en' ? 'English' : 'മലയാളം'}
                  </button>
                ))}
              </div>
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  )
}
