import { useState } from 'react'
import { IconExternalLink, IconList, IconPlayerPlay, IconX } from '@tabler/icons-react'
import { media } from '../content/index.ts'
import { stopAudio } from '../lib/audio.ts'
import { listeningLevel } from '../lib/session.ts'
import { useStore } from '../lib/store.ts'
import type { Media } from '../lib/types.ts'
import { Top } from '../ui.tsx'
import { PathHint } from './Next.tsx'

const LEVELS = { 1: 'Einstieg', 2: 'Mittel', 3: 'Fortgeschritten' } as const

interface Episode {
  title: string
  url: string
  date: string
}

interface Feed {
  state: 'loading' | 'ready' | 'error'
  episodes: Episode[]
}

async function loadFeed(url: string): Promise<Episode[]> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(String(res.status))
  const xml = new DOMParser().parseFromString(await res.text(), 'text/xml')
  return [...xml.querySelectorAll('item')]
    .map(item => {
      const when = new Date(item.querySelector('pubDate')?.textContent ?? '')
      return {
        title: item.querySelector('title')?.textContent?.trim() ?? 'Folge',
        url: item.querySelector('enclosure')?.getAttribute('url') ?? '',
        date: isNaN(when.getTime()) ? '' : when.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }),
      }
    })
    .filter(e => e.url)
    .slice(0, 12)
}

export function Listen() {
  const s = useStore()
  const lv = listeningLevel(s)
  const [now, setNow] = useState<{ title: string; sub: string; url: string } | null>(null)
  const [feeds, setFeeds] = useState<Record<string, Feed>>({})
  const [open, setOpen] = useState<string | null>(null)

  const play = (title: string, sub: string, url: string) => {
    stopAudio()
    setNow({ title, sub, url })
  }

  const toggleFeed = (m: Media) => {
    if (open === m.title) return setOpen(null)
    setOpen(m.title)
    if (feeds[m.title]?.state === 'ready') return
    setFeeds(f => ({ ...f, [m.title]: { state: 'loading', episodes: [] } }))
    loadFeed(m.feed!)
      .then(episodes => setFeeds(f => ({ ...f, [m.title]: { state: episodes.length ? 'ready' : 'error', episodes } })))
      .catch(() => setFeeds(f => ({ ...f, [m.title]: { state: 'error', episodes: [] } })))
  }

  const item = (m: Media) => {
    const feed = feeds[m.title]
    return (
      <div key={m.title} className="card media">
        <span className="label">
          {m.kind} · {LEVELS[m.level]}
        </span>
        <b>{m.title}</b>
        <p className="muted small">{m.desc}</p>
        <div className="row wrap">
          {m.stream && (
            <button className="chip on" onClick={() => play(m.title, 'Live', m.stream!)}>
              <IconPlayerPlay size={14} /> Live hören
            </button>
          )}
          {m.feed && (
            <button className={open === m.title ? 'chip' : 'chip on'} onClick={() => toggleFeed(m)}>
              <IconList size={14} /> {open === m.title ? 'Folgen ausblenden' : 'Folgen anzeigen'}
            </button>
          )}
          <a className="chip" href={m.url} target="_blank" rel="noreferrer">
            <IconExternalLink size={14} /> {m.feed || m.stream ? 'Website' : 'Öffnen'}
          </a>
        </div>
        {open === m.title && feed && (
          <div className="episodes">
            {feed.state === 'loading' && <p className="muted small">Lädt …</p>}
            {feed.state === 'error' && <p className="muted small">The episodes could not be loaded right now. Use the website link instead.</p>}
            {feed.episodes.map(e => (
              <button key={e.url} className={now?.url === e.url ? 'episode on' : 'episode'} onClick={() => play(e.title, m.title, e.url)}>
                <IconPlayerPlay size={16} />
                <span className="grow small">{e.title}</span>
                <span className="muted small">{e.date}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  const group = (title: string, list: Media[]) =>
    list.length > 0 && (
      <section>
        <h3>{title}</h3>
        {list.map(item)}
      </section>
    )

  return (
    <div className="page">
      <Top title="Hören" />
      <PathHint here="/listen" />
      <p className="muted small">
        Real German, matched to your progress. Your level now: <b>{LEVELS[lv]}</b>. Pick something where you follow most of it.
      </p>

      {now && (
        <div className="player">
          <div className="row between">
            <div className="grow">
              <b className="small block">{now.title}</b>
              <span className="muted small">{now.sub}</span>
            </div>
            <button className="icon-btn" aria-label="Player schließen" onClick={() => setNow(null)}>
              <IconX size={20} />
            </button>
          </div>
          {/* Native controls give pause, seek and lock-screen control on every phone. */}
          <audio key={now.url} src={now.url} controls autoPlay preload="none" />
        </div>
      )}

      {group('Für dich jetzt', media.filter(m => m.level === lv))}
      {group('Leichter', media.filter(m => m.level < lv))}
      {group('Später', media.filter(m => m.level > lv))}
    </div>
  )
}
