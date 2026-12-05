import type { Card, Track, Unit } from '../lib/types.ts'
import { einb } from './einb.ts'
import { basis } from './basis.ts'
import { alltag } from './alltag.ts'
import { chapters } from './chapters.ts'

export { dialogues } from './dialogues.ts'
export { docs } from './docs.ts'
export { interview, strategy } from './interview.ts'
export { grammar } from './grammar.ts'
export { media } from './media.ts'

export { chapters } from './chapters.ts'

/** Learning order follows the chapters. */
const byId = new Map([...einb, ...basis, ...alltag].map(u => [u.id, u]))
export const units: Unit[] = chapters.flatMap(c => c.units.map(id => byId.get(id)!))

export const tracks: { id: Track; title: string; en: string }[] = [
  { id: 'einb', title: 'Einbürgerung', en: 'Office, Merkblatt, declaration and interview' },
  { id: 'basis', title: 'Fundament', en: 'Core words and prefix verbs' },
  { id: 'alltag', title: 'Alltag', en: 'Small talk, appointments, doctor, complaints, work' },
]

export const allCards: { card: Card; unit: Unit }[] = units.flatMap(unit => unit.cards.map(card => ({ card, unit })))
