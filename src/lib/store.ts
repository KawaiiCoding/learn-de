import { useSyncExternalStore } from 'react'
import type { Person } from './personal.ts'

export interface CardState {
  /** Stage: 0 = new, 1..9 = how many successful spaced reviews in a row (roughly). */
  st: number
  due: number
  iv: number
  ease: number
  ok: number
  bad: number
}

/** Per-day counters: xp, new cards, reviews, grammar, reading (lesen), speaking. */
export interface Day {
  xp: number
  n: number
  r: number
  g: number
  l: number
  s: number
}

export interface Settings {
  slow: boolean
  theme: 'auto' | 'light' | 'dark'
  asr: boolean
  planStart: string
  planDays: number
  /** "Wenn-dann" plan: the cue after which the learner studies each day. */
  when: string
  /** Daily study times as HH:MM, used for reminders. */
  times: string[]
  notify: boolean
  /** The welcome steps have been completed. */
  onboarded: boolean
  /** The guided tour of the screen has been shown. */
  toured: boolean
  /** Which recorded voice to hear: male, female, or a mix of both. */
  voice: 'mix' | 'm' | 'f'
  /** Open every chapter instead of unlocking them one by one. */
  unlockAll: boolean
  /** The learner's own name, used in sample letters, dialogues and answers. */
  person: Person
}

export interface State {
  v: 1
  cards: Record<string, CardState>
  days: Record<string, Day>
  xp: number
  read: Record<string, 1>
  dlg: Record<string, number>
  iv: Record<string, number>
  /** When each interview question should be practised again. */
  ivDue: Record<string, number>
  gram: Record<string, number>
  /** Chapters whose completion has been shown to the learner. */
  earned: Record<string, 1>
  set: Settings
}

const KEY = 'learn-de-v1'
export const DAY = 864e5

export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const startOfDay = (t = Date.now()) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

function fresh(): State {
  return {
    v: 1,
    cards: {},
    days: {},
    xp: 0,
    read: {},
    dlg: {},
    iv: {},
    ivDue: {},
    gram: {},
    earned: {},
    set: { slow: false, theme: 'auto', asr: false, planStart: today(), planDays: 30, when: '', times: ['07:30', '21:00'], notify: false, onboarded: false, toured: false, voice: 'mix', unlockAll: false, person: { title: 'Herr', first: '', last: '' } },
  }
}

function load(): State {
  const base = fresh()
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return base
    const s = JSON.parse(raw) as Partial<State>
    return { ...base, ...s, set: { ...base.set, ...s.set } }
  } catch {
    return base
  }
}

let state = load()
const subs = new Set<() => void>()

export const getState = () => state

function commit(s: State) {
  state = s
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* storage full or blocked: keep working in memory */
  }
  subs.forEach(f => f())
}

export function update(fn: (s: State) => void) {
  const s = JSON.parse(JSON.stringify(state)) as State
  fn(s)
  commit(s)
}

export const useStore = () =>
  useSyncExternalStore(
    cb => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    getState,
  )

export function bump(s: State, k: keyof Day, n = 1) {
  const d = (s.days[today()] ??= { xp: 0, n: 0, r: 0, g: 0, l: 0, s: 0 })
  d[k] += n
  if (k === 'xp') s.xp += n
}

export const dayOf = (s: State, date = today()): Day => s.days[date] ?? { xp: 0, n: 0, r: 0, g: 0, l: 0, s: 0 }

/** A day counts as a study day from this much XP (about one short session). */
export const DAY_XP = 30

/** Consecutive study days; today not yet studied does not break the streak. */
export function streak(s: State): number {
  let c = 0
  const d = new Date()
  const on = () => (s.days[today(d)]?.xp ?? 0) >= DAY_XP
  if (!on()) d.setDate(d.getDate() - 1)
  while (on()) {
    c++
    d.setDate(d.getDate() - 1)
  }
  return c
}

export type Quality = 'again' | 'hard' | 'good'

/**
 * Spaced repetition (SM-2 style).
 * A new card comes back the same day (about five hours later), then after 1, 3 and 7 days, then interval × ease.
 * 'good' moves it up a stage, 'hard' repeats the current interval, 'again' drops a stage and brings it back tomorrow.
 */
export function grade(s: State, id: string, q: Quality, now = Date.now()) {
  const c = s.cards[id] ?? { st: 0, due: 0, iv: 0, ease: 2.5, ok: 0, bad: 0 }
  const isNew = c.st === 0
  if (isNew) {
    c.st = 1
    c.iv = 0
    if (q === 'again') c.bad++
    else c.ok++
  } else if (q === 'good') {
    c.ok++
    if (c.iv === 0) c.iv = 1
    else {
      c.st = Math.min(c.st + 1, 9)
      c.iv = c.st === 2 ? 3 : c.st === 3 ? 7 : Math.round(Math.max(c.iv, 7) * c.ease)
    }
  } else if (q === 'hard') {
    c.ok++
    c.iv = Math.max(1, c.iv)
  } else {
    c.bad++
    c.ease = Math.max(1.3, c.ease - 0.2)
    c.st = Math.max(1, c.st - 1)
    c.iv = 1
  }
  c.due = c.iv === 0 ? now + 5 * 36e5 : startOfDay(now) + c.iv * DAY
  s.cards[id] = c
  bump(s, isNew ? 'n' : 'r')
}

/** The learner proved they already know this card: skip the beginner stages and check again in a week. */
export function gradeKnown(s: State, id: string, now = Date.now()) {
  s.cards[id] = { st: 3, due: startOfDay(now) + 7 * DAY, iv: 7, ease: 2.5, ok: 1, bad: 0 }
  bump(s, 'n')
}

/** Interview answers are spaced too: unsure → tomorrow, so-so → 3 days, confident → a week. */
export function rateInterview(s: State, id: string, rating: number, now = Date.now()) {
  s.iv[id] = rating
  s.ivDue[id] = startOfDay(now) + (rating >= 3 ? 7 : rating === 2 ? 3 : 1) * DAY
}

export const level = (xp: number) => Math.floor(Math.sqrt(xp / 60)) + 1
export const levelFloor = (lv: number) => (lv - 1) ** 2 * 60

export function exportData(): string {
  return JSON.stringify(state)
}

export function importData(json: string): boolean {
  try {
    const s = JSON.parse(json) as State
    if (s.v !== 1 || typeof s.cards !== 'object') return false
    const base = fresh()
    commit({ ...base, ...s, set: { ...base.set, ...s.set } })
    return true
  } catch {
    return false
  }
}

export function resetAll() {
  commit(fresh())
}
