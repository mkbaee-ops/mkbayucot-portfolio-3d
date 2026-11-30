import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useRef, type ReactNode } from 'react'

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      // Slide only: content is never hidden, so nothing looks broken if the animation fires late
      initial={{ y: 36, scale: 0.985, filter: 'blur(6px)' }}
      whileInView={{ y: 0, scale: 1, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function Section({ id, index, eyebrow, title, intro, children, className = '' }: {
  id: string
  index: string
  eyebrow: string
  title: ReactNode
  intro?: ReactNode
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const numY = useTransform(scrollYProgress, [0, 1], [120, -160])
  return (
    <section ref={ref} id={id} aria-labelledby={`${id}-title`} className={`relative mx-auto w-full max-w-6xl px-4 py-24 sm:px-6 md:py-32 ${className}`}>
      <motion.span
        aria-hidden="true"
        style={reduce ? undefined : { y: numY }}
        className="outline-number pointer-events-none absolute -top-6 right-2 select-none font-display text-[9rem] font-bold leading-none sm:text-[13rem] md:right-6"
      >
        {index}
      </motion.span>
      <Reveal className="relative mb-10 max-w-2xl md:mb-14">
        <motion.span
          aria-hidden="true"
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          className="mb-4 block h-px w-24 origin-left bg-gradient-to-r from-cyan to-transparent"
        />
        <p className="eyebrow">
          <span className="text-muted">{index} /</span> {eyebrow}
        </p>
        {/* Title card: the heading wipes open left to right, like a film title. Shown at once under reduced motion. */}
        <motion.h2
          id={`${id}-title`}
          initial={reduce ? false : { clipPath: 'inset(-10% 100% -10% 0)' }}
          whileInView={{ clipPath: 'inset(-10% 0% -10% 0)' }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 1.1, delay: 0.15, ease: [0.76, 0, 0.24, 1] }}
          className="mt-3 text-3xl font-semibold text-fg sm:text-4xl md:text-5xl"
        >
          {title}
        </motion.h2>
        {intro && <p className="mt-4 text-base leading-relaxed text-muted md:text-lg">{intro}</p>}
      </Reveal>
      {children}
    </section>
  )
}

/** Decorative logo next to its visible name: a background image, so it's invisible to screen readers and alt-text audits. */
export function LogoIcon({ src, className = 'size-4' }: { src: string; className?: string }) {
  return <span aria-hidden="true" className={`inline-block shrink-0 bg-contain bg-center bg-no-repeat ${className}`} style={{ backgroundImage: `url(${src})` }} />
}

export function PlaceholderBadge({ children = 'Placeholder' }: { children?: ReactNode }) {
  return <span className="placeholder-badge">{children}</span>
}

export function ArrowUpRight({ className = 'size-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  )
}

export function GitHubIcon({ className = 'size-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" />
    </svg>
  )
}
