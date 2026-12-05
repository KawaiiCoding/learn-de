// Puts the learner's own name into the content. Pure: used by the app at start and by the audio script.

export interface Person {
  title: 'Herr' | 'Frau'
  first: string
  last: string
}

/** The placeholder people in the content who stand for the learner. */
function swap(text: string, p: Person): string {
  const en = p.title === 'Herr' ? 'Mr' : 'Ms'
  let t = text
    .replace(/Sehr geehrter? (Herr|Frau) (Demir|Yilmaz)/g, `Sehr geehrte${p.title === 'Herr' ? 'r' : ''} ${p.title} ${p.last}`)
    .replace(/(Herr|Frau) (Demir|Yilmaz)/g, `${p.title} ${p.last}`)
    .replace(/(Mr|Ms) (Demir|Yilmaz)/g, `${en} ${p.last}`)
    .replace(/Ali Demir/g, `${p.first || 'Ali'} ${p.last}`)
    .replace(/Demir/g, p.last)
  if (p.title === 'Frau') t = t.replace('werden Sie deutscher Staatsbürger.', 'werden Sie deutsche Staatsbürgerin.').replace('Ich bin ein neuer Patient.', 'Ich bin eine neue Patientin.')
  return t
}

/** Rewrites every string in the given content objects in place. Object ids are left alone so progress keeps matching. */
export function personalize(content: unknown, p: Person | null) {
  if (!p?.last.trim()) return
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return
    const obj = node as Record<string, unknown>
    for (const key of Object.keys(obj)) {
      const v = obj[key]
      if (typeof v === 'string') {
        if (key !== 'id') obj[key] = swap(v, p)
      } else walk(v)
    }
  }
  walk(content)
}
