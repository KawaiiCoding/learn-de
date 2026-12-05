import { plan } from './session.ts'
import { dayOf, getState, today } from './store.ts'

const FIRED = 'learn-de-reminded'

export const notifySupported = () => typeof Notification !== 'undefined'

export async function askNotify(): Promise<boolean> {
  if (!notifySupported()) return false
  return (await Notification.requestPermission()) === 'granted'
}

/**
 * Browser reminders work while the app is open or installed and running in the background.
 * For reminders that always arrive, the calendar file below is the reliable route.
 */
export function startReminders() {
  const tick = () => {
    const s = getState()
    if (!s.set.notify || !notifySupported() || Notification.permission !== 'granted') return
    const now = new Date()
    const mins = now.getHours() * 60 + now.getMinutes()
    for (const t of s.set.times) {
      const [h, m] = t.split(':').map(Number)
      const at = h * 60 + m
      const key = `${today()} ${t}`
      if (mins >= at && mins < at + 20 && localStorage.getItem(FIRED) !== key) {
        localStorage.setItem(FIRED, key)
        const d = dayOf(s)
        const p = plan(s)
        // No second nudge when today's work is already done.
        if (d.xp && p.due === 0 && d.n >= p.newTarget) continue
        const todo = p.due ? `${p.due} Karten zum Wiederholen.` : 'Deine Mission für heute wartet.'
        const body = s.set.when ? `${s.set.when} ${todo}` : `Zeit für Deutsch. ${todo}`
        try {
          new Notification('Angekommen', { body, icon: 'icon.svg' })
        } catch {
          /* some mobile browsers only allow notifications from a service worker */
        }
      }
    }
  }
  tick()
  setInterval(tick, 30_000)
}

/** A calendar file with one daily event per study time and an alarm, for the whole plan. */
export function makeIcs(times: string[], days: number): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const d = new Date()
  const date = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
  const events = times.map((t, i) => {
    const [h, m] = t.split(':').map(Number)
    const end = h * 60 + m + 20
    return [
      'BEGIN:VEVENT',
      `UID:angekommen-${i}-${date}@learn-de`,
      `DTSTAMP:${date}T000000Z`,
      `DTSTART:${date}T${pad(h)}${pad(m)}00`,
      `DTEND:${date}T${pad(Math.floor(end / 60) % 24)}${pad(end % 60)}00`,
      `RRULE:FREQ=DAILY;COUNT=${days}`,
      `SUMMARY:Deutsch lernen (${i === 0 ? 'Neues' : 'Wiederholen'})`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Zeit für Deutsch',
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    ].join('\r\n')
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Angekommen//DE', ...events, 'END:VCALENDAR'].join('\r\n')
}
