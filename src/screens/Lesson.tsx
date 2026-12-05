import { useEffect, useMemo, useRef, useState } from 'react'
import { IconCheck, IconX } from '@tabler/icons-react'
import { sfx, speak, stopAudio } from '../lib/audio.ts'
import { buildSession, canType, cloze, options, sentence, shuffle, type Step } from '../lib/session.ts'
import { useRecorder } from '../lib/speech.ts'
import { bump, getState, grade, gradeKnown, update, type Quality } from '../lib/store.ts'
import { compareTyped, norm } from '../lib/text.ts'
import { Bar, go, HeardCheck, Marked, Play, Recorder } from '../ui.tsx'
import { NextUp } from './Next.tsx'

interface Result {
  ok: boolean
  note?: string
}

type Answer = (q: Quality, note?: string) => void

export function Lesson({ scope }: { scope: string }) {
  const [run, setRun] = useState(0)
  return <Session key={run} scope={scope} again={() => setRun(r => r + 1)} />
}

function Session({ scope, again }: { scope: string; again: () => void }) {
  const [queue, setQueue] = useState<Step[]>(() => buildSession(scope, getState()))
  const [i, setI] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const wrong = useRef(new Set<string>())
  const stats = useRef({ ok: 0, bad: 0, fresh: 0, kept: 0 })
  const back = scope === 'review' ? '/' : `/unit/${scope}`
  const step = queue[i]

  useEffect(() => () => stopAudio(), [])

  const next = () => {
    setResult(null)
    setI(n => n + 1)
  }

  /** "Kenne ich schon": swap the introduction for a test that must be passed to skip the beginner stages. */
  const known = () => {
    if (!step) return
    setQueue(q => q.map((x, n) => (n === i ? { ...x, type: canType(x.card) ? 'type' : 'mcEnDe', pretest: true } : x)))
  }

  const answer: Answer = (q, note) => {
    if (!step || result) return
    if (step.type === 'intro') {
      next()
      return
    }
    const ok = q !== 'again'
    sfx(ok)
    // Effort is counted for the streak and the weekly chart; a first-try answer counts double.
    const xp = ok ? (step.retry ? 5 : 10) : 0
    if (ok) stats.current.ok++
    else stats.current.bad++
    update(s => {
      if (xp) bump(s, 'xp', xp)
      if (ok && step.type === 'speak') bump(s, 's')
      const isNew = !s.cards[step.card.id]
      if (step.pretest) {
        if (ok) gradeKnown(s, step.card.id)
      } else if (ok && step.last) grade(s, step.card.id, wrong.current.has(step.card.id) ? 'again' : q)
      if (ok && (step.pretest || step.last)) stats.current[isNew ? 'fresh' : 'kept']++
    })
    if (step.pretest) {
      setQueue(queue => {
        const rest = queue.slice(i + 1)
        // Passed: drop this card's remaining beginner steps. Failed: show the introduction after all.
        return ok ? [...queue.slice(0, i + 1), ...rest.filter(x => x.card.id !== step.card.id)] : [...queue.slice(0, i + 1), { ...step, type: 'intro', pretest: false }, ...rest]
      })
    } else if (!ok) {
      // A missed card comes back a few steps later until it is answered correctly.
      wrong.current.add(step.card.id)
      setQueue(queue => {
        const copy = [...queue]
        copy.splice(Math.min(i + 4, copy.length), 0, { ...step, retry: true })
        return copy
      })
    }
    setResult({ ok, note: note ?? (step.pretest && ok ? 'Gewusst: diese Karte überspringt die Anfängerstufen.' : undefined) })
    if (step.type !== 'mcDeEn' && step.type !== 'listen') void speak(step.type === 'mcEnDe' || step.type === 'type' ? step.card.de : sentence(step.card).de)
  }

  if (!queue.length)
    return (
      <div className="page center">
        <IconCheck size={48} className="ok-text" />
        <h2>Alles erledigt</h2>
        <p className="muted">No reviews are due right now. Spaced repetition works best when you come back when cards are due.</p>
        <button className="btn primary" onClick={() => go('/learn')}>
          Neue Wörter lernen
        </button>
      </div>
    )

  if (!step) return <Summary stats={stats.current} again={again} back={back} scope={scope} />

  return (
    <div className="lesson">
      <div className="lesson-top">
        <button className="icon-btn" aria-label="Beenden" onClick={() => go(back)}>
          <IconX size={22} />
        </button>
        <Bar v={i / queue.length} tone="ok" />
        <span className="muted small">
          {Math.min(i + 1, queue.length)}/{queue.length}
        </span>
      </div>
      <div className="lesson-body" key={`${i}-${step.type}`}>
        <Exercise step={step} answer={answer} known={known} locked={!!result} />
      </div>
      {result && (
        <div className={result.ok ? 'feedback ok' : 'feedback bad'}>
          <div className="fb-text">
            <strong>{result.ok ? 'Richtig!' : 'Noch nicht ganz'}</strong>
            {result.note && <span className="fb-note">{result.note}</span>}
            <span>
              {step.card.de} <em>= {step.card.en}</em>
            </span>
            {step.card.ex && (
              <span className="fb-ex">
                <Marked text={step.card.ex} />
              </span>
            )}
          </div>
          <button className="btn primary" onClick={next} autoFocus>
            Weiter
          </button>
        </div>
      )}
    </div>
  )
}

function Exercise({ step, answer, known, locked }: { step: Step; answer: Answer; known: () => void; locked: boolean }) {
  switch (step.type) {
    case 'intro':
      return <Intro step={step} answer={answer} known={known} />
    case 'mcDeEn':
    case 'listen':
    case 'mcEnDe':
    case 'cloze':
      return <Choice step={step} answer={answer} locked={locked} />
    case 'build':
      return <Build step={step} answer={answer} locked={locked} />
    case 'type':
    case 'clozeType':
      return <Type step={step} answer={answer} locked={locked} />
    case 'speak':
      return <Speak step={step} answer={answer} locked={locked} />
  }
}

function Intro({ step, answer, known }: { step: Step; answer: Answer; known: () => void }) {
  const c = step.card
  const rec = useRecorder()
  useEffect(() => {
    void speak(c.de)
  }, [c.de])
  return (
    <div className="ex">
      <p className="task">Neu: anhören und laut nachsprechen</p>
      <div className="card intro">
        <Play text={c.de} big />
        <h2>{c.de}</h2>
        {c.pl && <p className="muted">Plural: {c.pl}</p>}
        <p className="en">{c.en}</p>
        {c.ex && (
          <div className="example" onClick={() => void speak(c.ex!)}>
            <Play text={c.ex} />
            <div>
              <p>
                <Marked text={c.ex} />
              </p>
              <p className="muted">{c.exEn}</p>
            </div>
          </div>
        )}
      </div>
      <Recorder rec={rec} model={c.ex ?? c.de} />
      <div className="spacer" />
      <div className="row">
        <button className="btn ghost" onClick={known}>
          Kenne ich schon
        </button>
        <button className="btn primary grow" onClick={() => answer('good')}>
          Verstanden
        </button>
      </div>
    </div>
  )
}

function Choice({ step, answer, locked }: { step: Step; answer: Answer; locked: boolean }) {
  const c = step.card
  const kind = step.type === 'mcEnDe' ? 'de' : step.type === 'cloze' ? 'cloze' : 'en'
  const { opts, a } = useMemo(() => options(step, kind), [step, kind])
  const [sel, setSel] = useState<number | null>(null)
  const gap = cloze(c)

  useEffect(() => {
    if (step.type === 'mcDeEn' || step.type === 'listen') void speak(c.de)
  }, [step.type, c.de])

  const task =
    step.type === 'mcDeEn' ? 'Was bedeutet das?' : step.type === 'listen' ? 'Hören Sie zu. Was bedeutet das?' : step.type === 'mcEnDe' ? 'Wie sagt man das auf Deutsch?' : 'Welches Wort passt?'

  return (
    <div className="ex">
      <p className="task">{task}</p>
      <div className="card prompt">
        {step.type === 'mcDeEn' && (
          <>
            <Play text={c.de} big />
            <h2>{c.de}</h2>
          </>
        )}
        {step.type === 'listen' && (
          <>
            <Play text={c.de} big />
            {locked ? <h2>{c.de}</h2> : <p className="muted">Tap to hear it again</p>}
          </>
        )}
        {step.type === 'mcEnDe' && <h2>{c.en}</h2>}
        {step.type === 'cloze' && gap && (
          <>
            <h2 className="cloze">
              {gap.pre}
              <span className="gap">{locked ? gap.word : ' '}</span>
              {gap.post}
            </h2>
            <p className="muted">{c.exEn}</p>
          </>
        )}
      </div>
      <div className="opts">
        {opts.map((o, n) => (
          <button
            key={o}
            disabled={locked}
            className={'opt' + (locked && n === a ? ' right' : '') + (locked && n === sel && n !== a ? ' wrong' : '')}
            onClick={() => {
              setSel(n)
              answer(n === a ? 'good' : 'again')
            }}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}

const bare = (w: string) => w.replace(/[.,!?:;]+$/, '')

function Build({ step, answer, locked }: { step: Step; answer: Answer; locked: boolean }) {
  const s = sentence(step.card)
  // Tiles carry no punctuation, so the full stop does not give away the last word.
  const tiles = useMemo(() => shuffle(s.de.split(' ').map((w, n) => ({ w: bare(w), n }))), [s.de])
  const [picked, setPicked] = useState<number[]>([])
  const built = picked.map(n => tiles.find(t => t.n === n)!.w).join(' ')
  const right = norm(built) === norm(s.de)
  return (
    <div className="ex">
      <p className="task">Bauen Sie den Satz</p>
      <div className="card prompt">
        <h2>{s.en}</h2>
      </div>
      <div className="build-line">
        {picked.map(n => (
          <button key={n} className="tile" disabled={locked} onClick={() => setPicked(p => p.filter(x => x !== n))}>
            {tiles.find(t => t.n === n)!.w}
          </button>
        ))}
      </div>
      <div className="tiles">
        {tiles.map(t => (
          <button key={t.n} className={'tile' + (picked.includes(t.n) ? ' used' : '')} disabled={locked || picked.includes(t.n)} onClick={() => setPicked(p => [...p, t.n])}>
            {t.w}
          </button>
        ))}
      </div>
      <div className="spacer" />
      {!locked && (
        <button className="btn primary wide" disabled={picked.length !== tiles.length} onClick={() => answer(right ? 'good' : 'again', right ? undefined : `Die Reihenfolge hier: ${s.de}`)}>
          Prüfen
        </button>
      )}
    </div>
  )
}

/** Typed production: the whole word from its meaning ('type'), or the missing word in a sentence ('clozeType'). */
function Type({ step, answer, locked }: { step: Step; answer: Answer; locked: boolean }) {
  const c = step.card
  const gap = step.type === 'clozeType' ? cloze(c) : null
  const target = gap ? gap.word : c.de
  const [v, setV] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const check = () => {
    if (!v.trim()) return
    const r = compareTyped(v, target)
    const article = /^(der|die|das) /i.exec(target)?.[1]
    const note =
      r === 'typo'
        ? `Kleiner Tippfehler: ${target}`
        : r === 'no' && article && !new RegExp(`^${article} `, 'i').test(v.trim())
          ? `Tip: learn the noun with its article: ${target}`
          : undefined
    // A one-letter slip counts, but not when the slip is the article itself.
    const ok = r === 'ok' || (r === 'typo' && (!article || new RegExp(`^${article} `, 'i').test(v.trim())))
    answer(ok ? 'good' : 'again', note)
  }
  return (
    <div className="ex">
      <p className="task">{gap ? 'Schreiben Sie das fehlende Wort' : 'Schreiben Sie auf Deutsch'}</p>
      <div className="card prompt">
        {gap ? (
          <>
            <h2 className="cloze">
              {gap.pre}
              <span className="gap">{locked ? gap.word : ' '}</span>
              {gap.post}
            </h2>
            <p className="muted">{c.exEn}</p>
            <p className="muted small">({c.en})</p>
          </>
        ) : (
          <h2>{c.en}</h2>
        )}
      </div>
      <input
        ref={input}
        className="field"
        value={v}
        disabled={locked}
        autoFocus
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder="Deutsch …"
        onChange={e => setV(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !locked) check()
        }}
      />
      <div className="umlauts">
        {['ä', 'ö', 'ü', 'ß'].map(ch => (
          <button
            key={ch}
            className="tile"
            disabled={locked}
            onClick={() => {
              setV(x => x + ch)
              input.current?.focus()
            }}
          >
            {ch}
          </button>
        ))}
      </div>
      <div className="spacer" />
      {!locked && (
        <button className="btn primary wide" disabled={!v.trim()} onClick={check}>
          Prüfen
        </button>
      )}
    </div>
  )
}

function Speak({ step, answer, locked }: { step: Step; answer: Answer; locked: boolean }) {
  const s = sentence(step.card)
  const rec = useRecorder()
  const [shown, setShown] = useState(false)
  const reveal = () => {
    rec.stop()
    setShown(true)
    void speak(s.de)
  }
  return (
    <div className="ex">
      <p className="task">Sagen Sie es laut auf Deutsch</p>
      <div className="card prompt">
        <h2>{s.en}</h2>
        {shown && (
          <div className="reveal">
            <Play text={s.de} />
            <p className="de-big">{s.de}</p>
          </div>
        )}
      </div>
      <Recorder rec={rec} model={shown ? s.de : undefined} />
      {shown && <HeardCheck target={s.de} rec={rec} />}
      <div className="spacer" />
      {!shown ? (
        // The answer stays hidden until there has been a real attempt: recorded, or said aloud.
        <button className="btn primary wide" disabled={rec.st === 'rec'} onClick={reveal}>
          {rec.st === 'done' ? 'Vergleichen' : 'Ich habe es laut gesagt'}
        </button>
      ) : (
        !locked && (
          <>
            <p className="muted small center-text">All the words, verb in the right place, no long pause?</p>
            <div className="row">
              <button className="btn ghost grow" onClick={() => answer('again')}>
                Noch nicht
              </button>
              <button className="btn ghost grow" onClick={() => answer('hard')}>
                Mit Mühe
              </button>
              <button className="btn primary grow" onClick={() => answer('good')}>
                Flüssig
              </button>
            </div>
          </>
        )
      )}
    </div>
  )
}

function Summary({ stats, again, back, scope }: { stats: { ok: number; bad: number; fresh: number; kept: number }; again: () => void; back: string; scope: string }) {
  const total = stats.ok + stats.bad
  return (
    <div className="page done-page">
      <h2>Runde geschafft</h2>
      <div className="stat-row">
        {stats.fresh > 0 && (
          <div className="stat">
            <b>{stats.fresh}</b>
            <span>neu gelernt</span>
          </div>
        )}
        {stats.kept > 0 && (
          <div className="stat">
            <b>{stats.kept}</b>
            <span>gefestigt</span>
          </div>
        )}
        <div className="stat">
          <b>{total ? Math.round((stats.ok / total) * 100) : 100}%</b>
          <span>richtig</span>
        </div>
      </div>
      <p className="muted small">{stats.fresh > 0 ? 'The new cards come back this evening and tomorrow, then at growing intervals.' : stats.bad > 0 ? 'The cards you missed come back tomorrow.' : 'No mistakes: these cards now rest for longer.'}</p>
      <NextUp from={scope === 'review' ? 'review' : 'words'} />
      <button className="link" onClick={scope === 'review' ? () => go(back) : again}>
        {scope === 'review' ? 'Zurück' : 'Noch eine Runde in dieser Lektion'}
      </button>
    </div>
  )
}
