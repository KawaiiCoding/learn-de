import { useEffect, useMemo, useRef, useState } from 'react'
import { IconArrowLeft, IconBulb, IconChevronRight, IconEar, IconMicrophone, IconPlayerPause, IconPlayerPlay, IconX } from '@tabler/icons-react'
import { dialogues, interview, strategy } from '../content/index.ts'
import { speak, stopAudio } from '../lib/audio.ts'
import { useRecorder } from '../lib/speech.ts'
import { bump, rateInterview, update, useStore } from '../lib/store.ts'
import { similarity } from '../lib/text.ts'
import { interviewChapter, lockedBy, openUpTo } from '../lib/journey.ts'
import { Bar, Glyph, go, Marked, Play, Recorder, Top } from '../ui.tsx'
import { LockTag, NextUp, PathHint, PathMark } from './Next.tsx'

export function Speak({ tab }: { tab?: string }) {
  const s = useStore()
  const isIv = tab === 'interview'
  const open = openUpTo(s)
  const cats = [...new Set(interview.map(q => q.cat))]
  return (
    <div className="page">
      <Top title="Sprechen" />
      <div className="seg">
        <button className={!isIv ? 'on' : ''} onClick={() => go('/speak')}>
          Dialoge
        </button>
        <button className={isIv ? 'on' : ''} onClick={() => go('/speak/interview')}>
          Interview
        </button>
      </div>
      <PathHint here={isIv ? '/speak/interview' : '/speak'} />

      {!isIv && (
        <>
          <p className="muted small">First listen to the whole conversation, then play your role: you hear the other person, you answer aloud, then compare with the model.</p>
          {(['einb', 'alltag'] as const).map(t => (
            <section key={t}>
              <h3>{t === 'einb' ? 'Im Amt' : 'Alltag'}</h3>
              <div className="list">
                {dialogues
                  .filter(d => d.track === t)
                  .map(d => {
                    const lock = lockedBy(s, 'dialogue', d.id)
                    return (
                    <button key={d.id} className={lock ? 'item locked' : 'item'} disabled={!!lock} onClick={() => go(`/dialog/${d.id}`)}>
                      <span className="badge">
                        <Glyph name={d.icon} />
                      </span>
                      <span className="grow">
                        <b>{d.title}</b>
                        <span className="muted small block">{d.en}</span>
                      </span>
                      {!lock && <PathMark to={`/dialog/${d.id}`} />}
                      {lock ? <LockTag n={lock} /> : s.dlg[d.id] ? <span className="pill ok">{s.dlg[d.id]}×</span> : <IconChevronRight size={18} className="muted" />}
                    </button>
                    )
                  })}
              </div>
            </section>
          ))}
        </>
      )}

      {isIv && (
        <>
          <button className="btn primary wide big" onClick={() => go('/interview')}>
            <IconPlayerPlay size={22} /> Gespräch simulieren
          </button>
          <section className="card">
            <h3>
              <IconBulb size={18} /> So antworten Sie gut
            </h3>
            {strategy.map(x => (
              <div key={x.h} className="strategy">
                <b>{x.h}</b>
                <p className="muted small">{x.t}</p>
                {x.de && (
                  <p className="de row">
                    <Play text={x.de} /> {x.de}
                  </p>
                )}
              </div>
            ))}
          </section>
          {cats.map(cat => {
            const lock = interviewChapter(cat) > open ? interviewChapter(cat) : 0
            return (
            <section key={cat} className={lock ? 'locked' : ''}>
              <div className="row between">
                <h3>{cat}</h3>
                {lock > 0 && <LockTag n={lock} />}
              </div>
              <div className="list">
                {interview
                  .filter(q => q.cat === cat)
                  .map(q => (
                    <button key={q.id} className="item" disabled={!!lock} onClick={() => go(`/interview/${q.id}`)}>
                      <span className="grow">
                        <b>{q.q}</b>
                        <span className="muted small block">{q.en}</span>
                      </span>
                      <span className="dots">
                        {[1, 2, 3].map(n => (
                          <i key={n} className={(s.iv[q.id] ?? 0) >= n ? 'on' : ''} />
                        ))}
                      </span>
                    </button>
                  ))}
              </div>
            </section>
            )
          })}
        </>
      )}
    </div>
  )
}

/** Message times for the chat view: one minute apart, starting mid-morning. */
const clock = (n: number) => `10:${String(12 + n).padStart(2, '0')}`

export function DialogueView({ id }: { id: string }) {
  const d = dialogues.find(x => x.id === id)
  const [mode, setMode] = useState<'pick' | 'listen' | 'role' | 'done'>('pick')
  const [idx, setIdx] = useState(0)
  const [shown, setShown] = useState(false)
  const [en, setEn] = useState(false)
  const [paused, setPaused] = useState(false)
  const rec = useRecorder()
  const end = useRef<HTMLDivElement>(null)
  const line = d?.lines[idx]
  const mine = mode === 'role' && line?.who === 'B'

  useEffect(() => {
    if (!d || !line || (mode !== 'listen' && mode !== 'role')) return
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    if (mine || paused) return
    let alive = true
    void speak(line.de, line.who === 'A' ? 'other' : 'me').then(() => {
      if (!alive) return
      if (idx + 1 < d.lines.length) setIdx(idx + 1)
      else finish()
    })
    return () => {
      alive = false
    }
  }, [mode, idx, paused])

  useEffect(() => () => stopAudio(), [])

  if (!d) return <Top title="Nicht gefunden" back="/speak" />

  function finish() {
    if (mode === 'role')
      update(s => {
        s.dlg[d!.id] = (s.dlg[d!.id] ?? 0) + 1
        bump(s, 's')
        bump(s, 'xp', 25)
      })
    else update(s => bump(s, 'xp', 5))
    setMode('done')
  }

  const start = (m: 'listen' | 'role') => {
    rec.reset()
    setIdx(0)
    setShown(false)
    setPaused(false)
    setMode(m)
  }

  const nextMine = () => {
    rec.reset()
    setShown(false)
    if (idx + 1 < d.lines.length) setIdx(idx + 1)
    else finish()
  }

  if (mode === 'pick' || mode === 'done')
    return (
      <div className="page">
        <Top title={d.title} back="/speak" />
        {mode === 'pick' && <PathHint self={`/dialog/${d.id}`} />}
        <div className="card">
          <p>{d.scene}</p>
          <p className="muted small">
            {d.a} · {d.b} (your role)
          </p>
        </div>
        {mode === 'done' && <NextUp from="speak" />}
        <button className="btn primary wide big" onClick={() => start('listen')}>
          <IconEar size={22} /> 1. Zuhören
        </button>
        <button className="btn primary wide big" onClick={() => start('role')}>
          <IconMicrophone size={22} /> 2. Meine Rolle sprechen
        </button>
        <section>
          <h3>Text</h3>
          {d.lines.map((l, n) => (
            <div key={n} className={l.who === 'B' ? 'bubble me' : 'bubble'} onClick={() => void speak(l.de, l.who === 'A' ? 'other' : 'me')}>
              <p className="de">{l.de}</p>
              <p className="muted small">{l.en}</p>
            </div>
          ))}
        </section>
      </div>
    )

  const match = rec.heard && line ? Math.round(similarity(rec.heard, line.de) * 100) : null

  return (
    <div className="lesson chatview">
      <div className="lesson-top chat-head">
        <button className="icon-btn" aria-label="Beenden" onClick={() => setMode('pick')}>
          <IconArrowLeft size={22} />
        </button>
        <span className="avatar">{d.a[0]}</span>
        <span className="grow">
          <b className="block">{d.a}</b>
          <span className="muted small">
            {idx + 1} von {d.lines.length}
          </span>
        </span>
        {!mine && (
          <button
            className="icon-btn"
            aria-label={paused ? 'Weiter abspielen' : 'Pause'}
            onClick={() => {
              if (!paused) stopAudio()
              setPaused(!paused)
            }}
          >
            {paused ? <IconPlayerPlay size={22} /> : <IconPlayerPause size={22} />}
          </button>
        )}
        <button className={en ? 'chip on' : 'chip'} onClick={() => setEn(!en)}>
          EN
        </button>
      </div>
      <div className="lesson-body chat">
        {d.lines.slice(0, idx + 1).map((l, n) => {
          const hidden = mode === 'role' && l.who === 'B' && n === idx && !shown
          return (
            <div key={n} className={l.who === 'B' ? 'bubble me' : 'bubble'} onClick={() => !hidden && void speak(l.de, l.who === 'A' ? 'other' : 'me')}>
              {hidden ? (
                <p className="hint-line">Sagen Sie: “{l.en}”</p>
              ) : (
                <>
                  <p className="de">{l.de}</p>
                  {en && <p className="muted small">{l.en}</p>}
                </>
              )}
              <span className="time">{clock(n)}</span>
            </div>
          )
        })}
        <div ref={end} />
      </div>
      {mine && line && (
        <div className="feedback neutral chatbar">
          <div className="fb-text">
            <Recorder rec={rec} model={shown ? line.de : undefined} g="me" />
            {shown && match !== null && <span className="hint">{match}% Treffer</span>}
          </div>
          {!shown ? (
            <button
              className="btn primary"
              onClick={() => {
                rec.stop()
                setShown(true)
                void speak(line.de, 'me')
              }}
            >
              Lösung
            </button>
          ) : (
            <button className="btn primary" onClick={nextMine}>
              Weiter
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function InterviewView({ start }: { start?: string }) {
  const s = useStore()
  // A simulation asks the questions you are least sure about first.
  const order = useMemo(() => {
    // Due and never-practised questions first, weakest before strongest.
    const due = (id: string) => (s.ivDue[id] ?? 0) <= Date.now()
    const sorted = [...interview].sort((a, b) => Number(due(b.id)) - Number(due(a.id)) || (s.iv[a.id] ?? 0) - (s.iv[b.id] ?? 0) || Math.random() - 0.5)
    const picked = start ? interview.find(q => q.id === start) : undefined
    return picked ? [picked, ...sorted.filter(q => q !== picked)] : sorted.slice(0, 8)
  }, [start])
  const [i, setI] = useState(0)
  const [shown, setShown] = useState(false)
  const [text, setText] = useState(false)
  const rec = useRecorder()
  const q = order[i]

  useEffect(() => {
    if (q) void speak(q.q, 'other')
    return () => stopAudio()
  }, [q])

  if (!q)
    return (
      <div className="page done-page">
        <h2>Gespräch geschafft</h2>
        <p className="muted small">Questions you rated low come back first next time.</p>
        <NextUp from="speak" />
      </div>
    )

  const rate = (n: number) => {
    update(st => {
      rateInterview(st, q.id, n)
      bump(st, 's')
      bump(st, 'xp', 5 + n * 3)
    })
    rec.reset()
    setShown(false)
    setText(false)
    if (start) go('/speak/interview')
    else setI(i + 1)
  }

  return (
    <div className="lesson">
      <div className="lesson-top">
        <button className="icon-btn" aria-label="Beenden" onClick={() => go('/speak/interview')}>
          <IconX size={22} />
        </button>
        <Bar v={i / order.length} tone="ok" />
      </div>
      <div className="lesson-body">
        <div className="ex">
          <p className="task">Die Sachbearbeiterin fragt:</p>
          <div className="card prompt">
            <Play text={q.q} g="other" big />
            {text || shown ? (
              <>
                <h2>{q.q}</h2>
                <p className="muted">{q.en}</p>
              </>
            ) : (
              <button className="link" onClick={() => setText(true)}>
                Frage als Text zeigen
              </button>
            )}
          </div>
          {!shown && <p className="muted small">Answer aloud in two or three sentences, with your own true details. Then compare.</p>}
          <Recorder rec={rec} />
          {rec.heard && <p className="hint">Gehört: „{rec.heard}“</p>}
          {shown && (
            <div className="card simple">
              <div className="row between">
                <span className="label">Musterantwort</span>
                <Play text={q.a} g="me" label="Anhören" />
              </div>
              <p className="de">
                <Marked text={q.a} />
              </p>
              <p className="muted small">{q.aEn}</p>
              <p className="tip">
                <IconBulb size={16} /> {q.tip}
              </p>
              {q.a.includes('{') && <p className="muted small">Marked parts are examples: say your own true details.</p>}
            </div>
          )}
          <div className="spacer" />
          {!shown ? (
            <button
              className="btn primary wide"
              onClick={() => {
                rec.stop()
                setShown(true)
              }}
            >
              Musterantwort zeigen
            </button>
          ) : (
            <>
              <p className="muted small center-text">Wie sicher war Ihre Antwort?</p>
              <div className="row">
                <button className="btn ghost grow" onClick={() => rate(1)}>
                  Unsicher
                </button>
                <button className="btn ghost grow" onClick={() => rate(2)}>
                  Geht so
                </button>
                <button className="btn primary grow" onClick={() => rate(3)}>
                  Sicher
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
