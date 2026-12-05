/** Normalise German for comparing typed or spoken answers: case, punctuation and ae/oe/ue/ss spellings. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function lev(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}

/** 'ok' = exact, 'typo' = one letter off on a longer answer, 'no' = wrong. */
export function compareTyped(input: string, target: string): 'ok' | 'typo' | 'no' {
  const a = norm(input)
  const b = norm(target)
  if (a === b) return 'ok'
  if (b.length > 5 && lev(a, b) <= 1) return 'typo'
  return 'no'
}

/** Share of the target's words that appear in what was heard (0..1). */
export function similarity(heard: string, target: string): number {
  const h = new Set(norm(heard).split(' '))
  const t = norm(target).split(' ').filter(Boolean)
  if (!t.length) return 0
  return t.filter(w => h.has(w)).length / t.length
}
