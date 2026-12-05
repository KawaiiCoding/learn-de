import { useEffect, useState } from 'react'
import { IconArrowRight, IconCheck, IconLock, IconLockOpen, IconRosetteDiscountCheck, IconRoute, IconX } from '@tabler/icons-react'
import { chapters } from '../content/index.ts'
import { chapterProgress, chapterTodo, currentChapter, markOf, nextStep, openUpTo, placeOf, todaySteps, UNLOCK_AT, type StepInfo } from '../lib/journey.ts'
import { update, useStore } from '../lib/store.ts'
import { Bar, go, Top } from '../ui.tsx'

/** Small lock label for list items that belong to a chapter that is not open yet. */
export function LockTag({ n, plain }: { n: number; plain?: boolean }) {
  return (
    <span className="pill lock" title={`Öffnet sich mit Kapitel ${n}`}>
      <IconLock size={14} /> {plain ? 'Gesperrt' : `Kapitel ${n}`}
    </span>
  )
}

// Closing a hint hides it for that place until the app is reloaded: it is a reminder, not a rule.
const hintHidden = new Set<string>()

/**
 * The gentle nudge back to the path. On a browse tab (`here` = the tab's route) it says what to do first and
 * where to find it. On a detail page (`self` = the route of the thing opened) it only appears when that thing
 * is not the next step. The learner can ignore it, close it, or jump straight there.
 */
export function PathHint({ here, self }: { here?: string; self?: string }) {
  const s = useStore()
  const [, force] = useState(0)
  const next = nextStep(s)
  const key = self ?? here ?? ''
  if (!next || hintHidden.has(key)) return null
  // Already on the path: nothing to say.
  if (self && todaySteps(s).some(x => !x.done && x.to === self)) return null
  const place = placeOf(next.to)
  const inThisTab = !self && place.tab === here
  return (
    <div className="card path-hint">
      <div className="row between">
        <span className="label">
          <IconRoute size={16} /> {self ? 'Nicht dein nächster Schritt' : 'Dein Weg'}
        </span>
        <button
          className="icon-btn small-btn"
          aria-label="Hinweis ausblenden"
          onClick={() => {
            hintHidden.add(key)
            force(n => n + 1)
          }}
        >
          <IconX size={18} />
        </button>
      </div>
      <span>
        Am besten zuerst: <b>{next.title}</b>
      </span>
      <span className="muted small">
        {self ? 'You can stay here, but the path works best in order.' : inThisTab ? 'It is on this page, marked “Jetzt dran”. You can also do anything else here.' : `You find it under ${place.label}. You can also browse here freely.`}
      </span>
      <button className="btn primary wide" onClick={() => go(next.to)}>
        Direkt dorthin <IconArrowRight size={18} />
      </button>
    </div>
  )
}

/** Marks the list item the path suggests next ("Jetzt dran") or later today ("Heute"). */
export function PathMark({ to }: { to: string }) {
  const mark = markOf(useStore(), to)
  if (!mark) return null
  return <span className={mark === 'now' ? 'pill now' : 'pill'}>{mark === 'now' ? 'Jetzt dran' : 'Heute'}</span>
}

/**
 * Shown on every finish screen: where you stand in the chapter, what just opened, and one button for the next step.
 * `from` is the kind of step just finished, so the next suggestion is something different.
 */
export function NextUp({ from }: { from?: StepInfo['kind'] }) {
  const s = useStore()
  // Chapters completed or opened by what was just done; shown once.
  const [fresh] = useState(() => chapters.filter(c => chapterProgress(s, c) >= 1 && !s.earned[c.n]))
  const [opened] = useState(() => {
    const open = openUpTo(s)
    return open > 1 && !s.earned[`open${open}`] ? chapters[open - 1] : undefined
  })
  useEffect(() => {
    if (fresh.length || opened)
      update(st => {
        fresh.forEach(c => (st.earned[c.n] = 1))
        if (opened) st.earned[`open${opened.n}`] = 1
      })
  }, [])

  const c = currentChapter(s)
  const pr = chapterProgress(s, c)
  const next = nextStep(s, from)
  const more = next ? undefined : chapterTodo(s)
  const following = chapters[c.n]

  return (
    <div className="nextup">
      {fresh.map(ch => (
        <div key={ch.n} className="card earned">
          <span className="label">
            <IconRosetteDiscountCheck size={16} /> Kapitel {ch.n} geschafft
          </span>
          <b>{ch.can}</b>
          <span className="muted small">{ch.canEn}</span>
        </div>
      ))}
      {opened && (
        <div className="card opened">
          <span className="label">
            <IconLockOpen size={16} /> Neu geöffnet
          </span>
          <b>
            Kapitel {opened.n}: {opened.title}
          </b>
        </div>
      )}
      <div className="card">
        <div className="row between">
          <span className="small">
            <b>Kapitel {c.n}</b> · {c.title}
          </span>
          <span className="small muted">{Math.round(pr * 100)}%</span>
        </div>
        <Bar v={pr} tone="ok" />
        {following && pr < UNLOCK_AT && (
          <span className="muted small">
            Bei {Math.round(UNLOCK_AT * 100)}% öffnet sich Kapitel {following.n}: {following.title}
          </span>
        )}
      </div>
      {next ? (
        <button className="btn primary wide big" onClick={() => go(next.to)}>
          Weiter: {next.title} <IconArrowRight size={20} />
        </button>
      ) : (
        <>
          <p className="ok-text row">
            <IconCheck size={20} /> Die vier Schritte für heute sind geschafft.
          </p>
          {more && (
            <button className="btn ghost wide" onClick={() => go(more.to)}>
              Freiwillig weiter: {more.title}
            </button>
          )}
        </>
      )}
      <button className={next ? 'btn ghost wide' : 'btn primary wide'} onClick={() => go('/')}>
        Zur Übersicht
      </button>
    </div>
  )
}

/** The whole path: eight chapters, what each one teaches you to do, and where you are. */
export function Journey() {
  const s = useStore()
  const open = openUpTo(s)
  return (
    <div className="page">
      <Top title="Mein Weg" back="/" />
      <p className="muted small">Each chapter ends with something you can really do. The next one opens when you are {Math.round(UNLOCK_AT * 100)}% through the current one.</p>
      {chapters.map(c => {
        const pr = chapterProgress(s, c)
        const locked = c.n > open
        return (
          <div key={c.n} className={'card chapter' + (locked ? ' locked' : '')}>
            <div className="row between">
              <span className="label">Kapitel {c.n}</span>
              {locked ? <IconLock size={16} className="muted" /> : pr >= 1 ? <IconRosetteDiscountCheck size={20} className="ok-text" /> : <span className="small muted">{Math.round(pr * 100)}%</span>}
            </div>
            <b>{c.title}</b>
            <span className="small">{c.can}</span>
            <span className="muted small">{c.canEn}</span>
            {!locked && <Bar v={pr} tone="ok" />}
          </div>
        )
      })}
    </div>
  )
}

interface TourStep {
  /** CSS selector of the element to point at. */
  at: string
  h: string
  t: string
}

const TOUR: TourStep[] = [
  { at: '.card.next', h: 'Dein nächster Schritt', t: 'This card always shows what to do now. One tap on “Starten” is all you need.' },
  { at: '.steps', h: 'Dein Tag', t: 'Four steps a day. They tick off as you go; you can stop after any of them.' },
  { at: '.chapter-strip', h: 'Dein Kapitel', t: 'Eight chapters, each ending in something you can really do. The next one opens at 80%.' },
  { at: '.tabs button:nth-child(2)', h: 'Lernen', t: 'All words and grammar by chapter. The item marked “Jetzt dran” is your next step.' },
  { at: '.tabs button:nth-child(3)', h: 'Lesen', t: 'Your naturalization documents and reading practice, passage by passage.' },
  { at: '.tabs button:nth-child(4)', h: 'Sprechen', t: 'Dialogues where you speak your role, and the interview trainer.' },
  { at: '.tabs button:nth-child(5)', h: 'Hören', t: 'Podcasts and radio matched to your level.' },
  { at: '.home-head .icon-btn', h: 'Profil', t: 'Plan, voice, your name, study times and offline download. If you wander off the path, a small card points you back.' },
]

/** A short guided tour of the home screen: a highlight moves from element to element with one line each. */
export function Tour() {
  const [n, setN] = useState(0)
  const [box, setBox] = useState<DOMRect | null>(null)
  const step = TOUR[n]

  useEffect(() => {
    const place = () => {
      const el = document.querySelector(step.at)
      if (!el) return setBox(null)
      el.scrollIntoView({ block: 'center' })
      setBox(el.getBoundingClientRect())
    }
    place()
    // Measure again once fonts and layout have settled, so the highlight fits exactly.
    const again = setTimeout(place, 350)
    window.addEventListener('resize', place)
    return () => {
      clearTimeout(again)
      window.removeEventListener('resize', place)
    }
  }, [step.at])

  const end = () => update(st => void (st.set.toured = true))
  const below = box ? box.top < window.innerHeight / 2 : true

  return (
    <div className="tour">
      {box && <div className="tour-ring" style={{ top: box.top - 6, left: box.left - 6, width: box.width + 12, height: box.height + 12 }} />}
      <div className="tour-card" style={below ? { top: Math.min((box?.bottom ?? 80) + 16, window.innerHeight - 230) } : { bottom: window.innerHeight - (box?.top ?? 0) + 16 }}>
        <span className="label">
          {n + 1} von {TOUR.length}
        </span>
        <b>{step.h}</b>
        <span className="muted small">{step.t}</span>
        <div className="row between">
          <button className="link" onClick={end}>
            Überspringen
          </button>
          <button className="btn primary" onClick={() => (n + 1 < TOUR.length ? setN(n + 1) : end())}>
            {n + 1 < TOUR.length ? 'Weiter' : 'Fertig'}
          </button>
        </div>
      </div>
    </div>
  )
}
