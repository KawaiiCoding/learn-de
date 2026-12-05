import type { ReactNode } from 'react'
import {
  IconArrowLeft,
  IconArrowsSplit,
  IconBinaryTree,
  IconBriefcase,
  IconBuilding,
  IconBuildingBank,
  IconCalendar,
  IconCertificate,
  IconCoffee,
  IconConfetti,
  IconDeviceMobile,
  IconFileText,
  IconHeartHandshake,
  IconHistory,
  IconHome,
  IconLink,
  IconListNumbers,
  IconLock,
  IconMagnet,
  IconMail,
  IconMailbox,
  IconMapPin,
  IconMessages,
  IconMicrophone,
  IconMoodSmile,
  IconPalette,
  IconPhone,
  IconPlayerPlay,
  IconPlayerStop,
  IconPuzzle,
  IconRoute,
  IconScale,
  IconSignature,
  IconStethoscope,
  IconTarget,
  IconThermometer,
  IconTool,
  IconTrafficLights,
  IconVolume,
  IconWall,
  IconWriting,
  type Icon as TablerIcon,
} from '@tabler/icons-react'
import { speak, stopAudio, useNowPlaying, type Who } from './lib/audio.ts'
import { clean } from './lib/hash.ts'
import { asrAvailable, type useRecorder } from './lib/speech.ts'
import { update, useStore } from './lib/store.ts'
import { norm } from './lib/text.ts'

const ICONS: Record<string, TablerIcon> = {
  bank: IconBuildingBank,
  file: IconFileText,
  certificate: IconCertificate,
  scale: IconScale,
  handshake: IconHeartHandshake,
  signature: IconSignature,
  puzzle: IconPuzzle,
  messages: IconMessages,
  link: IconLink,
  split: IconArrowsSplit,
  tree: IconBinaryTree,
  lock: IconLock,
  coffee: IconCoffee,
  phone: IconPhone,
  stethoscope: IconStethoscope,
  tool: IconTool,
  briefcase: IconBriefcase,
  mobile: IconDeviceMobile,
  home: IconHome,
  mail: IconMail,
  mailbox: IconMailbox,
  writing: IconWriting,
  confetti: IconConfetti,
  list: IconListNumbers,
  palette: IconPalette,
  target: IconTarget,
  pin: IconMapPin,
  history: IconHistory,
  traffic: IconTrafficLights,
  magnet: IconMagnet,
  smile: IconMoodSmile,
  building: IconBuilding,
  wall: IconWall,
  route: IconRoute,
  calendar: IconCalendar,
  thermometer: IconThermometer,
}

/** Content refers to icons by name; this resolves the name to a Tabler icon. */
export function Glyph({ name, size = 22 }: { name: string; size?: number }) {
  const C = ICONS[name] ?? IconFileText
  return <C size={size} stroke={1.8} />
}

export const go = (path: string) => {
  location.hash = path
}

export function Top({ title, back, right }: { title: string; back?: string; right?: ReactNode }) {
  return (
    <header className="top">
      {back !== undefined && (
        <button className="icon-btn" aria-label="Zurück" onClick={() => go(back)}>
          <IconArrowLeft size={22} />
        </button>
      )}
      <h1>{title}</h1>
      <div className="top-right">{right}</div>
    </header>
  )
}

/** Plays German audio; while it is playing, the same button stops it. */
export function Play({ text, g, big, label }: { text: string; g?: Who; big?: boolean; label?: string }) {
  const on = useNowPlaying() === clean(text)
  const size = big ? 30 : 18
  return (
    <button
      className={(big ? 'play big' : label ? 'play labeled' : 'play') + (on ? ' on' : '')}
      aria-label={on ? 'Stopp' : (label ?? 'Anhören')}
      onClick={e => {
        e.stopPropagation()
        if (on) stopAudio()
        else void speak(text, g)
      }}
    >
      {on ? <IconPlayerStop size={size} /> : <IconVolume size={size} />}
      {label && <span>{on ? 'Stopp' : label}</span>}
    </button>
  )
}

export function Bar({ v, tone }: { v: number; tone?: 'ok' | 'gold' }) {
  return (
    <div className="bar">
      <i className={tone} style={{ width: `${Math.round(Math.min(1, Math.max(0, v)) * 100)}%` }} />
    </div>
  )
}

export function Ring({ v, children }: { v: number; children?: ReactNode }) {
  const r = 34
  const c = 2 * Math.PI * r
  return (
    <div className="ring">
      <svg viewBox="0 0 80 80" width="84" height="84">
        <circle cx="40" cy="40" r={r} className="ring-bg" />
        <circle cx="40" cy="40" r={r} className="ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, v))} />
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  )
}

/** Record yourself, then compare with the model voice. */
export function Recorder({ rec, model, g }: { rec: ReturnType<typeof useRecorder>; model?: string; g?: Who }) {
  const now = useNowPlaying()
  const mine = !!rec.url && now === rec.url
  const modelOn = !!model && now === clean(model)
  return (
    <div className="rec">
      {rec.st === 'rec' ? (
        <button className="btn rec-on" onClick={rec.stop}>
          <IconPlayerStop size={20} /> Stopp
        </button>
      ) : (
        <button className="btn ghost" onClick={() => void rec.start()}>
          <IconMicrophone size={20} /> {rec.st === 'done' ? 'Noch einmal' : 'Aufnehmen'}
        </button>
      )}
      {rec.st === 'done' && (
        <button className="btn ghost" onClick={mine ? stopAudio : rec.play}>
          {mine ? <IconPlayerStop size={20} /> : <IconPlayerPlay size={20} />} Ich
        </button>
      )}
      {rec.st === 'done' && model && (
        <button className="btn ghost" onClick={() => (modelOn ? stopAudio() : void speak(model, g))}>
          {modelOn ? <IconPlayerStop size={20} /> : <IconVolume size={20} />} Vorbild
        </button>
      )}
      {rec.st === 'err' && <p className="hint">Microphone not available. Allow microphone access in the browser, or just speak aloud.</p>}
    </div>
  )
}

/** Renders text with *cloze* and {personal} markers as highlights. */
export function Marked({ text }: { text: string }) {
  const parts = text.split(/(\*[^*]+\*|\{[^}]+\})/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('*') ? <b key={i}>{p.slice(1, -1)}</b> : p.startsWith('{') ? <mark key={i}>{p.slice(1, -1)}</mark> : <span key={i}>{p}</span>,
      )}
    </>
  )
}

/**
 * Word-by-word feedback after speaking: words the speech recogniser did not catch are highlighted.
 * Tap a highlighted word to hear it. Needs speech recognition switched on.
 */
export function HeardCheck({ target, rec }: { target: string; rec: ReturnType<typeof useRecorder> }) {
  const on = useStore().set.asr
  if (!asrAvailable()) return null
  if (!on)
    return (
      <button className="link small" onClick={() => update(s => void (s.set.asr = true))}>
        Turn on speech recognition for word-by-word feedback
      </button>
    )
  if (rec.st !== 'done') return null
  if (!rec.heard) return <p className="hint">Nothing was recognised. Speak a little louder and closer to the microphone.</p>
  const heard = new Set(norm(rec.heard).split(' '))
  const words = clean(target).split(' ')
  const missed = words.filter(w => norm(w) && !heard.has(norm(w))).length
  return (
    <div className="heard">
      <p className="de">
        {words.map((w, n) =>
          norm(w) && !heard.has(norm(w)) ? (
            <button key={n} className="miss" onClick={() => void speak(w.replace(/[.,!?:;„“]/g, ''))}>
              {w}
            </button>
          ) : (
            <span key={n}>{w} </span>
          ),
        )}
      </p>
      <p className="hint">{missed === 0 ? 'Every word was understood.' : `${missed} ${missed === 1 ? 'word was' : 'words were'} not understood. Tap to hear, then try again.`}</p>
    </div>
  )
}
