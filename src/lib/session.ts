import { allCards, units } from '../content/index.ts'
import { clean } from './hash.ts'
import { DAY, dayOf, startOfDay, type State } from './store.ts'
import type { Card, Unit } from './types.ts'

/**
 * Exercise ladder (easier → harder retrieval):
 * intro (see, hear, repeat) → mcDeEn (recognise) → listen (hear only) → mcEnDe (recall) →
 * cloze (use in context) → build (sentence order) → type / speak (free production).
 */
export type ExType = 'intro' | 'mcDeEn' | 'listen' | 'mcEnDe' | 'cloze' | 'clozeType' | 'build' | 'type' | 'speak'

export interface Step {
  card: Card
  unit: Unit
  type: ExType
  /** When true, finishing this step grades the card for spaced repetition. */
  last: boolean
  /** A repeat of a step answered wrongly earlier in this session. */
  retry?: boolean
  /** The learner said they already know this new card and is proving it. */
  pretest?: boolean
}

export function shuffle<T>(input: T[]): T[] {
  const a = [...input]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const isPhrase = (c: Card) => /[.?!]$/.test(c.de)

export function cloze(c: Card) {
  const m = c.ex?.match(/^(.*)\*(.+?)\*(.*)$/)
  return m ? { pre: m[1], word: m[2], post: m[3] } : null
}

/** The sentence used for building and speaking practice. */
export function sentence(c: Card): { de: string; en: string } {
  if (c.ex) return { de: clean(c.ex), en: c.exEn ?? c.en }
  return { de: c.de, en: c.en }
}

const buildable = (c: Card) => {
  const n = sentence(c).de.split(' ').length
  return (c.ex || isPhrase(c)) && n >= 3 && n <= 10
}
const typable = (c: Card) => !isPhrase(c) && c.de.split(' ').length <= 3 && !c.de.includes('…')

export const canType = typable

/** Units whose words you mainly need to read and understand, not say. */
const RECEPTIVE = new Set(['merkblatt', 'fdgo', 'wuerde', 'loyal', 'amtsdeutsch'])

/**
 * Which exercise a review uses. Multiple choice is only for first contact: from the first review on you
 * produce the word. Reading-heavy legal units climb one step more slowly.
 */
function reviewType(c: Card, u: Unit, cs: { st: number; iv: number; ok: number }): ExType {
  const hasGap = !!cloze(c)
  const produce: ExType[] = ['speak', hasGap ? 'clozeType' : typable(c) ? 'type' : 'speak', buildable(c) ? 'build' : 'speak']
  if (RECEPTIVE.has(u.id)) {
    if (cs.iv === 0) return 'listen'
    if (cs.st <= 1) return hasGap ? 'cloze' : 'mcEnDe'
    if (cs.st === 2) return hasGap ? 'clozeType' : 'speak'
    return produce[cs.ok % produce.length]
  }
  if (cs.iv === 0) return hasGap ? 'clozeType' : buildable(c) ? 'build' : 'speak'
  if (cs.st <= 1) return 'speak'
  return produce[cs.ok % produce.length]
}

export const isDue = (s: State, id: string, now = Date.now()) => !!s.cards[id] && s.cards[id].due <= now

export function dueCount(s: State, unitId?: string, now = Date.now()) {
  return allCards.filter(x => (!unitId || x.unit.id === unitId) && isDue(s, x.card.id, now)).length
}

export function buildSession(scope: string, s: State, now = Date.now()): Step[] {
  const pool = scope === 'review' ? allCards : allCards.filter(x => x.unit.id === scope)
  // Weakest cards first, so a short session spends its time where it matters.
  const due = shuffle(pool.filter(x => isDue(s, x.card.id, now)))
    .sort((a, b) => s.cards[a.card.id].st - s.cards[b.card.id].st)
    .slice(0, scope === 'review' ? 20 : 8)
  const fresh = scope === 'review' ? [] : pool.filter(x => !s.cards[x.card.id]).slice(0, 6)
  let rev: Step[] = shuffle(due).map(x => ({ ...x, type: reviewType(x.card, x.unit, s.cards[x.card.id]), last: true }))

  // Nothing new and nothing due in this unit: free extra practice on the weakest cards (not graded).
  if (!rev.length && !fresh.length && scope !== 'review') {
    rev = shuffle(pool)
      .sort((a, b) => (s.cards[a.card.id]?.st ?? 0) - (s.cards[b.card.id]?.st ?? 0))
      .slice(0, 10)
      .map(x => ({ ...x, type: reviewType(x.card, x.unit, { st: 3, iv: 7, ok: Math.floor(Math.random() * 3) }), last: false }))
  }

  const steps: Step[] = []
  // New cards arrive in small groups, each followed by a first retrieval and a few interleaved reviews.
  for (let i = 0; i < fresh.length; i += 3) {
    const group = fresh.slice(i, i + 3)
    group.forEach(x => steps.push({ ...x, type: 'intro', last: false }))
    shuffle(group).forEach(x => steps.push({ ...x, type: 'mcDeEn', last: false }))
    steps.push(...rev.splice(0, 3))
  }
  steps.push(...rev)
  // Second, harder retrieval of the new cards after a delay within the session.
  shuffle(fresh).forEach((x, i) => steps.push({ ...x, type: i % 2 ? 'mcEnDe' : 'listen', last: true }))
  return steps
}

export function options(step: Step, kind: 'en' | 'de' | 'cloze'): { opts: string[]; a: number } {
  const val = (c: Card) => (kind === 'en' ? c.en : kind === 'de' ? c.de : cloze(c)?.word)
  const correct = val(step.card)!
  const same = (c: Card) => kind === 'cloze' || isPhrase(c) === isPhrase(step.card)
  const pick = (cards: Card[]) => cards.filter(c => c.id !== step.card.id && same(c)).map(val).filter((v): v is string => !!v && v !== correct)
  let pool = [...new Set(pick(step.unit.cards))]
  if (pool.length < 3) pool = [...new Set([...pool, ...pick(units.flatMap(u => u.cards))])]
  const opts = shuffle([correct, ...shuffle(pool).slice(0, 3)])
  return { opts, a: opts.indexOf(correct) }
}

export function unitProgress(s: State, u: Unit) {
  const seen = u.cards.filter(c => s.cards[c.id]).length
  const mastery = u.cards.reduce((n, c) => n + Math.min(s.cards[c.id]?.st ?? 0, 5), 0) / (u.cards.length * 5)
  return { seen, total: u.cards.length, mastery }
}

export const MAX_NEW = 25

/**
 * The plan: all new cards are introduced in the first 80% of the plan; the last 20% is review only,
 * so nothing is new right before the deadline. The daily target is capped, and halved when reviews pile up.
 */
export function plan(s: State, now = Date.now()) {
  const start = startOfDay(new Date(s.set.planStart + 'T00:00:00').getTime())
  const day = Math.max(1, Math.floor((startOfDay(now) - start) / DAY) + 1)
  const left = Math.max(1, s.set.planDays - day + 1)
  const d = dayOf(s)
  const due = dueCount(s, undefined, now)
  const unseen = allCards.filter(x => !s.cards[x.card.id]).length
  const learnEnd = Math.ceil(s.set.planDays * 0.8)
  const learnDays = Math.max(1, learnEnd - day + 1)
  const needed = unseen + d.n === 0 ? 0 : Math.ceil((unseen + d.n) / learnDays)
  let newTarget = Math.min(MAX_NEW, Math.max(needed ? 5 : 0, needed))
  if (due > 80) newTarget = Math.ceil(newTarget / 2)
  const seen = allCards.length - unseen
  const strong = allCards.filter(x => (s.cards[x.card.id]?.st ?? 0) >= 3).length
  return {
    day,
    left,
    over: day > s.set.planDays,
    /** The plan is too short for the cards that are left: suggest extending it instead of cramming. */
    behind: needed > MAX_NEW || (day > learnEnd && unseen > 0),
    consolidating: day > learnEnd && unseen === 0,
    unseen,
    seen,
    strong,
    total: allCards.length,
    newTarget,
    due,
  }
}

export const nextUnit = (s: State) => units.find(u => u.cards.some(c => !s.cards[c.id]))

/** 1 = beginner material, 2 = intermediate, 3 = native-speed material. Drives the listening recommendations. */
export function listeningLevel(s: State): 1 | 2 | 3 {
  // Based on what is retained (stage 3 and up), not on what has merely been seen.
  const share = allCards.filter(x => (s.cards[x.card.id]?.st ?? 0) >= 3).length / allCards.length
  return share < 0.2 ? 1 : share < 0.6 ? 2 : 3
}
