// Shared by the app (browser) and the audio generation script (Node). No DOM access here.

export function h53(str: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed
  let h2 = 0x41c6ce57 ^ seed
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

/** Strip the markup used in content (*cloze*, {personal part}) to get plain text. */
export const clean = (s: string) => s.replace(/[*{}]/g, '').replace(/\s+/g, ' ').trim()

export type G = 'f' | 'm'

export const VOICES = {
  f: { long: 'de-DE-SeraphinaMultilingualNeural', short: 'de-DE-KatjaNeural' },
  m: { long: 'de-DE-FlorianMultilingualNeural', short: 'de-DE-ConradNeural' },
} as const

/** Stable pseudo-random voice per text, so the learner hears both a female and a male speaker. */
export const autoG = (text: string): G => (h53(text).charCodeAt(0) % 2 ? 'f' : 'm')

/** The multilingual voices sound most natural on sentences; the classic ones are safer on single words. */
export function voiceFor(text: string, g: G): string {
  return text.split(' ').length >= 4 ? VOICES[g].long : VOICES[g].short
}

export function audioKey(text: string, g?: G): string {
  const t = clean(text)
  return h53(voiceFor(t, g ?? autoG(t)) + '|' + t)
}

/** The spoken form of a grammar drill with its gap filled, or null for meta questions that are not German sentences. */
export function drillSpeech(q: string, answer: string): string | null {
  if (q.includes('„') || q.startsWith('Was ist')) return null
  return q.replace('___', answer).replace(/\s*\([^)]*\)\s*$/, '')
}
