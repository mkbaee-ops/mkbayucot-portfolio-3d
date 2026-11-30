import { useEffect, useSyncExternalStore } from 'react'

/** The page's chapters, in order: the section rail, the 3D camera and the chapter cut all read this one list. */
export const CHAPTERS = [
  ['top', 'Intro'],
  ['about', 'About'],
  ['system', 'System'],
  ['automations', 'Automations'],
  ['web', 'Web'],
  ['case-studies', 'Case studies'],
  ['stack', 'Stack'],
  ['experience', 'Experience'],
  ['contact', 'Contact'],
] as const

export type ChapterState = { id: string; index: number; label: string; changedAt: number }

let state: ChapterState = { id: 'top', index: 0, label: 'Intro', changedAt: 0 }
const subs = new Set<() => void>()

/** Read without React (the 3D camera reads it every frame). */
export const chapterNow = () => state

function setChapter(id: string) {
  const index = CHAPTERS.findIndex(([c]) => c === id)
  if (index < 0 || id === state.id) return
  state = { id, index, label: CHAPTERS[index][1], changedAt: performance.now() }
  subs.forEach((f) => f())
}

const subscribe = (f: () => void) => {
  subs.add(f)
  return () => subs.delete(f)
}

export function useChapter() {
  return useSyncExternalStore(subscribe, chapterNow, chapterNow)
}

/** Mount once (App): a thin band across the middle of the screen decides which chapter is on stage. */
export function useChapterTracking() {
  useEffect(() => {
    const els = CHAPTERS.map(([id]) => document.getElementById(id)).filter((e): e is HTMLElement => !!e)
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setChapter(e.target.id)), {
      rootMargin: '-45% 0px -50% 0px',
    })
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])
}
