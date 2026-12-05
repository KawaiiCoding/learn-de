import { useState } from 'react'
import { IconArrowRight, IconCheck, IconChevronRight, IconFlame, IconHeadphones, IconPlayerPlay, IconRepeat, IconRoute, IconUser } from '@tabler/icons-react'
import { chapterProgress, chapterTodo, currentChapter, todaySteps } from '../lib/journey.ts'
import { plan } from '../lib/session.ts'
import { streak, today, update, useStore } from '../lib/store.ts'
import { speak } from '../lib/audio.ts'
import { Bar, go } from '../ui.tsx'
import { Tour } from './Next.tsx'

/** First start: what the app does, then the three settings that make it personal. */
function Onboarding() {
  const s = useStore()
  const [n, setN] = useState(0)
  const [person, setPerson] = useState(s.set.person)
  const pages = [
    { h: 'Willkommen bei Angekommen', t: 'Your path to speaking German with confidence, understanding your naturalization documents and handling everyday life. You always get one clear next step.' },
    { h: 'So läuft ein Tag', t: 'Four short steps: review what is due, learn new words, one grammar or reading block, then speak aloud. About 30 to 45 minutes in total. You can stop after any step.' },
    { h: 'Wie heißen Sie?', t: 'Your name is used in sample letters, dialogues and answers, so you practise the sentences you will really say. It stays on this device. You can skip this.' },
    { h: 'Welche Stimme möchten Sie hören?', t: 'Pick the voice closest to your own: it is easier to imitate. Tap to hear an example.' },
    { h: 'Wie viel Zeit geben Sie sich?', t: 'The app spreads the material over this time and sets your daily target. You can change everything later in your profile.' },
  ]
  const last = n === pages.length - 1
  const finish = () => {
    const named = person.last.trim() !== ''
    update(st => {
      st.set.onboarded = true
      st.set.planStart = today()
      st.set.person = { ...person, first: person.first.trim(), last: person.last.trim() }
    })
    // The name is put into the content once at start, so reload to apply it everywhere.
    if (named) location.reload()
  }
  return (
    <div className="page onboard">
      <IconRoute size={56} className="big-icon" />
      <h2>{pages[n].h}</h2>
      <p className="muted">{pages[n].t}</p>
      {n === 2 && (
        <>
          <div className="row wrap">
            {(['Herr', 'Frau'] as const).map(t => (
              <button key={t} className={person.title === t ? 'chip on' : 'chip'} onClick={() => setPerson({ ...person, title: t })}>
                {t}
              </button>
            ))}
          </div>
          <input className="field" placeholder="Vorname" value={person.first} onChange={e => setPerson({ ...person, first: e.target.value })} />
          <input className="field" placeholder="Nachname" value={person.last} onChange={e => setPerson({ ...person, last: e.target.value })} />
        </>
      )}
      {n === 3 && (
        <div className="row wrap">
          {(
            [
              ['m', 'Männlich'],
              ['f', 'Weiblich'],
              ['mix', 'Gemischt'],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              className={s.set.voice === v ? 'chip on' : 'chip'}
              onClick={() => {
                update(st => void (st.set.voice = v))
                void speak('Ich möchte gern einen Termin vereinbaren.')
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {last && (
        <div className="row wrap">
          {(
            [
              [14, '2 Wochen'],
              [30, '1 Monat'],
              [60, '2 Monate'],
              [90, '3 Monate'],
            ] as const
          ).map(([days, label]) => (
            <button key={days} className={s.set.planDays === days ? 'chip on' : 'chip'} onClick={() => update(st => void (st.set.planDays = days))}>
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="steps-dots">
        {pages.map((_, k) => (
          <i key={k} className={k === n ? 'on' : ''} />
        ))}
      </div>
      <button className="btn primary wide big" onClick={() => (last ? finish() : setN(n + 1))}>
        {last ? 'Los geht’s' : n === 2 && !person.last.trim() ? 'Überspringen' : 'Weiter'} <IconArrowRight size={20} />
      </button>
      {n > 0 && (
        <button className="link" onClick={() => setN(n - 1)}>
          Zurück
        </button>
      )}
    </div>
  )
}

export function Home() {
  const s = useStore()
  if (!s.set.onboarded) return <Onboarding />

  const p = plan(s)
  const list = todaySteps(s)
  const ch = currentChapter(s)
  const chPr = chapterProgress(s, ch)
  const extra = chapterTodo(s)
  const current = list.findIndex(x => !x.done)
  const next = list[current]
  const doneCount = list.filter(x => x.done).length

  return (
    <div className="page">
      {!s.set.toured && <Tour />}
      <header className="home-head">
        <div>
          <p className="muted small">{p.over ? 'Plan abgeschlossen: weiter festigen' : `Tag ${p.day} von ${s.set.planDays}`}</p>
          <h1>Angekommen</h1>
        </div>
        <div className="row">
          <span className="pill flame" title="Lerntage in Folge">
            <IconFlame size={18} /> {streak(s)}
          </span>
          <button className="icon-btn" aria-label="Profil und Plan" onClick={() => go('/me')}>
            <IconUser size={24} />
          </button>
        </div>
      </header>

      {next ? (
        <section className="card next">
          <span className="label">
            Jetzt · Schritt {current + 1} von {list.length}
          </span>
          <h2>{next.title}</h2>
          <p className="muted">{next.why}</p>
          <button className="btn wide big" onClick={() => go(next.to)}>
            <IconPlayerPlay size={22} /> Starten
          </button>
        </section>
      ) : (
        <section className="card done-card">
          <h2>
            <IconCheck size={24} className="ok-text" /> Für heute geschafft!
          </h2>
          <p className="muted">All four steps are done. Stopping here is fine: sleep consolidates what you practised.</p>
          {extra && (
            <button className="btn primary wide" onClick={() => go(extra.to)}>
              Freiwillig weiter: {extra.title}
            </button>
          )}
          <div className="row wrap">
            <button className="btn ghost" onClick={() => go('/listen')}>
              <IconHeadphones size={20} /> Hören
            </button>
            <button className="btn ghost" onClick={() => go('/lesson/review')}>
              <IconRepeat size={20} /> Wiederholen
            </button>
          </div>
        </section>
      )}

      <section className="steps">
        <div className="row between">
          <h3>Heute</h3>
          <span className="muted small">
            {doneCount} von {list.length} erledigt
          </span>
        </div>
        <Bar v={doneCount / list.length} tone="ok" />
        <div className="list">
          {list.map((x, n) => (
            <button key={n} className={'item' + (x.done ? ' done' : '') + (n === current ? ' now' : '')} onClick={() => go(x.to)}>
              <span className="num">{x.done ? <IconCheck size={16} /> : n + 1}</span>
              <span className="grow">{x.title}</span>
              <IconChevronRight size={18} className="muted" />
            </button>
          ))}
        </div>
      </section>

      {p.behind && (
        <button className="item" onClick={() => go('/me')}>
          <span className="grow small">
            <b>Your plan is tight.</b> There are more new cards left than fit comfortably before the end. Extending the plan works better than cramming.
          </span>
          <IconChevronRight size={18} className="muted" />
        </button>
      )}

      <button className="card chapter-strip" onClick={() => go('/weg')}>
        <div className="row between">
          <span className="label">
            Kapitel {ch.n} von 8 · noch {p.left} {p.left === 1 ? 'Tag' : 'Tage'}
          </span>
          <IconChevronRight size={18} className="muted" />
        </div>
        <b>{ch.title}</b>
        <span className="muted small">Ziel: {ch.can}</span>
        <Bar v={chPr} tone="ok" />
      </button>
    </div>
  )
}
