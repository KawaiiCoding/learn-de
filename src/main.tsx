import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { dialogues, docs, interview, units } from './content/index.ts'
import { initAudio } from './lib/audio.ts'
import { registerServiceWorker } from './lib/offline.ts'
import { personalize } from './lib/personal.ts'
import { getState } from './lib/store.ts'
import { startReminders } from './lib/remind.ts'
import '@fontsource-variable/fraunces'
import './styles.css'

// Put the learner's name into the content before anything renders.
personalize([units, dialogues, docs, interview], getState().set.person)

void initAudio()
// Ask the browser not to evict the learner's progress when storage runs low.
void navigator.storage?.persist?.()
startReminders()
registerServiceWorker()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
