import { useEffect, useRef, useState } from 'react'
import { Play, Pause, SkipBack, SkipForward, X } from 'lucide-react'
import { fetchSurah } from '../../lib/quran'
import { getMemorizedAyahNumbers, logPracticeSessionComplete, markAyahMemorized } from '../../lib/memorization'
import { getSurahNotes } from '../../lib/notes'
import type { Ayah } from '../../types/database'
import { playTap } from '../../lib/sounds'
import { TEXT_SIZES, type TextSizeScale } from '../../lib/textSize'
import { ProgressDots } from './ProgressDots'
import { AyahNoteBadge } from './AyahNoteBadge'

interface SurahReviewProps {
  kidId: string
  reciterEdition: string
  surahNumber: number
  surahName: string
  textSize?: TextSizeScale
  animationsEnabled?: boolean
  onClose: () => void
}

const FADE_MS = 500

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

// Passive listen-through review for already-memorized ayahs — no
// Listen/Repeat/Recite gating, just an auto-advancing playlist. Bumps
// last_reviewed_at per ayah as it plays, which is what keeps the
// least-recently-reviewed rotation (getSurahsForReview) fair over time.
// Also logs practice_log same as new memorization, so a revision-only day
// still counts toward the streak.
export function SurahReview({
  kidId,
  reciterEdition,
  surahNumber,
  surahName,
  textSize = TEXT_SIZES.medium,
  animationsEnabled = true,
  onClose,
}: SurahReviewProps) {
  const [ayahs, setAyahs] = useState<Ayah[] | null>(null)
  const [notes, setNotes] = useState<Map<number, string>>(new Map())
  const [displayIndex, setDisplayIndex] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'out'>('idle')
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchSurah(surahNumber, reciterEdition)
      .then(async (surah) => {
        const memorizedNumbers = await getMemorizedAyahNumbers(kidId, surahNumber)
        if (cancelled) return
        const set = new Set(memorizedNumbers)
        setAyahs(surah.ayahs.filter((a) => set.has(a.numberInSurah)))
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message)
      })
    getSurahNotes(kidId, surahNumber)
      .then((m) => {
        if (!cancelled) setNotes(m)
      })
      .catch(() => {
        if (!cancelled) setNotes(new Map())
      })
    return () => {
      cancelled = true
    }
  }, [kidId, surahNumber, reciterEdition])

  // Fades/zooms the current ayah out, swaps content, fades/zooms the next
  // ayah in — so moving between ayahs feels like a deliberate transition,
  // not an instant cut. Sets `.src` and calls `.play()` directly on the
  // element rather than waiting on React's prop-driven re-render, so audio
  // starts reliably right after the fade instead of racing the next render.
  // No extra pause beyond the fade itself — revision is already-memorized
  // material, not a new ayah to sit with, so auto-advance moves straight on.
  async function advanceTo(nextIndex: number, { autoPlay }: { autoPlay: boolean }) {
    if (animationsEnabled) {
      setPhase('out')
      await wait(FADE_MS)
    }
    setDisplayIndex(nextIndex)
    setPhase('idle')

    if (autoPlay && audioRef.current && ayahs) {
      playAyah(audioRef.current, ayahs[nextIndex].audioUrl)
    }
  }

  // Reassigning `.src` and calling `.play()` back-to-back can have the play
  // request rejected (e.g. AbortError) if the element hasn't finished
  // processing the new source yet — silently, since nothing here previously
  // awaited or caught the Promise .play() returns. Removing the artificial
  // pause that used to sit between an ayah ending and the next one starting
  // (see advanceTo above) made this failure far more frequent in practice:
  // the next ayah would show but never actually play, leaving the kid to
  // tap Play/Skip manually. Retrying once after a short beat papers over the
  // element not being ready yet without reintroducing a user-visible delay.
  function playAyah(audio: HTMLAudioElement, src: string) {
    audio.src = src
    setPlaying(true)
    audio.play().catch(() => {
      setTimeout(() => {
        audio.play().catch(() => setPlaying(false))
      }, 150)
    })
  }

  function handlePlayPause() {
    const audio = audioRef.current
    if (!audio) return
    if (playing) {
      audio.pause()
      setPlaying(false)
    } else {
      audio.play()
      setPlaying(true)
    }
  }

  // Shared by the Skip button and a left-swipe — returns whether it actually
  // moved, so callers can each decide what "no next ayah" means for them.
  function goToNext() {
    if (!ayahs || displayIndex + 1 >= ayahs.length) return false
    advanceTo(displayIndex + 1, { autoPlay: playing })
    return true
  }

  function handleSkip() {
    if (!ayahs) return
    playTap()
    if (!goToNext()) onClose()
  }

  // Symmetric to handleSkip, for stepping backward through a long surah
  // without having to find the right dot in the (now-scrollable) strip.
  function handlePrevious() {
    if (!ayahs || displayIndex === 0) return
    playTap()
    advanceTo(displayIndex - 1, { autoPlay: playing })
  }

  // Swipe left/right over the ayah card as a quicker alternative to the
  // Previous/Skip buttons — mirrors Quranly's verse-swipe navigation. Unlike
  // the Skip button, running off the end of the surah is a no-op rather than
  // closing the review (an accidental edge-swipe shouldn't dismiss the whole
  // session — the same reasoning behind no longer closing on backdrop tap).
  const SWIPE_THRESHOLD_PX = 50

  function handleTouchStart(e: React.TouchEvent) {
    const touch = e.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }

  function handleTouchEnd(e: React.TouchEvent) {
    const start = touchStartRef.current
    touchStartRef.current = null
    if (!start) return

    const touch = e.changedTouches[0]
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    // Require a clearly horizontal gesture so a normal vertical scroll
    // attempt never gets misread as a page-turn.
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return

    if (dx < 0) {
      if (goToNext()) playTap()
    } else {
      handlePrevious()
    }
  }

  // Lets a kid tap a dot to start revising from that ayah instead of always
  // beginning at the first one — dot i is always ayah i+1 here, since
  // `ayahs` only ever holds a contiguous run from the surah's start (kids
  // memorize in order, no gaps).
  function handleJumpTo(index: number) {
    if (!ayahs) return
    playTap()
    audioRef.current?.pause()
    setPlaying(false)

    if (index === displayIndex) {
      if (audioRef.current) {
        audioRef.current.currentTime = 0
        audioRef.current.play()
        setPlaying(true)
      }
      return
    }

    advanceTo(index, { autoPlay: true })
  }

  function handleEnded() {
    if (!ayahs) return
    const ayah = ayahs[displayIndex]
    markAyahMemorized(kidId, surahNumber, ayah.numberInSurah).catch(() => {})
    // Revision counts toward the daily streak too, same as new memorization
    // — a kid who's done their day's new ayahs and spends the rest of it
    // revising old surahs shouldn't come away with a broken streak.
    logPracticeSessionComplete(kidId).catch(() => {})
    if (displayIndex + 1 < ayahs.length) {
      advanceTo(displayIndex + 1, { autoPlay: true })
    } else {
      setPlaying(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 px-4 py-8">
      <div className="flex min-h-full items-center justify-center">
        <div className="animate-pop flex w-full max-w-sm flex-col items-center gap-6 rounded-2xl bg-white p-6 text-center shadow-lg">
          <div className="relative flex w-full items-center justify-center">
            <p className="text-sm font-semibold text-slate-700">Revising {surahName}</p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-0 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          {!error && ayahs === null && <p className="text-sm text-slate-400">Loading…</p>}

          {ayahs?.length === 0 && <p className="text-sm text-slate-500">Nothing to revise here yet.</p>}

          {ayahs && ayahs.length > 0 && (
            <>
              <audio ref={audioRef} src={ayahs[displayIndex].audioUrl} onEnded={handleEnded} />

              <div className="flex w-full flex-col items-center gap-1.5">
                <ProgressDots total={ayahs.length} filled={displayIndex} onSelect={handleJumpTo} />
                {/* Only worth the extra line once the dot strip is long enough that
                    the current position isn't obvious at a glance. */}
                {ayahs.length > 12 && (
                  <p className="text-xs font-medium text-slate-400">
                    Ayah {displayIndex + 1} of {ayahs.length}
                  </p>
                )}
              </div>

              <div
                key={displayIndex}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className={`flex w-full flex-col items-center justify-center gap-3 ${textSize.minHeight} ${
                  animationsEnabled
                    ? `transition-all duration-500 ease-in-out ${
                        phase === 'out' ? 'scale-90 opacity-0' : 'animate-ayah-in scale-100 opacity-100'
                      }`
                    : ''
                }`}
              >
                <p dir="rtl" className={`text-center leading-relaxed text-slate-800 ${textSize.arabic}`}>
                  {ayahs[displayIndex].arabic}
                </p>
                <p className={`text-center italic text-slate-500 ${textSize.translit}`}>
                  {ayahs[displayIndex].transliteration}
                </p>
              </div>

              <AyahNoteBadge note={notes.get(ayahs[displayIndex].numberInSurah)} />

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={handlePrevious}
                  disabled={displayIndex === 0}
                  aria-label="Previous ayah"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition active:scale-90 disabled:opacity-40"
                >
                  <SkipBack className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={handlePlayPause}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg transition active:scale-90"
                >
                  {playing ? <Pause className="h-7 w-7" /> : <Play className="ml-1 h-7 w-7" />}
                </button>
                <button
                  type="button"
                  onClick={handleSkip}
                  aria-label="Skip"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition active:scale-90"
                >
                  <SkipForward className="h-5 w-5" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
