// Offline support: registers the service worker and can save every audio clip on the device.

const AUDIO = 'audio-v1'

export const offlineSupported = () => 'serviceWorker' in navigator && 'caches' in window

export function registerServiceWorker() {
  // Only in the built app: during development a service worker would serve stale files.
  if (!import.meta.env.PROD || !offlineSupported()) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined)
  })
}

const clipUrl = (key: string) => new URL(`audio/${key}.mp3`, document.baseURI).href

async function clipKeys(): Promise<string[]> {
  const res = await fetch('audio/manifest.json')
  return (await res.json()) as string[]
}

/** How many of the clips are already on the device. */
export async function offlineStatus(): Promise<{ saved: number; total: number }> {
  const keys = await clipKeys()
  const have = new Set((await (await caches.open(AUDIO)).keys()).map(r => r.url))
  return { saved: keys.filter(k => have.has(clipUrl(k))).length, total: keys.length }
}

/** Saves every missing clip. Calls `progress` as it goes; stop it through the abort signal. */
export async function downloadAllAudio(progress: (saved: number, total: number) => void, signal: AbortSignal) {
  const keys = await clipKeys()
  const cache = await caches.open(AUDIO)
  const have = new Set((await cache.keys()).map(r => r.url))
  const todo = keys.filter(k => !have.has(clipUrl(k)))
  let saved = keys.length - todo.length
  progress(saved, keys.length)
  const worker = async () => {
    for (let key = todo.pop(); key && !signal.aborted; key = todo.pop()) {
      const url = clipUrl(key)
      const res = await fetch(url, { signal })
      if (res.ok) {
        await cache.put(url, res)
        progress(++saved, keys.length)
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
}
