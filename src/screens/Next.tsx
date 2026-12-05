import { useEffect, useState } from 'react'
import { IconArrowRight, IconCheck, IconLock, IconLockOpen, IconRosetteDiscountCheck, IconRoute, IconX } from '@tabler/icons-react'
import { chapters } from '../content/index.ts'
import { chapterProgress, chapterTodo, currentChapter, markOf, nextStep, openUpTo, placeOf, UNLOCK_AT, type StepInfo } from '../lib/journey.ts'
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

// Hiding the path hint lasts until the app is reloaded: it is a reminder, not a rule.
let hintHidden = false

/**
 * Shown at the top of the browse tabs: what the path suggests doing first and where to find it.
 * `here` is this tab's route. The learner can ignore it, close it, or jump straight there.
 */
export function PathHint({ here }: { here: string }) {
  const s = useStore()
  const [, force] = useState(0)
  const next = nextStep(s)
  if (hintHidden || !next) return null
  const place = placeOf(next.to)
  const inThisTab = place.tab === here
  return (
    <div className="card path-hint">
      <div className="row between">
        <span className="label">
          <IconRoute size={16} /> Dein Weg
        </span>
        <button
          className="icon-btn small-btn"
          aria-label="Hinweis ausblenden"
          onClick={() => {
            hintHidden = true
            force(n => n + 1)
          }}
        >
          <IconX size={18} />
        </button>
      </div>
      <span>
        Am besten zuerst: <b>{next.title}</b>
      </span>
      <span className="muted small">{inThisTab ? 'It is on this page, marked “Jetzt dran”. You can also do anything else here.' : `You find it under ${place.label}. You can also browse here freely.`}</span>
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
