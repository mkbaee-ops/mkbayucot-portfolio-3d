import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { agents, systemStages } from '../data/system'

/**
 * Pinned, scroll-driven scene: while this tall section scrolls by, the view stays put and the story advances.
 * The agents light up one by one around Jarvis, and the captions move through the system's stages.
 * Reduced motion, phones and short screens: the same content as a plain, static layout.
 */
export function AgentSystem() {
  const reduceMotion = useReducedMotion()
  const [small, setSmall] = useState(() => window.matchMedia('(max-width: 767px), (max-height: 700px)').matches)
  useEffect(() => {
    const q = window.matchMedia('(max-width: 767px), (max-height: 700px)')
    const on = () => setSmall(q.matches)
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])
  const reduce = reduceMotion || small   // phones and short screens: the same content, not pinned
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [p, setP] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', setP)
  const ring = useTransform(scrollYProgress, [0, 1], [0, 140])
  const coreScale = useTransform(scrollYProgress, [0, 0.15, 1], [0.6, 1, 1.05])

  const lit = reduce ? agents.length : Math.min(agents.length, Math.floor((p / 0.62) * agents.length))
  const stage = reduce ? systemStages.length - 1 : Math.min(systemStages.length - 1, Math.floor(p * systemStages.length))

  return (
    <section id="system" ref={ref} aria-labelledby="system-title" className={reduce ? 'relative py-24' : 'relative h-[360vh]'}>
      <div className={reduce ? 'mx-auto max-w-6xl px-4 sm:px-6' : 'sticky top-0 flex h-[100svh] items-center overflow-hidden'}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-ink/80" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_70%_50%,rgb(34_211_238/0.10),transparent_70%)]" />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-4 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
          <div>
            <p className="eyebrow">
              <span className="text-muted">02 /</span> The system I run every day
            </p>
            <h2 id="system-title" className="mt-3 text-2xl font-semibold text-fg sm:text-4xl md:text-5xl">
              {agents.length} AI agents. <span className="text-gradient">One command center.</span>
            </h2>
            <ol className="relative mt-4 min-h-[11.5rem] sm:min-h-[11rem] lg:mt-8">
              {systemStages.map((s, i) => (
                <li
                  key={s.title}
                  aria-current={i === stage ? 'step' : undefined}
                  className={
                    reduce
                      ? 'mb-6'
                      : `absolute inset-x-0 top-0 transition-all duration-700 ${i === stage ? 'translate-y-0 opacity-100 blur-0' : i < stage ? '-translate-y-6 opacity-0 blur-sm' : 'translate-y-6 opacity-0 blur-sm'}`
                  }
                >
                  <p className="font-display text-xs uppercase tracking-[0.25em] text-cyan">
                    {String(i + 1).padStart(2, '0')} · {s.kicker}
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold text-fg">{s.title}</h3>
                  <p className="mt-2 max-w-lg leading-relaxed text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
            {!reduce && (
              <div aria-hidden="true" className="mt-4 flex gap-1.5">
                {systemStages.map((s, i) => (
                  <span key={s.title} className={`h-1 rounded-full transition-all duration-500 ${i <= stage ? 'w-8 bg-cyan' : 'w-3 bg-white/15'}`} />
                ))}
              </div>
            )}
          </div>

          {/* The constellation: agents in a ring around Jarvis */}
          <div className="relative mx-auto aspect-square w-[min(88vw,44svh)] lg:w-full lg:max-w-[34rem]">
            <motion.div aria-hidden="true" style={reduce ? undefined : { rotate: ring }} className="absolute inset-[6%] rounded-full border border-dashed border-cyan/25" />
            <div aria-hidden="true" className="absolute inset-[18%] rounded-full border border-white/10" />
            <svg aria-hidden="true" viewBox="-50 -50 100 100" className="absolute inset-0 size-full">
              {agents.map((a, i) => {
                const t = (i / agents.length) * Math.PI * 2 - Math.PI / 2
                return (
                  <line
                    key={a.name}
                    x1={0}
                    y1={0}
                    x2={Math.cos(t) * 40}
                    y2={Math.sin(t) * 40}
                    stroke="rgb(34 211 238)"
                    strokeWidth={0.25}
                    strokeDasharray="1.5 1.5"
                    className="flow-line transition-opacity duration-700"
                    opacity={i < lit ? 0.6 : 0.06}
                  />
                )
              })}
            </svg>
            <motion.div
              style={reduce ? undefined : { scale: coreScale }}
              className="absolute left-1/2 top-1/2 grid size-[26%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-cyan/50 bg-ink/80 text-center shadow-[0_0_60px_rgb(34_211_238/0.35),inset_0_0_30px_rgb(34_211_238/0.2)]"
            >
              <span>
                <span className="block font-display text-sm font-bold tracking-[0.3em] text-fg sm:text-base">JARVIS</span>
                <span className="mt-1 block text-[9px] uppercase tracking-[0.2em] text-cyan sm:text-[10px]">voice · Telegram · web</span>
              </span>
            </motion.div>
            <ul aria-label="The agents">
              {agents.map((a, i) => {
                const t = (i / agents.length) * Math.PI * 2 - Math.PI / 2
                const on = i < lit
                return (
                  <li
                    key={a.name}
                    style={{ left: `${50 + Math.cos(t) * 40}%`, top: `${50 + Math.sin(t) * 40}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 text-center transition-all duration-700 ${on ? 'opacity-100 scale-100' : 'opacity-30 scale-90'}`}
                  >
                    <span className={`mx-auto block size-2.5 rounded-full transition-all duration-700 sm:size-3 ${on ? 'bg-cyan shadow-[0_0_14px_3px_rgb(34_211_238/0.8)]' : 'bg-white/30'}`} />
                    <span className="mt-1 block whitespace-nowrap font-display text-[11px] font-semibold text-fg sm:text-xs">{a.name}</span>
                    <span className="block whitespace-nowrap text-[9px] text-muted sm:text-[10px]">{a.role}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
