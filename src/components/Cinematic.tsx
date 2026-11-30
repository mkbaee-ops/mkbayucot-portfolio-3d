import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'framer-motion'
import { useEffect, useState } from 'react'
import { CHAPTERS, useChapter } from '../lib/chapter'

const EASE = [0.76, 0, 0.24, 1] as const
const pad = (n: number) => String(n).padStart(2, '0')

/** Thin glowing bar at the very top that fills as the page is read. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 })
  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-gradient-to-r from-cyan via-electric to-violet shadow-[0_0_12px_rgb(34_211_238/0.8)]"
      style={{ scaleX }}
    />
  )
}

/** HUD rail on the right edge (large screens): which chapter you are in, and a quick jump to any other. */
export function SectionRail() {
  const { id: active, index: idx } = useChapter()
  return (
    <nav aria-label="Sections" className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 xl:block">
      <p aria-hidden="true" className="mb-3 text-right font-display text-[10px] tracking-[0.3em] text-muted">
        <span className="text-cyan">{pad(idx)}</span> / {pad(CHAPTERS.length - 1)}
      </p>
      <ul className="flex flex-col items-end gap-2.5">
        {CHAPTERS.map(([id, label]) => {
          const on = id === active
          return (
            <li key={id}>
              <a href={`#${id}`} aria-current={on ? 'true' : undefined} className="group flex items-center gap-3 py-0.5">
                <span className={`text-[11px] tracking-wide transition ${on ? 'text-fg' : 'text-transparent group-hover:text-muted group-focus-visible:text-muted'}`}>{label}</span>
                <span className={`block h-px transition-all duration-500 ${on ? 'w-8 bg-cyan shadow-[0_0_8px_rgb(34_211_238/0.9)]' : 'w-3 bg-white/25 group-hover:w-5 group-hover:bg-white/50'}`} />
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/**
 * The cut between chapters: a light sweep across the screen under the nav and a short "04 — Automations" title card.
 * Waits until scrolling settles for a beat, so a fast scroll through five sections shows only where you land.
 * Decorative only (the rail and headings already say where you are); off under reduced motion.
 */
export function ChapterCut() {
  const { index, label, changedAt } = useChapter()
  const reduce = useReducedMotion()
  const [card, setCard] = useState<{ index: number; label: string; key: number } | null>(null)

  useEffect(() => {
    if (reduce || !changedAt || index === 0) return
    const show = setTimeout(() => setCard({ index, label, key: changedAt }), 220)
    const hide = setTimeout(() => setCard(null), 1900)
    return () => {
      clearTimeout(show)
      clearTimeout(hide)
    }
  }, [changedAt, index, label, reduce])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-16 z-[45] overflow-hidden">
      <AnimatePresence>
        {card && (
          <motion.div key={card.key} className="relative h-14" exit={{ opacity: 0, transition: { duration: 0.35 } }}>
            {/* the sweep: a bright head running across, a line left behind that fades */}
            <motion.span
              className="absolute left-0 top-0 h-px w-full origin-left bg-gradient-to-r from-transparent via-cyan to-cyan/0"
              initial={{ scaleX: 0, opacity: 1 }}
              animate={{ scaleX: 1, opacity: [1, 1, 0.25] }}
              transition={{ duration: 0.9, ease: EASE }}
            />
            <motion.span
              className="absolute top-[-3px] h-[7px] w-24 rounded-full bg-cyan/70 blur-[6px]"
              initial={{ left: '-10%' }}
              animate={{ left: '110%' }}
              transition={{ duration: 0.9, ease: EASE }}
            />
            <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 pt-3 sm:px-6">
              <motion.span
                className="font-display text-[11px] font-semibold tracking-[0.3em] text-cyan"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.15, ease: EASE }}
              >
                CH {pad(card.index)}
              </motion.span>
              <motion.span
                className="block h-px bg-white/30"
                initial={{ width: 0 }}
                animate={{ width: 28 }}
                transition={{ duration: 0.5, delay: 0.25, ease: EASE }}
              />
              <motion.span
                className="font-display text-[11px] uppercase tracking-[0.3em] text-fg/85"
                initial={{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }}
                animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0)' }}
                transition={{ duration: 0.6, delay: 0.3, ease: EASE }}
              >
                {card.label}
              </motion.span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/**
 * Opening shot: cinema bars at the top and bottom of the first screen that pull away once.
 * They never cover the headline (the LCP element), so first paint is unaffected. Off under reduced motion.
 */
export function LetterboxIntro() {
  const reduce = useReducedMotion()
  const [done, setDone] = useState(false)
  if (reduce || done) return null
  const bar = 'fixed inset-x-0 z-[65] h-[11vh] bg-ink pointer-events-none'
  return (
    <div aria-hidden="true">
      <motion.div
        className={`${bar} top-0 border-b border-cyan/25`}
        initial={{ y: 0 }}
        animate={{ y: '-101%' }}
        transition={{ duration: 1.2, delay: 0.45, ease: EASE }}
        onAnimationComplete={() => setDone(true)}
      />
      <motion.div
        className={`${bar} bottom-0 border-t border-cyan/25`}
        initial={{ y: 0 }}
        animate={{ y: '101%' }}
        transition={{ duration: 1.2, delay: 0.45, ease: EASE }}
      />
    </div>
  )
}

/** Film grain + vignette over everything. Pure CSS, never catches clicks; off for reduced motion. */
export function FilmOverlay() {
  const reduce = useReducedMotion()
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[55]">
      <div className="vignette absolute inset-0" />
      {!reduce && <div className="grain absolute -inset-1/2" />}
    </div>
  )
}
