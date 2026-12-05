import { useState } from 'react'
import { IconArrowLeft, IconArrowRight, IconCheck, IconChevronRight, IconExternalLink, IconX } from '@tabler/icons-react'
import { docs } from '../content/index.ts'
import { sfx, speak } from '../lib/audio.ts'
import { useRecorder } from '../lib/speech.ts'
import { bump, update, useStore } from '../lib/store.ts'
import type { Doc } from '../lib/types.ts'
import { lockedBy } from '../lib/journey.ts'
import { Bar, Glyph, go, HeardCheck, Play, Recorder, Top } from '../ui.tsx'
import { LockTag, NextUp, PathHint, PathMark } from './Next.tsx'

function DocList({ list }: { list: Doc[] }) {
  const s = useStore()
  return (
    <div className="list">
      {list.map(d => {
        const done = d.sections.filter(x => s.read[x.id]).length
        const lock = lockedBy(s, 'doc', d.id)
        return (
          <button key={d.id} className={lock ? 'item locked' : 'item'} disabled={!!lock} onClick={() => go(`/doc/${d.id}`)}>
            <span className="badge">
              <Glyph name={d.icon} />
            </span>
            <span className="grow">
              <b>{d.title}</b>
              <span className="muted small block">
                {d.level} · {d.en}
              </span>
              {!lock && <Bar v={done / d.sections.length} tone="ok" />}
            </span>
            {!lock && <PathMark to={`/doc/${d.id}`} />}
            {lock ? <LockTag n={lock} /> : <IconChevronRight size={18} className="muted" />}
          </button>
        )
      })}
    </div>
  )
}

export function Read() {
  return (
    <div className="page">
      <Top title="Lesen" />
      <PathHint here="/read" />
      <section>
        <h3>Deine Einbürgerungs-Dokumente</h3>
        <p className="muted small">The original wording, one passage at a time: listen, read it in simple German, check the hard words, then read it aloud yourself.</p>
        <DocList list={docs.filter(d => d.kind === 'amt')} />
      </section>
      <section>
        <h3>Lesetraining: von leicht bis B1</h3>
        <p className="muted small">Letters and messages you will really get. Start at the top.</p>
        <DocList list={docs.filter(d => d.kind === 'text')} />
      </section>
    </div>
  )
}

export function Reader({ id, start }: { id: string; start?: string }) {
  const s = useStore()
  const doc = docs.find(d => d.id === id)
  const first = doc ? Math.max(0, start ? Number(start) : doc.sections.findIndex(x => !s.read[x.id])) : 0
  const [i, setI] = useState(first)
  const [show, setShow] = useState<{ simple: boolean; en: boolean }>({ simple: false, en: false })
  const [word, setWord] = useState<number | null>(null)
  const [sel, setSel] = useState<number | null>(null)
  const [finished, setFinished] = useState(false)
  const rec = useRecorder()
  if (!doc) return <Top title="Nicht gefunden" back="/read" />
  const sec = doc.sections[Math.min(i, doc.sections.length - 1)]
  const last = i >= doc.sections.length - 1

  const move = (n: number) => {
    rec.reset()
    setShow({ simple: false, en: false })
    setWord(null)
    setSel(null)
    setI(n)
    window.scrollTo(0, 0)
  }
  const finish = () => {
    if (!s.read[sec.id])
      update(st => {
        st.read[sec.id] = 1
        bump(st, 'l')
        bump(st, 'xp', 8)
      })
    if (last) setFinished(true)
    else move(i + 1)
  }

  if (finished)
    return (
      <div className="page done-page">
        <h2>Text geschafft</h2>
        <p className="muted small">{doc.title}: you have read every passage. Reading it again in a few days makes it stick.</p>
        <NextUp from="understand" />
      </div>
    )

  return (
    <div className="page reader">
      <header className="top">
        <button className="icon-btn" aria-label="Schließen" onClick={() => go('/read')}>
          <IconX size={22} />
        </button>
        <Bar v={(i + 1) / doc.sections.length} tone="ok" />
        <span className="muted small">
          {i + 1}/{doc.sections.length}
        </span>
      </header>

      <PathHint self={`/doc/${doc.id}`} />
      <p className="muted small">{doc.title}</p>
      <h2>{sec.h}</h2>

      <div className="card orig">
        <div className="row between">
          <span className="label">{doc.kind === 'amt' ? 'Originaltext' : 'Text'}</span>
          <Play text={sec.orig} label="Anhören" />
        </div>
        <p className="de">{sec.orig}</p>
      </div>

      <div className="row wrap">
        {sec.simple && (
          <button className={show.simple ? 'chip on' : 'chip'} onClick={() => setShow(x => ({ ...x, simple: !x.simple }))}>
            Einfach erklärt
          </button>
        )}
        <button className={show.en ? 'chip on' : 'chip'} onClick={() => setShow(x => ({ ...x, en: !x.en }))}>
          English
        </button>
      </div>
      {show.simple && sec.simple && (
        <div className="card simple">
          <div className="row between">
            <span className="label">In einfachem Deutsch</span>
            <Play text={sec.simple} label="Anhören" />
          </div>
          <p className="de">{sec.simple}</p>
        </div>
      )}
      {show.en && (
        <div className="card">
          <span className="label">English</span>
          <p>{sec.en}</p>
        </div>
      )}

      <section>
        <h3>Schwere Wörter</h3>
        <div className="row wrap">
          {sec.words.map(([de], n) => (
            <button
              key={de}
              className={word === n ? 'chip on' : 'chip'}
              onClick={() => {
                setWord(n)
                void speak(de)
              }}
            >
              {de}
            </button>
          ))}
        </div>
        {word !== null && (
          <p className="gloss">
            <b>{sec.words[word][0]}</b> = {sec.words[word][1]}
          </p>
        )}
      </section>

      <section>
        <h3>Jetzt Sie: laut vorlesen</h3>
        <p className="muted small">Listen first, then record yourself reading the passage and compare. Reading aloud trains pronunciation and makes the wording familiar.</p>
        <Recorder rec={rec} model={sec.orig} />
        <HeardCheck target={sec.orig} rec={rec} />
      </section>

      {sec.check && (
        <section>
          <h3>Verstanden?</h3>
          <p>{sec.check.q}</p>
          <div className="opts">
            {sec.check.opts.map((o, n) => (
              <button
                key={o}
                disabled={sel !== null}
                className={'opt' + (sel !== null && n === sec.check!.a ? ' right' : '') + (sel === n && n !== sec.check!.a ? ' wrong' : '')}
                onClick={() => {
                  setSel(n)
                  sfx(n === sec.check!.a)
                }}
              >
                {o}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="row">
        {i > 0 && (
          <button className="btn ghost" aria-label="Zurück" onClick={() => move(i - 1)}>
            <IconArrowLeft size={20} />
          </button>
        )}
        <button className="btn primary grow" onClick={finish}>
          {s.read[sec.id] ? <IconCheck size={20} /> : null}
          {last ? 'Fertig' : 'Verstanden, weiter'}
          {!last && <IconArrowRight size={20} />}
        </button>
      </div>

      {doc.url && (
        <a className="link small" href={doc.url} target="_blank" rel="noreferrer">
          <IconExternalLink size={14} /> {doc.source}
        </a>
      )}
    </div>
  )
}
