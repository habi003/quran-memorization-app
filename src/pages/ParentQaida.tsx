import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, ChevronDown, ChevronRight, StickyNote } from 'lucide-react'
import { supabase } from '../lib/supabase'
import {
  addItem,
  createLesson,
  deleteItem,
  deleteLesson,
  getAllLessonsOrdered,
  getItemsForLesson,
  getKidReadingPosition,
  getQaidaUnits,
  setKidReadingPosition,
} from '../lib/qaida'
import { QaidaItemDisplay } from '../components/reading/QaidaItemDisplay'
import type { Kid, QaidaItem, QaidaItemType, QaidaLesson, QaidaUnit } from '../types/database'
import { BackButton } from '../components/BackButton'
import { playSuccess, playTap, playError } from '../lib/sounds'

// One input-field config per item_type, matching PROJECT_SPEC.md §4.3's
// content shape reference exactly — this is the one place that mapping
// needs to be spelled out for data entry (QaidaItemDisplay has the mirror
// image of it, for rendering).
const ITEM_TYPE_FIELDS: Record<QaidaItemType, { key: string; label: string; list?: boolean; multiline?: boolean }[]> = {
  letter_isolated: [{ key: 'tile', label: 'Tile (e.g. بَ)' }],
  letter_word_pair: [
    { key: 'tile', label: 'Tile' },
    { key: 'word', label: 'Word' },
    { key: 'meaning_en', label: 'Meaning (English)' },
    { key: 'icon_key', label: 'Icon key (optional, e.g. home)' },
  ],
  letter_grid_drill: [{ key: 'tiles', label: 'Tiles (comma-separated)', list: true }],
  position_forms: [
    { key: 'letter', label: 'Letter' },
    { key: 'forms', label: 'Forms, initial-medial-final-isolated (comma-separated)', list: true },
  ],
  similar_letters: [
    { key: 'mode', label: 'Mode (shape or sound)' },
    { key: 'group', label: 'Group (comma-separated)', list: true },
  ],
  syllable_build: [
    { key: 'parts', label: 'Parts (comma-separated)', list: true },
    { key: 'result', label: 'Result' },
  ],
  word_reading: [{ key: 'word', label: 'Word' }],
  phrase_reading: [{ key: 'phrase', label: 'Phrase' }],
  sentence_reading: [{ key: 'text', label: 'Sentence' }],
  paragraph_reading: [
    { key: 'title', label: 'Title' },
    { key: 'text', label: 'Paragraph text', multiline: true },
  ],
  quranic_example: [
    { key: 'text', label: 'Ayah text' },
    { key: 'surah_ref', label: 'Surah reference (e.g. 93:2)' },
  ],
  rule_comparison: [
    { key: 'quranic_rasm', label: "Qur'anic script" },
    { key: 'imlai_rasm', label: 'Standard script' },
  ],
}

const ITEM_TYPE_LABELS: Record<QaidaItemType, string> = {
  letter_isolated: 'Letter (isolated)',
  letter_word_pair: 'Letter + word pair',
  letter_grid_drill: 'Letter grid drill',
  position_forms: 'Letter position forms',
  similar_letters: 'Similar letters',
  syllable_build: 'Syllable build',
  word_reading: 'Word reading',
  phrase_reading: 'Phrase reading',
  sentence_reading: 'Sentence reading',
  paragraph_reading: 'Paragraph reading',
  quranic_example: "Qur'anic example",
  rule_comparison: 'Script comparison',
}

function AddItemForm({ lessonId, nextOrderIndex, onAdded }: { lessonId: string; nextOrderIndex: number; onAdded: () => void }) {
  const [itemType, setItemType] = useState<QaidaItemType>('letter_word_pair')
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  function changeType(type: QaidaItemType) {
    setItemType(type)
    setDraft({})
  }

  async function handleAdd() {
    setSaving(true)
    try {
      const content: Record<string, string | string[]> = {}
      for (const field of ITEM_TYPE_FIELDS[itemType]) {
        const raw = draft[field.key]?.trim()
        if (!raw) continue
        content[field.key] = field.list ? raw.split(',').map((s) => s.trim()).filter(Boolean) : raw
      }
      await addItem(lessonId, nextOrderIndex, itemType, content)
      playSuccess()
      setDraft({})
      onAdded()
    } catch (err) {
      playError()
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-slate-50 p-3">
      <select
        value={itemType}
        onChange={(e) => changeType(e.target.value as QaidaItemType)}
        className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-slate-900"
      >
        {Object.entries(ITEM_TYPE_LABELS).map(([type, label]) => (
          <option key={type} value={type}>
            {label}
          </option>
        ))}
      </select>
      {ITEM_TYPE_FIELDS[itemType].map((field) => (
        <input
          key={field.key}
          type="text"
          value={draft[field.key] ?? ''}
          onChange={(e) => setDraft((d) => ({ ...d, [field.key]: e.target.value }))}
          placeholder={field.label}
          dir={field.key !== 'meaning_en' && field.key !== 'icon_key' && field.key !== 'mode' ? 'rtl' : 'ltr'}
          className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-slate-900"
        />
      ))}
      <button
        type="button"
        onClick={handleAdd}
        disabled={saving}
        className="flex items-center justify-center gap-1 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        <Plus className="h-4 w-4" /> {saving ? 'Adding…' : 'Add item'}
      </button>
    </div>
  )
}

function LessonPanel({ lesson, onDeleted }: { lesson: QaidaLesson; onDeleted: () => void }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<QaidaItem[] | null>(null)

  const loadItems = useCallback(() => {
    getItemsForLesson(lesson.id).then(setItems).catch(() => setItems([]))
  }, [lesson.id])

  useEffect(() => {
    if (open && items === null) loadItems()
  }, [open, items, loadItems])

  async function handleDeleteItem(itemId: string) {
    playTap()
    await deleteItem(itemId)
    loadItems()
  }

  async function handleDeleteLesson() {
    if (!confirm(`Delete lesson "${lesson.title_ar ?? lesson.lesson_number}" and all its items?`)) return
    await deleteLesson(lesson.id)
    onDeleted()
  }

  return (
    <div className="rounded-xl border border-slate-200">
      <button
        type="button"
        onClick={() => {
          playTap()
          setOpen((o) => !o)
        }}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          Lesson {lesson.lesson_number}
          {lesson.title_ar && <span dir="rtl">— {lesson.title_ar}</span>}
        </span>
        <span className="text-xs text-slate-400">{lesson.page_number ? `p.${lesson.page_number}` : ''}</span>
      </button>

      {open && (
        <div className="flex flex-col gap-2 border-t border-slate-100 p-3">
          {lesson.teacher_note_ar && (
            <p dir="rtl" className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">
              {lesson.teacher_note_ar}
            </p>
          )}

          {items === null ? (
            <p className="text-sm text-slate-400">Loading…</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-slate-400">No items yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 rounded-lg bg-white p-2 shadow-sm">
                  <div className="flex-1 scale-75 origin-left">
                    <QaidaItemDisplay item={item} textSize={{ label: '', arabic: 'text-xl', translit: 'text-xs', minHeight: '' }} />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    aria-label="Delete item"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <AddItemForm lessonId={lesson.id} nextOrderIndex={(items?.length ?? 0) + 1} onAdded={loadItems} />

          <button
            type="button"
            onClick={handleDeleteLesson}
            className="mt-1 self-start text-xs font-medium text-red-500"
          >
            Delete this lesson
          </button>
        </div>
      )}
    </div>
  )
}

function AddLessonForm({ unitId, nextOrderIndex, nextLessonNumber, onAdded }: { unitId: string; nextOrderIndex: number; nextLessonNumber: number; onAdded: () => void }) {
  const [adding, setAdding] = useState(false)
  const [lessonNumber, setLessonNumber] = useState(nextLessonNumber)
  const [titleAr, setTitleAr] = useState('')
  const [pageNumber, setPageNumber] = useState('')
  const [teacherNote, setTeacherNote] = useState('')
  const [saving, setSaving] = useState(false)

  if (!adding) {
    return (
      <button
        type="button"
        onClick={() => {
          playTap()
          setAdding(true)
        }}
        className="flex items-center gap-1 self-start text-sm font-medium text-emerald-700"
      >
        <Plus className="h-4 w-4" /> Add lesson
      </button>
    )
  }

  async function handleSave() {
    setSaving(true)
    try {
      await createLesson(unitId, lessonNumber, titleAr.trim() || null, pageNumber ? Number(pageNumber) : null, teacherNote.trim() || null, nextOrderIndex)
      playSuccess()
      setAdding(false)
      setTitleAr('')
      setPageNumber('')
      setTeacherNote('')
      onAdded()
    } catch (err) {
      playError()
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex w-full flex-col gap-2 rounded-xl bg-slate-50 p-3">
      <div className="flex items-center gap-2">
        <label className="text-xs text-slate-500">Lesson #</label>
        <input
          type="number"
          value={lessonNumber}
          onChange={(e) => setLessonNumber(Number(e.target.value))}
          className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm"
        />
        <label className="text-xs text-slate-500">Page</label>
        <input
          type="number"
          value={pageNumber}
          onChange={(e) => setPageNumber(e.target.value)}
          className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm"
        />
      </div>
      <input
        type="text"
        dir="rtl"
        value={titleAr}
        onChange={(e) => setTitleAr(e.target.value)}
        placeholder="عنوان الدرس (title, optional)"
        className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
      />
      <textarea
        dir="rtl"
        value={teacherNote}
        onChange={(e) => setTeacherNote(e.target.value)}
        placeholder="ملاحظة للمعلم (teacher note, optional)"
        rows={2}
        className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex-1 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save lesson'}
        </button>
        <button type="button" onClick={() => setAdding(false)} className="rounded-lg px-3 py-1.5 text-sm text-slate-500">
          Cancel
        </button>
      </div>
    </div>
  )
}

function ReadingPositionRow({ kid, allLessons }: { kid: Kid; allLessons: QaidaLesson[] }) {
  const [positionLessonId, setPositionLessonId] = useState<string | null>(null)
  const [itemIndex, setItemIndex] = useState(0)
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    getKidReadingPosition(kid.id).then((p) => {
      setPositionLessonId(p?.current_lesson_id ?? null)
      setItemIndex(p?.current_item_index ?? 0)
    })
  }, [kid.id])

  const currentLesson = allLessons.find((l) => l.id === positionLessonId)

  async function handleSave() {
    if (!positionLessonId) return
    await setKidReadingPosition(kid.id, positionLessonId, itemIndex)
    setEditing(false)
    setSaved(true)
    playSuccess()
    setTimeout(() => setSaved(false), 1500)
  }

  return (
    <li className="flex flex-col gap-2 rounded-xl bg-slate-50 px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-medium text-slate-800">{kid.name}</p>
          <p className="text-xs text-slate-500">
            {currentLesson
              ? `Lesson ${currentLesson.lesson_number}${currentLesson.title_ar ? ` — ${currentLesson.title_ar}` : ''} · item ${itemIndex + 1}`
              : 'No lesson assigned yet'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing((e) => !e)}
          className="rounded-full px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
        >
          {saved ? 'Saved ✓' : 'Change'}
        </button>
      </div>

      {editing && (
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={positionLessonId ?? ''}
            onChange={(e) => setPositionLessonId(e.target.value)}
            className="rounded-lg border border-slate-300 px-2 py-1 text-sm"
          >
            <option value="" disabled>
              Choose a lesson…
            </option>
            {allLessons.map((l) => (
              <option key={l.id} value={l.id}>
                Lesson {l.lesson_number}
                {l.title_ar ? ` — ${l.title_ar}` : ''}
              </option>
            ))}
          </select>
          <label className="text-xs text-slate-500">Start at item</label>
          <input
            type="number"
            min={0}
            value={itemIndex}
            onChange={(e) => setItemIndex(Number(e.target.value))}
            className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm"
          />
          <button
            type="button"
            onClick={handleSave}
            className="rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 px-3 py-1 text-sm font-semibold text-white"
          >
            Save
          </button>
        </div>
      )}
    </li>
  )
}

export function ParentQaida() {
  const navigate = useNavigate()
  const [units, setUnits] = useState<QaidaUnit[] | null>(null)
  const [lessonsByUnit, setLessonsByUnit] = useState<Record<string, QaidaLesson[]>>({})
  const [allLessons, setAllLessons] = useState<QaidaLesson[]>([])
  const [kids, setKids] = useState<Kid[] | null>(null)

  const loadAll = useCallback(async () => {
    const [unitList, lessonList] = await Promise.all([getQaidaUnits(), getAllLessonsOrdered()])
    setUnits(unitList)
    setAllLessons(lessonList)
    const byUnit: Record<string, QaidaLesson[]> = {}
    for (const lesson of lessonList) {
      ;(byUnit[lesson.unit_id] ??= []).push(lesson)
    }
    setLessonsByUnit(byUnit)
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  useEffect(() => {
    supabase
      .from('kids')
      .select('*')
      .order('created_at')
      .then(({ data }) => setKids((data ?? []) as Kid[]))
  }, [])

  return (
    <div className="animate-fade-in-up mx-auto flex min-h-screen max-w-md flex-col gap-8 bg-slate-50 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 className="text-2xl font-bold text-slate-800">Qaida Content</h1>
        <BackButton onClick={() => navigate('/parent')} />
      </div>

      <section className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-1.5 text-lg font-semibold text-slate-700">
          <StickyNote className="h-5 w-5" /> Reading position
        </h2>
        {kids === null ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : kids.length === 0 ? (
          <p className="text-slate-500">Add a kid first in Settings.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {kids.map((kid) => (
              <ReadingPositionRow key={kid.id} kid={kid} allLessons={allLessons} />
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-700">Units &amp; lessons</h2>
        <p className="text-sm text-slate-500">
          Add the next lesson one at a time, as the teacher covers it — no need to transcribe ahead.
        </p>
        {units === null ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : (
          <div className="flex flex-col gap-4">
            {units.map((unit) => {
              const lessons = lessonsByUnit[unit.id] ?? []
              const nextOrderIndex = Math.max(0, ...allLessons.map((l) => l.order_index)) + 1
              const nextLessonNumber = (lessons[lessons.length - 1]?.lesson_number ?? 0) + 1
              return (
                <div key={unit.id} className="flex flex-col gap-2">
                  <p dir="rtl" className="text-sm font-semibold text-slate-600">
                    Unit {unit.unit_number} — {unit.title_ar}
                  </p>
                  {lessons.map((lesson) => (
                    <LessonPanel key={lesson.id} lesson={lesson} onDeleted={loadAll} />
                  ))}
                  <AddLessonForm
                    unitId={unit.id}
                    nextOrderIndex={nextOrderIndex}
                    nextLessonNumber={nextLessonNumber}
                    onAdded={loadAll}
                  />
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
