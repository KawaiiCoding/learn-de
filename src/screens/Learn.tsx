import { useMemo, useState } from 'react'
import { IconCheck, IconChevronRight, IconPlayerPlay, IconX } from '@tabler/icons-react'
import { chapters, grammar, units } from '../content/index.ts'
import { sfx, speak } from '../lib/audio.ts'
import { drillSpeech } from '../lib/hash.ts'
import { dueCount, shuffle, unitProgress } from '../lib/session.ts'
import { bump, update, useStore } from '../lib/store.ts'
import { GRAM_PASS, lockedBy, openUpTo } from '../lib/journey.ts'
import { Bar, Glyph, go, Marked, Play, Top } from '../ui.tsx'
import { LockTag, NextUp, PathHint, PathMark } from './Next.tsx'

export function Learn({ tab }: { tab?: string }) {
  const s = useStore()
  const isGrammar = tab === 'grammar'
  const open = openUpTo(s)
  return (
    <div className="page">
      <Top title="Lernen" />
      <div className="seg">
        <button className={!isGrammar ? 'on' : ''} onClick={() => go('/learn')}>
          Wörter & Sätze
        </button>
        <button className={isGrammar ? 'on' : ''} onClick={() => go('/learn/grammar')}>
          Grammatik
        </button>
      </div>
      <PathHint here={isGrammar ? '/learn/grammar' : '/learn'} />

      {!isGrammar &&
        chapters.map(ch => {
          const locked = ch.n > open
          return (
            <section key={ch.n} className={locked ? 'locked' : ''}>
              <div className="row between">
                <h3>
                  Kapitel {ch.n} · {ch.title}
                </h3>
                {locked && <LockTag n={ch.n} plain />}
              </div>
              <div className="list">
                {units
                  .filter(u => ch.units.includes(u.id))
                  .map(u => {
                    const p = unitProgress(s, u)
                    const due = dueCount(s, u.id)
                    return (
                      <button key={u.id} className="item" disabled={locked} onClick={() => go(`/unit/${u.id}`)}>
                        <span className="badge">
                          <Glyph name={u.icon} />
                        </span>
                        <span className="grow">
                          <b>{u.title}</b>
                          <span className="muted small block">
                            {p.seen}/{p.total} gelernt{due ? ` · ${due} fällig` : ''}
                          </span>
                          {!locked && <Bar v={p.mastery} tone="ok" />}
                        </span>
                        {!locked && <PathMark to={`/lesson/${u.id}`} />}
                        {!locked && <IconChevronRight size={18} className="muted" />}
                      </button>
                    )
                  })}
              </div>
            </section>
          )
        })}

      {isGrammar && (
        <section>
          <p className="muted small">Short rule, clear examples, then drills. Work top to bottom: each lesson builds on the one before.</p>
          <div className="list">
            {grammar.map(g => {
              const lock = lockedBy(s, 'grammar', g.id)
              return (
              <button key={g.id} className={lock ? 'item locked' : 'item'} disabled={!!lock} onClick={() => go(`/grammar/${g.id}`)}>
                <span className="badge">
                  <Glyph name={g.icon} />
                </span>
                <span className="grow">
                  <b>{g.title}</b>
                  <span className="muted small block">
                    {g.level} · {g.en}
                  </span>
                </span>
                {!lock && <PathMark to={`/grammar/${g.id}`} />}
                {lock ? <LockTag n={lock} /> : s.gram[g.id] !== undefined ? <span className={s.gram[g.id] >= GRAM_PASS ? 'pill ok' : 'pill'}>{s.gram[g.id]}%</span> : <IconChevronRight size={18} className="muted" />}
              </button>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}

export function UnitView({ id }: { id: string }) {
  const s = useStore()
  const u = units.find(x => x.id === id)
  if (!u) return <Top title="Nicht gefunden" back="/learn" />
  const p = unitProgress(s, u)
  const fresh = p.total - p.seen
  const due = dueCount(s, u.id)
  return (
    <div className="page">
      <Top title={u.title} back="/learn" />
      <PathHint self={`/lesson/${u.id}`} />
      <div className="card">
        <p>{u.desc}</p>
        <p className="muted small">
          {p.seen}/{p.total} gelernt · {due} fällig
        </p>
        <Bar v={p.mastery} tone="ok" />
      </div>
      <button className="btn primary wide big" onClick={() => go(`/lesson/${u.id}`)}>
        <IconPlayerPlay size={22} />
        {fresh ? `Lernen (${Math.min(6, fresh)} neu${due ? `, ${Math.min(8, due)} Wdh.` : ''})` : due ? `Wiederholen (${due})` : 'Extra üben'}
      </button>
      <section>
        <h3>Alle Karten</h3>
        <div className="list">
          {u.cards.map(c => {
            const st = s.cards[c.id]?.st ?? 0
            return (
              <div key={c.id} className="item word" onClick={() => void speak(c.ex ?? c.de)}>
                <Play text={c.de} />
                <span className="grow">
                  <b>{c.de}</b>
                  {c.pl && <span className="muted small"> · Pl. {c.pl}</span>}
                  <span className="muted small block">{c.en}</span>
                  {c.ex && (
                    <span className="small block ex-line">
                      <Marked text={c.ex} />
                    </span>
                  )}
                </span>
                <span className="dots" aria-label={`Stufe ${st}`}>
                  {[1, 2, 3, 4, 5].map(n => (
                    <i key={n} className={st >= n ? 'on' : ''} />
                  ))}
                </span>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export function GrammarLesson({ id }: { id: string }) {
  const g = grammar.find(x => x.id === id)
  const [mode, setMode] = useState<'rules' | 'drill' | 'done'>('rules')
  const [i, setI] = useState(0)
  const [sel, setSel] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const drills = useMemo(() => (g ? shuffle(g.drills).map(d => ({ ...d, order: shuffle(d.opts.map((_, n) => n)) })) : []), [g, mode === 'rules'])
  if (!g) return <Top title="Nicht gefunden" back="/learn/grammar" />

  if (mode === 'rules')
    return (
      <div className="page">
        <Top title={g.title} back="/learn/grammar" />
        <PathHint self={`/grammar/${g.id}`} />
        <div className="card">
          <p>{g.intro}</p>
        </div>
        {g.rules.map((r, n) => (
          <div key={n} className="card rule" onClick={() => void speak(r.de)}>
            <p className="rule-t">{r.t}</p>
            <div className="row">
              <Play text={r.de} />
              <div>
                <p className="de">{r.de}</p>
                <p className="muted small">{r.en}</p>
              </div>
            </div>
          </div>
        ))}
        <button
          className="btn primary wide big"
          onClick={() => {
            setI(0)
            setScore(0)
            setSel(null)
            setMode('drill')
          }}
        >
          Üben ({g.drills.length} Aufgaben)
        </button>
      </div>
    )

  if (mode === 'done') {
    const pct = Math.round((score / drills.length) * 100)
    return (
      <div className="page done-page">
        <h2>{pct >= GRAM_PASS ? 'Regel sitzt' : 'Noch eine Runde hilft'}</h2>
        <p className="big-num">{pct}%</p>
        <p className="muted small">{pct >= GRAM_PASS ? 'This lesson now counts for your chapter.' : `From ${GRAM_PASS}% the lesson counts for your chapter. Read the rules once more and try again: the second round is where it sticks.`}</p>
        {pct < GRAM_PASS && (
          <button className="btn primary wide" onClick={() => setMode('rules')}>
            Regeln noch einmal ansehen
          </button>
        )}
        <NextUp from="understand" />
      </div>
    )
  }

  const d = drills[i]
  const [pre, post] = d.q.split('___')
  const answered = sel !== null
  const full = drillSpeech(d.q, d.opts[d.a])
  const pick = (n: number) => {
    if (answered) return
    setSel(n)
    const ok = n === d.a
    sfx(ok)
    if (ok) setScore(x => x + 1)
    if (full) void speak(full)
  }
  const next = () => {
    if (i + 1 < drills.length) {
      setI(i + 1)
      setSel(null)
      return
    }
    const pct = Math.round((score / drills.length) * 100)
    update(s => {
      s.gram[g.id] = Math.max(s.gram[g.id] ?? 0, pct)
      bump(s, 'g')
      bump(s, 'xp', 10 + score * 3)
    })
    setMode('done')
  }

  return (
    <div className="lesson">
      <div className="lesson-top">
        <button className="icon-btn" aria-label="Beenden" onClick={() => setMode('rules')}>
          <IconX size={22} />
        </button>
        <Bar v={i / drills.length} tone="ok" />
      </div>
      <div className="lesson-body" key={i}>
        <div className="ex">
          <p className="task">Was passt in die Lücke?</p>
          <div className="card prompt">
            <h2 className="cloze">
              {pre}
              <span className="gap">{answered ? d.opts[d.a] : ' '}</span>
              {post}
            </h2>
          </div>
          <div className="opts">
            {d.order.map(n => (
              <button key={n} disabled={answered} className={'opt' + (answered && n === d.a ? ' right' : '') + (answered && n === sel && n !== d.a ? ' wrong' : '')} onClick={() => pick(n)}>
                {d.opts[n]}
              </button>
            ))}
          </div>
        </div>
      </div>
      {answered && (
        <div className={sel === d.a ? 'feedback ok' : 'feedback bad'}>
          <div className="fb-text">
            <strong>
              {sel === d.a ? <IconCheck size={18} /> : <IconX size={18} />} {sel === d.a ? 'Richtig!' : 'Noch nicht ganz'}
            </strong>
            <span>{d.why}</span>
          </div>
          <button className="btn primary" onClick={next} autoFocus>
            Weiter
          </button>
        </div>
      )}
    </div>
  )
}
