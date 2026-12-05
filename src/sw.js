// Service worker: makes the app installable and usable offline.
// The file list and the version below are filled in at build time (see vite.config.ts).
const SHELL = 'shell-__VERSION__'
const AUDIO = 'audio-v1'
const ASSETS = __ASSETS__

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('shell-') && k !== SHELL).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

// Audio clips: served from the device once heard or downloaded. Safari asks for media in byte ranges,
// so a cached clip has to be answered with a matching 206 slice.
async function audio(request) {
  const cache = await caches.open(AUDIO)
  let res = await cache.match(request.url, { ignoreVary: true })
  if (!res) {
    res = await fetch(request.url)
    if (!res.ok) return res
    await cache.put(request.url, res.clone())
  }
  const range = request.headers.get('range')
  if (!range) return res
  const buf = await res.arrayBuffer()
  const m = /bytes=(\d*)-(\d*)/.exec(range)
  if (!m) return new Response(buf, { headers: { 'Content-Type': 'audio/mpeg' } })
  let start = m[1] ? Number(m[1]) : 0
  let end = m[2] ? Number(m[2]) : buf.byteLength - 1
  if (!m[1] && m[2]) {
    start = Math.max(0, buf.byteLength - Number(m[2]))
    end = buf.byteLength - 1
  }
  end = Math.min(end, buf.byteLength - 1)
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  })
}

// The page itself: try the network first so updates arrive, fall back to the saved copy when offline.
async function page(request) {
  const cache = await caches.open(SHELL)
  try {
    const res = await fetch(request)
    if (res.ok) await cache.put('index.html', res.clone())
    return res
  } catch {
    return (await cache.match('index.html', { ignoreVary: true })) ?? Response.error()
  }
}

// Everything else from the app: saved copy first, network as a fallback.
// ignoreVary matters: scripts are requested with an Origin header, the saved copies were fetched without one.
async function asset(request) {
  const cache = await caches.open(SHELL)
  return (await cache.match(request, { ignoreSearch: true, ignoreVary: true })) ?? fetch(request)
}

self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  // Podcasts, radio and other sites are not touched: they need the internet.
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (url.pathname.endsWith('.mp3') && url.pathname.includes('/audio/')) event.respondWith(audio(request))
  else if (request.mode === 'navigate') event.respondWith(page(request))
  else event.respondWith(asset(request))
})
