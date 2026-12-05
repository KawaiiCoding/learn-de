import { useEffect, useRef, useState } from 'react'
import { IconBell, IconBulb, IconCalendar, IconChevronRight, IconCloudDownload, IconDeviceMobile, IconDownload, IconRoute, IconTrash, IconUpload } from '@tabler/icons-react'
import { chapters } from '../content/index.ts'
import { chapterProgress, currentChapter } from '../lib/journey.ts'
import { speak } from '../lib/audio.ts'
import { downloadAllAudio, offlineStatus, offlineSupported } from '../lib/offline.ts'
import { askNotify, makeIcs, notifySupported } from '../lib/remind.ts'
import { plan } from '../lib/session.ts'
import { asrAvailable } from '../lib/speech.ts'
import { exportData, importData, resetAll, streak, today, update, useStore } from '../lib/store.ts'
import { Bar, go, Top } from '../ui.tsx'

const PLANS = [
  { days: 14, label: '2 Wochen' },
  { days: 30, label: '1 Monat' },
  { days: 60, label: '2 Monate' },
  { days: 90, label: '3 Monate' },
  { days: 180, label: '6 Monate' },
]

/** Install hint and the download that makes every audio clip available without internet. */
function OfflineCard() {
  const [st, setSt] = useState<{ saved: number; total: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const stop = useRef<AbortController | null>(null)
  const installed = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)

  useEffect(() => {
    if (offlineSupported()) offlineStatus().then(setSt, () => undefined)
    return () => stop.current?.abort()
  }, [])

  if (!offlineSupported()) return null
  const complete = !!st && st.saved >= st.total

  const start = async () => {
    stop.current = new AbortController()
    setBusy(true)
    setFailed(false)
    try {
      await downloadAllAudio((saved, total) => setSt({ saved, total }), stop.current.signal)
    } catch {
      if (!stop.current.signal.aborted) setFailed(true)
    }
    setBusy(false)
  }

  return (
    <section className="card">
      <h3>
        <IconDeviceMobile size={18} /> App & Offline
      </h3>
      {!installed && (
        <p className="small">{ios ? 'Install: tap the Share button in Safari, then “Zum Home-Bildschirm”.' : 'Install: open the browser menu and choose “App installieren” or “Zum Startbildschirm hinzufügen”.'}</p>
      )}
      <p className="muted small">The app itself works without internet once it has been opened. Audio is saved as you hear it; download everything to have every clip offline. Podcasts and radio always need internet.</p>
      {st && (
        <>
          <Bar v={st.saved / st.total} tone="ok" />
          <p className="small">{complete ? 'All audio is saved on this device.' : `${st.saved} von ${st.total} Audios gespeichert`}</p>
        </>
      )}
      {!complete &&
        (busy ? (
          <button className="btn ghost wide" onClick={() => stop.current?.abort()}>
            Anhalten
          </button>
        ) : (
          <button className="btn primary wide" onClick={() => void start()}>
            <IconCloudDownload size={20} /> Alle Audios herunterladen (ca. 71 MB)
          </button>
        ))}
      {failed && <p className="hint">The download was interrupted. Tap again to continue where it stopped.</p>}
    </section>
  )
}

/** The learner's name replaces the sample names in letters, dialogues and model answers. */
function NameCard() {
  const s = useStore()
  const [p, setP] = useState(s.set.person)
  const changed = JSON.stringify(p) !== JSON.stringify(s.set.person)
  return (
    <section className="card">
      <h3>Mein Name</h3>
      <p className="muted small">Used in sample letters, dialogues and answers, so you practise the sentences you will really say.</p>
      <div className="row wrap">
        {(['Herr', 'Frau'] as const).map(t => (
          <button key={t} className={p.title === t ? 'chip on' : 'chip'} onClick={() => setP({ ...p, title: t })}>
            {t}
          </button>
        ))}
      </div>
      <input className="field" placeholder="Vorname" value={p.first} onChange={e => setP({ ...p, first: e.target.value })} />
      <input className="field" placeholder="Nachname" value={p.last} onChange={e => setP({ ...p, last: e.target.value })} />
      {changed && (
        <button
          className="btn primary wide"
          onClick={() => {
            update(st => void (st.set.person = { ...p, first: p.first.trim(), last: p.last.trim() }))
            // The content is personalised once at start, so reload to apply the new name everywhere.
            location.reload()
          }}
        >
          Speichern
        </button>
      )}
      {s.set.person.last && <p className="muted small">Sentences with your name use the browser voice until they are recorded. See the README, section "Your name in the audio".</p>}
    </section>
  )
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

export function Me() {
  const s = useStore()
  const p = plan(s)
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const week = Array.from({ length: 7 }, (_, n) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - n))
    return { key: today(d), day: d.toLocaleDateString('de-DE', { weekday: 'short' }), xp: s.days[today(d)]?.xp ?? 0 }
  })
  const max = Math.max(50, ...week.map(w => w.xp))

  return (
    <div className="page">
      <Top title="Profil & Plan" back="/" />

      <div className="stat-row">
        <div className="stat">
          <b>
            {chapters.filter(c => chapterProgress(s, c) >= 1).length}/{chapters.length}
          </b>
          <span>Kapitel geschafft</span>
        </div>
        <div className="stat">
          <b>{p.strong}</b>
          <span>Karten sicher</span>
        </div>
        <div className="stat">
          <b>{streak(s)}</b>
          <span>Lerntage in Folge</span>
        </div>
      </div>

      <button className="item" onClick={() => go('/weg')}>
        <IconRoute size={22} />
        <span className="grow">
          <b>Mein Weg</b>
          <span className="muted small block">
            Kapitel {currentChapter(s).n}: {currentChapter(s).title}
          </span>
        </span>
        <IconChevronRight size={18} className="muted" />
      </button>

      <section className="card">
        <h3>Diese Woche</h3>
        <div className="chart">
          {week.map(w => (
            <div key={w.key} className="col">
              <i style={{ height: `${Math.round((w.xp / max) * 100)}%` }} className={w.xp ? 'on' : ''} />
              <span>{w.day}</span>
            </div>
          ))}
        </div>
      </section>

      <OfflineCard />

      <NameCard />

      <section className="card">
        <h3>
          <IconCalendar size={18} /> Mein Plan
        </h3>
        <p className="muted small">How long do you give yourself? The app spreads the new cards over that time and tells you each day how many are due.</p>
        <div className="row wrap">
          {PLANS.map(x => (
            <button key={x.days} className={s.set.planDays === x.days ? 'chip on' : 'chip'} onClick={() => update(st => void (st.set.planDays = x.days))}>
              {x.label}
            </button>
          ))}
        </div>
        <p className="small">
          Tag {p.day} von {s.set.planDays} · heute {p.newTarget} neue Karten · {p.unseen} noch offen
        </p>
        <button className="link small" onClick={() => update(st => void (st.set.planStart = today()))}>
          Plan heute neu starten
        </button>
      </section>

      <section className="card">
        <h3>
          <IconBell size={18} /> Lernzeiten & Erinnerung
        </h3>
        <p className="muted small">
          Two short sessions beat one long one. Learn new material when you are fresh, and review in the evening: sleep soon after study helps memory. Pick times you can keep every day.
        </p>
        {s.set.times.map((t, n) => (
          <label key={n} className="row between field-row">
            <span>{n === 0 ? 'Neues lernen' : 'Wiederholen'}</span>
            <input type="time" value={t} onChange={e => update(st => void (st.set.times[n] = e.target.value || t))} />
          </label>
        ))}
        <label className="field-row block">
          <span className="small">Mein Wenn-dann-Plan (a fixed cue makes it a habit)</span>
          <input className="field" placeholder="Wenn ich meinen Kaffee gemacht habe, dann lerne ich 15 Minuten." value={s.set.when} onChange={e => update(st => void (st.set.when = e.target.value))} />
        </label>
        <button className="btn ghost wide" onClick={() => download('deutsch-lernen.ics', makeIcs(s.set.times, p.left), 'text/calendar')}>
          <IconCalendar size={20} /> In den Kalender eintragen
        </button>
        <p className="muted small">Adds a daily event with an alarm for each time to your phone calendar. This is the reminder that always arrives, even when the app is closed.</p>
        {notifySupported() && (
          <label className="row between field-row">
            <span>Browser-Benachrichtigung (while the app is open)</span>
            <input
              type="checkbox"
              checked={s.set.notify}
              onChange={async e => {
                const on = e.target.checked && (await askNotify())
                update(st => void (st.set.notify = on))
                if (e.target.checked && !on) setMsg('Notifications are blocked in the browser settings.')
              }}
            />
          </label>
        )}
      </section>

      <section className="card">
        <h3>Einstellungen</h3>
        <div className="field-row block">
          <span>
            Stimme
            <span className="muted small block">Pick the voice closest to your own to imitate it. In dialogues your role uses this voice.</span>
          </span>
          <div className="row wrap">
            {(
              [
                ['m', 'Männlich'],
                ['f', 'Weiblich'],
                ['mix', 'Gemischt'],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                className={s.set.voice === v ? 'chip on' : 'chip'}
                onClick={() => {
                  update(st => void (st.set.voice = v))
                  void speak('Ich möchte gern einen Termin vereinbaren.')
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <label className="row between field-row">
          <span>
            Alle Kapitel freischalten
            <span className="muted small block">Chapters normally open one by one, so each builds on the last. Switch this on to open everything.</span>
          </span>
          <input type="checkbox" checked={s.set.unlockAll} onChange={e => update(st => void (st.set.unlockAll = e.target.checked))} />
        </label>
        <label className="row between field-row">
          <span>Langsame Audio-Wiedergabe (0,75×)</span>
          <input type="checkbox" checked={s.set.slow} onChange={e => update(st => void (st.set.slow = e.target.checked))} />
        </label>
        {asrAvailable() && (
          <label className="row between field-row">
            <span>
              Spracherkennung beim Sprechen
              <span className="muted small block">Shows what the browser understood. Your browser sends the audio to its speech service.</span>
            </span>
            <input type="checkbox" checked={s.set.asr} onChange={e => update(st => void (st.set.asr = e.target.checked))} />
          </label>
        )}
        <div className="row between field-row">
          <span>Design</span>
          <div className="row">
            {(['auto', 'light', 'dark'] as const).map(t => (
              <button key={t} className={s.set.theme === t ? 'chip on' : 'chip'} onClick={() => update(st => void (st.set.theme = t))}>
                {t === 'auto' ? 'Auto' : t === 'light' ? 'Hell' : 'Dunkel'}
              </button>
            ))}
          </div>
        </div>
      </section>

      <button
        className="item"
        onClick={() => {
          update(st => void (st.set.toured = false))
          go('/')
        }}
      >
        <IconRoute size={22} />
        <span className="grow">
          <b>Rundgang noch einmal zeigen</b>
          <span className="muted small block">The short tour of the home screen</span>
        </span>
        <IconChevronRight size={18} className="muted" />
      </button>

      <button className="item" onClick={() => go('/method')}>
        <IconBulb size={22} />
        <span className="grow">
          <b>Wie diese App wirkt</b>
          <span className="muted small block">The learning science behind each feature</span>
        </span>
        <IconChevronRight size={18} className="muted" />
      </button>

      <section className="card">
        <h3>Meine Daten</h3>
        <p className="muted small">Your progress is stored only on this device. Export it to move to another phone.</p>
        <div className="row wrap">
          <button className="btn ghost" onClick={() => download(`angekommen-${today()}.json`, exportData(), 'application/json')}>
            <IconDownload size={18} /> Export
          </button>
          <button className="btn ghost" onClick={() => file.current?.click()}>
            <IconUpload size={18} /> Import
          </button>
          <button
            className="btn ghost danger"
            onClick={() => {
              if (confirm('Wirklich den ganzen Fortschritt löschen?')) resetAll()
            }}
          >
            <IconTrash size={18} /> Zurücksetzen
          </button>
        </div>
        <input
          ref={file}
          type="file"
          accept="application/json"
          hidden
          onChange={async e => {
            const f = e.target.files?.[0]
            if (f) setMsg(importData(await f.text()) ? 'Import erfolgreich.' : 'This file is not a valid export.')
            e.target.value = ''
          }}
        />
        {msg && <p className="hint">{msg}</p>}
      </section>
    </div>
  )
}

const METHOD: { h: string; t: string }[] = [
  { h: 'Spaced repetition', t: 'Each card comes back just before you would forget it: after 1, 3 and 7 days, then at growing intervals. A mistake brings it back tomorrow. This is the best-supported way to move words into long-term memory.' },
  { h: 'Retrieval instead of re-reading', t: 'Every exercise makes you pull the answer out of memory. Recalling is what strengthens memory; looking at a list mostly feels productive.' },
  { h: 'Rising difficulty', t: 'A card climbs a ladder: recognise it, understand it by ear, recall it, use it in a sentence, build the sentence, then say it freely. Effort that is hard but manageable produces the most durable learning.' },
  { h: 'Speaking from day one', t: 'New words are repeated aloud, sentences are recorded and compared with a native voice, and dialogues put you in the role. Fluency comes from producing speech, not from knowing words.' },
  { h: 'Two voices', t: 'Audio alternates between a female and a male speaker. Hearing the same word from different voices helps you understand real people, not one recording.' },
  { h: 'Words in context', t: 'Every word comes with a sentence from the situation where you will need it: the office, the doctor, work. Meaning attached to a situation is recalled faster in that situation.' },
  { h: 'Rules explained, then drilled', t: 'Adults learn grammar fastest when a rule is stated clearly and practised straight away with feedback. Each grammar lesson is one rule family, with the reason shown after every answer.' },
  { h: 'Mixed practice', t: 'Reviews from different units are mixed into each session. It feels harder than practising one topic in a block, and it leads to better recall later.' },
  { h: 'A plan with an end', t: 'You set the duration; the app turns it into a daily target. A clear, near goal and visible progress keep effort up, especially close to the finish.' },
  { h: 'Chapters that unlock', t: 'Each chapter ends in something you can really do, and the next opens when you are most of the way through. Progress you can see toward a real ability motivates longer than points do. A missed day costs nothing: just start again.' },
  { h: 'Fixed time and cue', t: 'Tying study to a fixed moment ("after my coffee") is one of the most reliable ways to build a habit. Short sessions spread over the day beat one long session, and a review in the evening benefits from sleep.' },
  { h: 'Honest limits', t: 'No app makes a language effortless, and nothing here is tuned to a particular age or sex: the principles above hold for adult learners in general. What decides the result is daily use, speaking aloud, and real German around you.' },
]

export function Method() {
  return (
    <div className="page">
      <Top title="Wie diese App wirkt" back="/me" />
      {METHOD.map(m => (
        <div key={m.h} className="card">
          <b>{m.h}</b>
          <p className="muted small">{m.t}</p>
        </div>
      ))}
    </div>
  )
}
