// Collects every German text the app can speak and writes .audio-list.json for scripts/tts.py.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dialogues, docs, grammar, interview, strategy, units } from '../src/content/index.ts'
import { audioKey, clean, drillSpeech, voiceFor, type G } from '../src/lib/hash.ts'
import { personalize, type Person } from '../src/lib/personal.ts'

const items = new Map<string, { k: string; t: string; v: string }>()
// Every text is recorded in both voices, so the learner can choose male, female or mixed in the settings.
const add = (text: string | null | undefined) => {
  if (!text) return
  const t = clean(text)
  for (const g of ['f', 'm'] as G[]) {
    const k = audioKey(t, g)
    items.set(k, { k, t, v: voiceFor(t, g) })
  }
}

function collect() {
  for (const u of units)
    for (const c of u.cards) {
      add(c.de)
      add(c.ex)
    }
  for (const g of grammar) {
    g.rules.forEach(r => add(r.de))
    g.drills.forEach(d => add(drillSpeech(d.q, d.opts[d.a])))
  }
  for (const d of dialogues) d.lines.forEach(l => add(l.de))
  for (const d of docs)
    for (const s of d.sections) {
      add(s.orig)
      add(s.simple)
      s.words.forEach(w => add(w[0]))
    }
  for (const q of interview) {
    add(q.q)
    add(q.a)
  }
  strategy.forEach(s => add(s.de))
}

collect()
// Optional personal.json ({ "title": "Herr", "first": "...", "last": "..." }): record the sentences with the learner's name too.
if (existsSync('personal.json')) {
  personalize([units, dialogues, docs, interview], JSON.parse(readFileSync('personal.json', 'utf8')) as Person)
  collect()
}

writeFileSync('.audio-list.json', JSON.stringify([...items.values()]))
const chars = [...items.values()].reduce((n, i) => n + i.t.length, 0)
console.log(`${items.size} clips, ${chars} characters`)
