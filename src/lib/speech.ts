// Thin wrapper around the Web Speech API's SpeechSynthesis — the reading
// track's audio source, per PROJECT_SPEC.md §6 ("free, zero backend, zero
// API key, works offline once the voice is downloaded on-device"). Unlike
// the memorization track's CDN-audio-file approach, there's no per-ayah URL
// here: it synthesizes speech live from whatever Arabic text is passed in,
// which is exactly what Qaida items need since they're typed in by a parent,
// not fetched from a content API.

let cachedArabicVoice: SpeechSynthesisVoice | null | undefined

// Voice lists load asynchronously on first page visit in most browsers (the
// 'voiceschanged' event is the only reliable signal) — this resolves once
// they're actually available instead of racing an empty list on first call.
function getArabicVoice(): Promise<SpeechSynthesisVoice | null> {
  if (cachedArabicVoice !== undefined) return Promise.resolve(cachedArabicVoice)
  if (typeof window === 'undefined' || !window.speechSynthesis) return Promise.resolve(null)

  const synth = window.speechSynthesis
  const pick = (voices: SpeechSynthesisVoice[]) =>
    voices.find((v) => v.lang === 'ar-SA') ?? voices.find((v) => v.lang.startsWith('ar')) ?? null

  const existing = synth.getVoices()
  if (existing.length > 0) {
    cachedArabicVoice = pick(existing)
    return Promise.resolve(cachedArabicVoice)
  }

  return new Promise((resolve) => {
    const onVoicesChanged = () => {
      synth.removeEventListener('voiceschanged', onVoicesChanged)
      cachedArabicVoice = pick(synth.getVoices())
      resolve(cachedArabicVoice)
    }
    synth.addEventListener('voiceschanged', onVoicesChanged)
    // Some browsers never fire the event if voices were already loaded
    // moments ago — a short fallback avoids waiting forever in that case.
    setTimeout(() => {
      synth.removeEventListener('voiceschanged', onVoicesChanged)
      if (cachedArabicVoice === undefined) {
        cachedArabicVoice = pick(synth.getVoices())
        resolve(cachedArabicVoice)
      }
    }, 1000)
  })
}

// Called directly from a click handler (not after an await) wherever
// possible, same iOS user-gesture reasoning as the memorization track's
// audio playback — speechSynthesis.speak() has the same restriction.
export async function speakArabic(text: string): Promise<void> {
  if (typeof window === 'undefined' || !window.speechSynthesis) return
  const synth = window.speechSynthesis
  synth.cancel() // a rapid re-tap shouldn't queue up overlapping speech

  const utterance = new SpeechSynthesisUtterance(text)
  const voice = await getArabicVoice()
  if (voice) utterance.voice = voice
  utterance.lang = voice?.lang ?? 'ar-SA'
  utterance.rate = 0.85 // slightly slower than default — this is a reading lesson, not narration
  synth.speak(utterance)
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel()
}
