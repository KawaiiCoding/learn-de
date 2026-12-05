export type Track = 'einb' | 'basis' | 'alltag'

export interface Card {
  id: string
  de: string
  en: string
  /** Example sentence; the target word is wrapped in *asterisks* for cloze exercises. */
  ex?: string
  exEn?: string
  pl?: string
}

export type Row = [de: string, en: string, ex?: string, exEn?: string, pl?: string]

export interface Unit {
  id: string
  track: Track
  icon: string
  title: string
  en: string
  desc: string
  cards: Card[]
}

export interface Line {
  who: 'A' | 'B'
  de: string
  en: string
}

export interface Dialogue {
  id: string
  track: Track
  icon: string
  title: string
  en: string
  scene: string
  a: string
  b: string
  lines: Line[]
}

export interface Check {
  q: string
  opts: string[]
  a: number
}

export interface Section {
  id: string
  h: string
  orig: string
  simple?: string
  en: string
  words: [string, string][]
  check?: Check
}

export interface Doc {
  id: string
  kind: 'amt' | 'text'
  level: 'A1' | 'A2' | 'B1' | 'B2'
  icon: string
  title: string
  en: string
  source?: string
  url?: string
  sections: Section[]
}

export interface IvQ {
  id: string
  cat: string
  q: string
  en: string
  /** Model answer; parts in {braces} are examples to replace with your own true details. */
  a: string
  aEn: string
  tip: string
}

export interface Rule {
  t: string
  de: string
  en: string
}

export interface Drill {
  /** Sentence with ___ for the gap. */
  q: string
  opts: string[]
  a: number
  why: string
}

export interface GramLesson {
  id: string
  level: 'A1' | 'A2' | 'B1'
  icon: string
  title: string
  en: string
  intro: string
  rules: Rule[]
  drills: Drill[]
}

export interface Media {
  title: string
  kind: 'Radio' | 'Podcast' | 'Video' | 'Nachrichten' | 'Kurs' | 'Test'
  level: 1 | 2 | 3
  url: string
  desc: string
  /** Live radio stream, playable in the app. */
  stream?: string
  /** Podcast RSS feed (CORS-enabled), so episodes can be listed and played in the app. */
  feed?: string
}
