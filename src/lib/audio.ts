import { useSyncExternalStore } from 'react'
import { audioKey, autoG, clean, type G } from './hash.ts'
import { getState } from './store.ts'

let keys = new Set<string>()
const el = typeof Audio !== 'undefined' ? new Audio() : null
let token = 0

/** Load the list of pre-recorded neural voice clips. Missing clips fall back to the browser voice. */
export async function initAudio() {
  try {
    const r = await fetch('audio/manifest.json')
    if (r.ok) keys = new Set((await r.json()) as string[])
  } catch {
    /* no recorded audio available: browser speech synthesis is used */
  }
}

// iOS Safari only lets audio start from a tap. The first tap anywhere plays a moment of silence on the shared
// player, which unlocks it for the automatic playback that follows (new word, next dialogue line).
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='
if (el && typeof window !== 'undefined') {
  const unlock = () => {
    window.removeEventListener('pointerdown', unlock, true)
    if (!el.src) {
      el.src = SILENCE
      el.play().catch(() => undefined)
    }
  }
  window.addEventListener('pointerdown', unlock, true)
}

// What is playing right now (the text, or a recording's URL), so every play button can show a stop state.
let now: string | null = null
const subs = new Set<() => void>()
const setNow = (k: string | null) => {
  if (now === k) return
  now = k
  subs.forEach(f => f())
}

export const useNowPlaying = () =>
  useSyncExternalStore(
    cb => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => now,
  )

export function stopAudio() {
  token++
  el?.pause()
  if ('speechSynthesis' in window) speechSynthesis.cancel()
  setNow(null)
}

/** Play a recording (the learner's own voice) through the same player, so it can be stopped the same way. */
export function playUrl(url: string) {
  stopAudio()
  if (!el) return
  const my = token
  const done = () => {
    if (my === token) setNow(null)
  }
  el.src = url
  el.defaultPlaybackRate = 1
  el.playbackRate = 1
  el.onended = done
  el.onerror = done
  setNow(url)
  el.play().catch(done)
}

/** In dialogues: 'me' is the learner's own role, 'other' the person they talk to. */
export type Who = 'me' | 'other'

/** Picks the voice from the learner's preference; in dialogues the two roles always get different voices. */
function voiceOf(text: string, who?: Who): G {
  const pref = getState().set.voice
  if (!who) return pref === 'mix' ? autoG(text) : pref
  const me: G = pref === 'mix' ? 'f' : pref
  return who === 'me' ? me : me === 'f' ? 'm' : 'f'
}

/** Speak German text. Resolves when playback finishes; never resolves if it was interrupted. */
export function speak(text: string, who?: Who): Promise<void> {
  stopAudio()
  const my = token
  const t = clean(text)
  const rate = getState().set.slow ? 0.75 : 1
  return new Promise(res => {
    const done = () => {
      if (my !== token) return
      setNow(null)
      res()
    }
    setNow(t)
    const k = audioKey(t, voiceOf(t, who))
    const browserVoice = () => {
      if (my !== token) return
      if (!('speechSynthesis' in window)) return done()
      const u = new SpeechSynthesisUtterance(t)
      u.lang = 'de-DE'
      u.rate = rate * 0.95
      u.onend = done
      u.onerror = done
      speechSynthesis.speak(u)
    }
    if (el && keys.has(k)) {
      el.src = `audio/${k}.mp3`
      el.defaultPlaybackRate = rate
      el.playbackRate = rate
      el.onended = done
      // A clip that cannot be loaded (offline and not saved yet) falls back to the browser voice.
      el.onerror = browserVoice
      el.play().catch(done)
    } else browserVoice()
  })
}

let ctx: AudioContext | undefined

export function sfx(ok: boolean) {
  try {
    ctx ??= new AudioContext()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.connect(g)
    g.connect(ctx.destination)
    const t = ctx.currentTime
    o.type = ok ? 'sine' : 'triangle'
    o.frequency.setValueAtTime(ok ? 660 : 190, t)
    if (ok) o.frequency.setValueAtTime(880, t + 0.09)
    g.gain.setValueAtTime(0.07, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28)
    o.start(t)
    o.stop(t + 0.3)
  } catch {
    /* sound effects are optional */
  }
}
