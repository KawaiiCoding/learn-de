import { useEffect, useState } from 'react'
import { IconBook2, IconHeadphones, IconHome, IconMicrophone, IconSchool } from '@tabler/icons-react'
import { stopAudio } from './lib/audio.ts'
import { useStore } from './lib/store.ts'
import { Home } from './screens/Home.tsx'
import { GrammarLesson, Learn, UnitView } from './screens/Learn.tsx'
import { Lesson } from './screens/Lesson.tsx'
import { Listen } from './screens/Listen.tsx'
import { Me, Method } from './screens/Me.tsx'
import { Journey } from './screens/Next.tsx'
import { Read, Reader } from './screens/Read.tsx'
import { DialogueView, InterviewView, Speak } from './screens/Speak.tsx'
import { go } from './ui.tsx'

function useRoute(): string[] {
  const read = () => decodeURIComponent(location.hash.slice(1) || '/')
  const [h, setH] = useState(read)
  useEffect(() => {
    const f = () => {
      stopAudio()
      setH(read())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return h.split('/').filter(Boolean)
}

const TABS = [
  { path: '/', key: '', label: 'Heute', Icon: IconHome },
  { path: '/learn', key: 'learn', label: 'Lernen', Icon: IconSchool },
  { path: '/read', key: 'read', label: 'Lesen', Icon: IconBook2 },
  { path: '/speak', key: 'speak', label: 'Sprechen', Icon: IconMicrophone },
  { path: '/listen', key: 'listen', label: 'Hören', Icon: IconHeadphones },
]

export function App() {
  const [a = '', b, c] = useRoute()
  const theme = useStore().set.theme

  useEffect(() => {
    if (theme === 'auto') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = theme
  }, [theme])

  const full = a === 'lesson' || a === 'dialog' || a === 'interview' || a === 'doc' || a === 'grammar'
  const tab = a === 'unit' ? 'learn' : a === 'me' || a === 'method' || a === 'weg' ? '' : a

  let screen
  if (a === 'learn') screen = <Learn tab={b} />
  else if (a === 'unit' && b) screen = <UnitView id={b} />
  else if (a === 'lesson' && b) screen = <Lesson key={b} scope={b} />
  else if (a === 'grammar' && b) screen = <GrammarLesson key={b} id={b} />
  else if (a === 'read') screen = <Read />
  else if (a === 'doc' && b) screen = <Reader key={b} id={b} start={c} />
  else if (a === 'speak') screen = <Speak tab={b} />
  else if (a === 'dialog' && b) screen = <DialogueView key={b} id={b} />
  else if (a === 'interview') screen = <InterviewView start={b} />
  else if (a === 'listen') screen = <Listen />
  else if (a === 'me') screen = <Me />
  else if (a === 'method') screen = <Method />
  else if (a === 'weg') screen = <Journey />
  else screen = <Home />

  return (
    <div className="app">
      <main className={full ? 'main full' : 'main'}>{screen}</main>
      {!full && (
        <nav className="tabs">
          {TABS.map(({ path, key, label, Icon }) => (
            <button key={path} className={tab === key ? 'on' : ''} onClick={() => go(path)}>
              <Icon size={24} stroke={tab === key ? 2.2 : 1.7} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}
