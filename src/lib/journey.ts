import { chapters, dialogues, docs, grammar, interview, units } from '../content/index.ts'
import type { Chapter } from '../content/chapters.ts'
import { plan } from './session.ts'
import { dayOf, type State } from './store.ts'

export type Kind = 'unit' | 'grammar' | 'doc' | 'dialogue'

/** A grammar lesson counts as done from this score. */
export const GRAM_PASS = 70
/** The next chapter opens when the current one is this far along. */
export const UNLOCK_AT = 0.8

const unitShare = (s: State, id: string) => {
  const u = units.find(x => x.id === id)
  return u ? u.cards.filter(c => s.cards[c.id]).length / u.cards.length : 1
}
const docShare = (s: State, id: string) => {
  const d = docs.find(x => x.id === id)
  return d ? d.sections.filter(x => s.read[x.id]).length / d.sections.length : 1
}

/** 0..1: every unit, grammar lesson, text and dialogue of the chapter counts equally. */
export function chapterProgress(s: State, c: Chapter): number {
  const parts = [
    ...c.units.map(id => unitShare(s, id)),
    ...c.grammar.map(id => ((s.gram[id] ?? 0) >= GRAM_PASS ? 1 : 0)),
    ...c.docs.map(id => docShare(s, id)),
    ...c.dialogues.map(id => (s.dlg[id] ? 1 : 0)),
  ]
  return parts.reduce((a, b) => a + b, 0) / parts.length
}

/** Number of the highest open chapter. */
export function openUpTo(s: State): number {
  if (s.set.unlockAll) return chapters.length
  let n = 1
  while (n < chapters.length && chapterProgress(s, chapters[n - 1]) >= UNLOCK_AT) n++
  return n
}

/** The chapter the learner is working on: the first open one that is not finished. */
export function currentChapter(s: State): Chapter {
  const open = openUpTo(s)
  return chapters.find(c => c.n <= open && chapterProgress(s, c) < 1) ?? chapters[Math.min(open, chapters.length) - 1]
}

const KEY: Record<Kind, 'units' | 'grammar' | 'docs' | 'dialogues'> = { unit: 'units', grammar: 'grammar', doc: 'docs', dialogue: 'dialogues' }

export const chapterOf = (kind: Kind, id: string) => chapters.find(c => c[KEY[kind]].includes(id))?.n ?? 1
export const interviewChapter = (cat: string) => chapters.find(c => c.interview.includes(cat))?.n ?? 1

/** 0 when open, otherwise the number of the chapter that unlocks it. */
export function lockedBy(s: State, kind: Kind, id: string): number {
  const n = chapterOf(kind, id)
  return n > openUpTo(s) ? n : 0
}

export interface StepInfo {
  kind: 'review' | 'words' | 'understand' | 'speak'
  done: boolean
  title: string
  why: string
  to: string
}

/** Next open items of each kind, earliest chapter first. */
function upcoming(s: State) {
  const open = chapters.filter(c => c.n <= openUpTo(s))
  const unit = open.flatMap(c => c.units).find(id => unitShare(s, id) < 1)
  const gram = open.flatMap(c => c.grammar.map(id => ({ id, n: c.n }))).find(x => (s.gram[x.id] ?? 0) < GRAM_PASS)
  const doc = open.flatMap(c => c.docs.map(id => ({ id, n: c.n }))).find(x => docShare(s, x.id) < 1)
  const dlg = open.flatMap(c => c.dialogues).find(id => !s.dlg[id])
  return { unit, gram, doc, dlg, open }
}

/** Today's four steps, in the order that works best: review first, then new material, then understanding, then speaking. */
export function todaySteps(s: State): StepInfo[] {
  const p = plan(s)
  const d = dayOf(s)
  const { unit, gram, doc, dlg, open } = upcoming(s)
  const u = units.find(x => x.id === unit)
  const left = Math.max(0, p.newTarget - d.n)
  const g = grammar.find(x => x.id === gram?.id)
  const t = docs.find(x => x.id === doc?.id)
  // Whichever belongs to the earlier chapter comes first; grammar wins a tie.
  const readFirst = t && (!g || doc!.n < gram!.n)
  const cats = new Set(open.flatMap(c => c.interview))
  const ivDue = interview.some(q => cats.has(q.cat) && (s.ivDue[q.id] ?? 0) <= Date.now())
  const talk = dialogues.find(x => x.id === dlg)
  const again = [...dialogues].filter(x => chapterOf('dialogue', x.id) <= open.length).sort((a, b) => (s.dlg[a.id] ?? 0) - (s.dlg[b.id] ?? 0))[0]

  return [
    {
      kind: 'review',
      done: p.due === 0,
      title: p.due ? `${p.due} Karten wiederholen` : 'Wiederholen',
      why: p.due ? `About ${Math.max(2, Math.round(p.due / 4))} minutes. Reviewing first keeps what you already learned.` : 'Nothing is due right now.',
      to: '/lesson/review',
    },
    {
      kind: 'words',
      done: !u || left === 0,
      title: u ? `Neue Wörter: ${u.title}` : 'Neue Wörter',
      why: u ? `${left} new cards to go today. One round is 6 cards, about 6 minutes.` : 'No new words are open right now. Finish the chapter to unlock more.',
      to: u ? `/lesson/${u.id}` : '/learn',
    },
    readFirst
      ? { kind: 'understand', done: d.g + d.l > 0, title: `Lesen: ${t.title}`, why: 'One passage: listen, read, check the hard words, read it aloud.', to: `/doc/${t.id}` }
      : {
          kind: 'understand',
          done: d.g + d.l > 0,
          title: g ? `Grammatik: ${g.title}` : t ? `Lesen: ${t.title}` : 'Grammatik wiederholen',
          why: g ? 'One rule, clear examples, then a short drill. About 5 minutes.' : 'One passage: listen, read, check the hard words, read it aloud.',
          to: g ? `/grammar/${g.id}` : t ? `/doc/${t.id}` : '/learn/grammar',
        },
    talk
      ? { kind: 'speak', done: d.s > 0, title: `Sprechen: ${talk.title}`, why: 'Listen once, then speak your role and compare. About 5 minutes.', to: `/dialog/${talk.id}` }
      : ivDue
        ? { kind: 'speak', done: d.s > 0, title: 'Sprechen: Interview-Fragen', why: 'Answer aloud the questions the office may ask. About 5 minutes.', to: '/interview' }
        : { kind: 'speak', done: d.s > 0, title: `Sprechen: ${again.title}`, why: 'Second time through: speak your role more freely.', to: `/dialog/${again.id}` },
  ]
}

/** After finishing `from`, prefer a different kind of step so the day stays varied. */
export function nextStep(s: State, from?: StepInfo['kind']): StepInfo | undefined {
  const todo = todaySteps(s).filter(x => !x.done)
  return todo.find(x => x.kind !== from) ?? todo[0]
}

/** What is left in the chapter itself, for learners who want to go on after today's steps. */
export function chapterTodo(s: State): { title: string; to: string } | undefined {
  const c = currentChapter(s)
  const unit = c.units.find(id => unitShare(s, id) < 1)
  if (unit) return { title: `Neue Wörter: ${units.find(u => u.id === unit)!.title}`, to: `/lesson/${unit}` }
  const g = c.grammar.find(id => (s.gram[id] ?? 0) < GRAM_PASS)
  if (g) return { title: `Grammatik: ${grammar.find(x => x.id === g)!.title}`, to: `/grammar/${g}` }
  const t = c.docs.find(id => docShare(s, id) < 1)
  if (t) return { title: `Lesen: ${docs.find(x => x.id === t)!.title}`, to: `/doc/${t}` }
  const dl = c.dialogues.find(id => !s.dlg[id])
  if (dl) return { title: `Sprechen: ${dialogues.find(x => x.id === dl)!.title}`, to: `/dialog/${dl}` }
  return undefined
}

/** Where in the app a step lives, so hints can say which tab to open. */
export function placeOf(to: string): { tab: string; label: string } {
  if (to.startsWith('/grammar') || to.startsWith('/learn/grammar')) return { tab: '/learn/grammar', label: 'Lernen › Grammatik' }
  if (to.startsWith('/lesson/review')) return { tab: '/', label: 'Heute' }
  if (to.startsWith('/lesson') || to.startsWith('/learn')) return { tab: '/learn', label: 'Lernen › Wörter & Sätze' }
  if (to.startsWith('/doc')) return { tab: '/read', label: 'Lesen' }
  if (to.startsWith('/interview')) return { tab: '/speak/interview', label: 'Sprechen › Interview' }
  return { tab: '/speak', label: 'Sprechen › Dialoge' }
}

/** 'now' for the next step on the path, 'today' for the other open steps of the day, otherwise undefined. */
export function markOf(s: State, to: string): 'now' | 'today' | undefined {
  const todo = todaySteps(s).filter(x => !x.done)
  if (todo[0]?.to === to) return 'now'
  return todo.some(x => x.to === to) ? 'today' : undefined
}
