import { useEffect, useRef, useState } from 'react'
import { playUrl, stopAudio } from './audio.ts'
import { getState } from './store.ts'

type RecState = 'idle' | 'rec' | 'done' | 'err'

interface Recognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  start(): void
  stop(): void
}

export const asrAvailable = () =>
  typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

/** Record the learner's voice for self-comparison; optionally transcribe it with the browser's speech recognition. */
export function useRecorder() {
  const [st, setSt] = useState<RecState>('idle')
  const [url, setUrl] = useState<string>()
  const [heard, setHeard] = useState('')
  const ref = useRef<{ mr?: MediaRecorder; asr?: Recognition; url?: string }>({})

  async function start() {
    stopAudio()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      const chunks: Blob[] = []
      mr.ondataavailable = e => chunks.push(e.data)
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop())
        if (ref.current.url) URL.revokeObjectURL(ref.current.url)
        const u = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType }))
        ref.current.url = u
        setUrl(u)
        setSt('done')
      }
      mr.start()
      ref.current.mr = mr
      setHeard('')
      setSt('rec')
      if (getState().set.asr && asrAvailable()) {
        const w = window as unknown as Record<string, new () => Recognition>
        const r = new (w.SpeechRecognition ?? w.webkitSpeechRecognition)()
        r.lang = 'de-DE'
        r.interimResults = true
        r.continuous = true
        r.onresult = e =>
          setHeard(
            Array.from(e.results)
              .map(x => x[0].transcript)
              .join(' '),
          )
        try {
          r.start()
          ref.current.asr = r
        } catch {
          /* recognition is a bonus; recording still works */
        }
      }
    } catch {
      setSt('err')
    }
  }

  function stop() {
    if (ref.current.mr?.state === 'recording') ref.current.mr.stop()
    try {
      ref.current.asr?.stop()
    } catch {
      /* already stopped */
    }
  }

  function play() {
    if (url) playUrl(url)
  }

  function reset() {
    stop()
    setSt('idle')
    setUrl(undefined)
    setHeard('')
  }

  useEffect(
    () => () => {
      stop()
      if (ref.current.url) URL.revokeObjectURL(ref.current.url)
    },
    [],
  )

  return { st, url, heard, start, stop, play, reset }
}
