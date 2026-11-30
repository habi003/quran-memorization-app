import { useState } from 'react'
import { Volume2, ArrowRight, Eye, EyeOff, CheckCircle, RotateCcw } from 'lucide-react'
import type { QaidaItem } from '../../types/database'
import { playTap, playSuccess } from '../../lib/sounds'
import { speakArabic } from '../../lib/speech'
import { TEXT_SIZES, type TextSizeScale } from '../../lib/textSize'
import { ProgressDots } from '../quran/ProgressDots'
import { QaidaItemDisplay, getReadAloudText } from './QaidaItemDisplay'

interface ReadingFlowProps {
  item: QaidaItem
  onGotIt: () => void
  textSize?: TextSizeScale
}

type Step = 'hear' | 'repeat' | 'read'

// Lighter version of MemorizationFlow's 3-step (hear it -> repeat it -> read
// it yourself), per PROJECT_SPEC.md §7 — same shape, scaled down: no
// play/pause state to track since Web Speech API has no meaningful "resume
// mid-utterance" here, so the speaker button just re-speaks from the start
// on every tap (speakArabic already cancels any utterance in flight).
// Keyed by item.id from the caller so this state resets per item, same
// reasoning as MemorizationFlow's ayah.number key.
export function ReadingFlow({ item, onGotIt, textSize = TEXT_SIZES.medium }: ReadingFlowProps) {
  const [step, setStep] = useState<Step>('hear')
  const [repeatCount, setRepeatCount] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [loopedBack, setLoopedBack] = useState(false)

  function handleSpeak() {
    // Called directly from the click handler, not after an await — same
    // iOS user-gesture reasoning as the memorization track's audio.play().
    speakArabic(getReadAloudText(item))
    if (step === 'repeat') setRepeatCount((c) => Math.min(3, c + 1))
  }

  function goToRepeat() {
    playTap()
    setStep('repeat')
  }

  function goToRead() {
    playTap()
    setLoopedBack(false)
    setStep('read')
  }

  function handleNeedMorePractice() {
    playTap()
    setStep('repeat')
    setRepeatCount(0)
    setRevealed(false)
    setLoopedBack(true)
  }

  function handleGotIt() {
    playSuccess()
    onGotIt()
  }

  const speakButton = (
    <button
      type="button"
      onClick={handleSpeak}
      aria-label="Hear it"
      className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg transition active:scale-90"
    >
      <Volume2 className="h-7 w-7" />
    </button>
  )

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      {(step === 'hear' || step === 'repeat') && (
        <div key={step} className="animate-fade-in-up flex flex-col items-center gap-6">
          <div className="flex min-h-[150px] flex-col items-center justify-center gap-3 rounded-2xl bg-white p-6 shadow-sm">
            <QaidaItemDisplay item={item} textSize={textSize} />
          </div>

          {speakButton}

          {step === 'hear' ? (
            <button
              type="button"
              onClick={goToRepeat}
              className="flex items-center gap-1.5 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 px-5 py-2.5 font-semibold text-white transition hover:from-emerald-600 hover:to-emerald-700 active:scale-95"
            >
              Repeat with me <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <>
              <ProgressDots total={3} filled={repeatCount} />
              {loopedBack && <p className="text-sm font-medium text-amber-600">Let's try that again!</p>}
              <button
                type="button"
                onClick={goToRead}
                className="flex items-center gap-1.5 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 px-5 py-2.5 font-semibold text-white transition hover:from-emerald-600 hover:to-emerald-700 active:scale-95"
              >
                Read it yourself <ArrowRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      )}

      {step === 'read' && (
        <div className="animate-fade-in-up flex flex-col items-center gap-6">
          <div
            className={`flex min-h-[150px] flex-col items-center justify-center gap-3 rounded-2xl bg-white p-6 shadow-sm transition-[filter] duration-300 ${
              revealed ? '' : 'select-none blur-md'
            }`}
          >
            <QaidaItemDisplay item={item} textSize={textSize} />
          </div>

          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            className="flex items-center gap-1.5 rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-200 active:scale-95"
          >
            {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {revealed ? 'Hide' : 'Show me'}
          </button>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleGotIt}
              className="flex items-center gap-1.5 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 px-5 py-2.5 font-semibold text-white transition hover:from-emerald-600 hover:to-emerald-700 active:scale-95"
            >
              <CheckCircle className="h-4 w-4" /> I got it!
            </button>
            <button
              type="button"
              onClick={handleNeedMorePractice}
              className="flex items-center gap-1.5 rounded-full bg-slate-100 px-5 py-2.5 font-medium text-slate-600 transition hover:bg-slate-200 active:scale-95"
            >
              <RotateCcw className="h-4 w-4" /> Need more practice
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
