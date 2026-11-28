import { useEffect, useState } from 'react'
import { X, StickyNote, Check } from 'lucide-react'
import { fetchSurah } from '../lib/quran'
import { getSurahNotes, setAyahNote } from '../lib/notes'
import type { Ayah } from '../types/database'
import { playTap, playSuccess, playError } from '../lib/sounds'

interface SurahNotesProps {
  kidId: string
  surahNumber: number
  surahName: string
  onClose: () => void
}

// A default reciter is fine here — this view only shows Arabic text and
// transliteration (identical across reciters), never plays audio.
const TEXT_ONLY_RECITER = 'ar.alafasy'

// Lets a parent leave a short note on a specific ayah (e.g. a tajweed
// reminder, or what the kid struggled with) — shown to the kid too, via
// AyahNoteBadge, during practice and revision. Only one ayah's editor is
// open at a time to keep a 100+ ayah surah's list manageable.
export function SurahNotes({ kidId, surahNumber, surahName, onClose }: SurahNotesProps) {
  const [ayahs, setAyahs] = useState<Ayah[] | null>(null)
  const [notes, setNotes] = useState<Map<number, string>>(new Map())
  const [error, setError] = useState<string | null>(null)
  const [editingAyah, setEditingAyah] = useState<number | null>(null)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchSurah(surahNumber, TEXT_ONLY_RECITER), getSurahNotes(kidId, surahNumber)])
      .then(([surah, noteMap]) => {
        if (cancelled) return
        setAyahs(surah.ayahs)
        setNotes(noteMap)
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message)
      })
    return () => {
      cancelled = true
    }
  }, [kidId, surahNumber])

  function startEditing(ayahNumber: number) {
    playTap()
    setEditingAyah(ayahNumber)
    setDraft(notes.get(ayahNumber) ?? '')
  }

  async function handleSave(ayahNumber: number) {
    setSaving(true)
    setError(null)
    try {
      await setAyahNote(kidId, surahNumber, ayahNumber, draft)
      setNotes((prev) => {
        const next = new Map(prev)
        const trimmed = draft.trim()
        if (trimmed) next.set(ayahNumber, trimmed)
        else next.delete(ayahNumber)
        return next
      })
      playSuccess()
      setEditingAyah(null)
    } catch (err) {
      playError()
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 px-4 py-8">
      <div className="flex min-h-full items-center justify-center">
        <div className="animate-pop flex w-full max-w-md flex-col items-center rounded-2xl bg-white p-6 text-center shadow-lg">
          <div className="relative flex w-full items-center justify-center">
            <p className="text-sm font-semibold text-slate-700">Notes — {surahName}</p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-0 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mb-3 text-xs text-slate-400">Tap an ayah to add or edit a note — the kid sees it too.</p>

          {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

          {ayahs === null ? (
            <p className="text-sm text-slate-400">Loading…</p>
          ) : (
            <div className="flex max-h-96 w-full flex-col gap-1 overflow-y-auto">
              {ayahs.map((ayah) => {
                const hasNote = notes.has(ayah.numberInSurah)
                const isEditing = editingAyah === ayah.numberInSurah
                return (
                  <div key={ayah.number} className="rounded-lg">
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingAyah(null) : startEditing(ayah.numberInSurah))}
                      className={`flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left transition ${
                        isEditing ? 'bg-amber-50' : 'hover:bg-slate-100'
                      }`}
                    >
                      <span className="mt-0.5 shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                        {ayah.numberInSurah}
                      </span>
                      <span dir="rtl" className="flex-1 truncate text-sm text-slate-700">
                        {ayah.arabic}
                      </span>
                      <StickyNote className={`mt-0.5 h-4 w-4 shrink-0 ${hasNote ? 'text-amber-500' : 'text-slate-300'}`} />
                    </button>

                    {isEditing && (
                      <div className="flex flex-col gap-2 px-3 pb-3 pt-1">
                        <textarea
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          placeholder="e.g. Watch the madd here — he rushes it."
                          rows={2}
                          autoFocus
                          className="w-full rounded-lg border border-slate-300 p-2 text-sm text-slate-900"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingAyah(null)}
                            className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSave(ayah.numberInSurah)}
                            disabled={saving}
                            className="flex items-center gap-1 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Save'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
