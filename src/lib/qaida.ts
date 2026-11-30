import { supabase } from './supabase'
import { todayLocalDate } from './memorization'
import type { KidReadingPosition, QaidaItem, QaidaItemType, QaidaLesson, QaidaUnit, ReadingStatus } from '../types/database'

// How many new Qaida items appear per day — the reading track's equivalent
// of assignments.daily_ayah_target, except fixed rather than per-kid
// configurable (the spec doesn't call for per-kid reading pacing, just "a
// few reading lines"). Easy to make a per-kid setting later if needed.
export const DAILY_READING_TARGET = 2

// --- Content (shared reference data, not per-kid — see migration RLS) ---

export async function getQaidaUnits(): Promise<QaidaUnit[]> {
  const { data, error } = await supabase.from('qaida_units').select('*').order('unit_number')
  if (error) throw error
  return (data ?? []) as QaidaUnit[]
}

export async function getLessonsForUnit(unitId: string): Promise<QaidaLesson[]> {
  const { data, error } = await supabase
    .from('qaida_lessons')
    .select('*')
    .eq('unit_id', unitId)
    .order('lesson_number')
  if (error) throw error
  return (data ?? []) as QaidaLesson[]
}

// Every lesson across every unit, in book order — used to resolve "what
// comes after this lesson" (order_index is defined as the overall sequence
// across the whole book, not just within a unit) and to drive the parent's
// lesson list/position picker without a per-unit round trip each time.
export async function getAllLessonsOrdered(): Promise<QaidaLesson[]> {
  const { data, error } = await supabase.from('qaida_lessons').select('*').order('order_index')
  if (error) throw error
  return (data ?? []) as QaidaLesson[]
}

export async function getItemsForLesson(lessonId: string): Promise<QaidaItem[]> {
  const { data, error } = await supabase
    .from('qaida_items')
    .select('*')
    .eq('lesson_id', lessonId)
    .order('order_index')
  if (error) throw error
  return (data ?? []) as QaidaItem[]
}

export async function createLesson(
  unitId: string,
  lessonNumber: number,
  titleAr: string | null,
  pageNumber: number | null,
  teacherNoteAr: string | null,
  orderIndex: number,
): Promise<QaidaLesson> {
  const { data, error } = await supabase
    .from('qaida_lessons')
    .insert({
      unit_id: unitId,
      lesson_number: lessonNumber,
      title_ar: titleAr,
      page_number: pageNumber,
      teacher_note_ar: teacherNoteAr,
      order_index: orderIndex,
    })
    .select()
    .single()
  if (error) throw error
  return data as QaidaLesson
}

export async function addItem(
  lessonId: string,
  orderIndex: number,
  itemType: QaidaItemType,
  content: QaidaItem['content'],
): Promise<void> {
  const { error } = await supabase
    .from('qaida_items')
    .insert({ lesson_id: lessonId, order_index: orderIndex, item_type: itemType, content })
  if (error) throw error
}

export async function deleteItem(itemId: string): Promise<void> {
  const { error } = await supabase.from('qaida_items').delete().eq('id', itemId)
  if (error) throw error
}

export async function deleteLesson(lessonId: string): Promise<void> {
  // qaida_items has no explicit FK cascade in the schema, so clear items
  // first — same reasoning as kid-delete-cascade, just done client-side
  // here since lesson deletion is a rare admin action, not a hot path.
  const { error: itemsError } = await supabase.from('qaida_items').delete().eq('lesson_id', lessonId)
  if (itemsError) throw itemsError
  const { error } = await supabase.from('qaida_lessons').delete().eq('id', lessonId)
  if (error) throw error
}

// --- Per-kid position & progress ---

export async function getKidReadingPosition(kidId: string): Promise<KidReadingPosition | null> {
  const { data, error } = await supabase
    .from('kid_reading_position')
    .select('*')
    .eq('kid_id', kidId)
    .maybeSingle()
  if (error) throw error
  return data as KidReadingPosition | null
}

export async function setKidReadingPosition(kidId: string, lessonId: string, itemIndex: number): Promise<void> {
  const { error } = await supabase.from('kid_reading_position').upsert(
    { kid_id: kidId, current_lesson_id: lessonId, current_item_index: itemIndex, updated_at: new Date().toISOString() },
    { onConflict: 'kid_id' },
  )
  if (error) throw error
}

async function upsertReadingProgress(kidId: string, lessonId: string, status: ReadingStatus): Promise<void> {
  const { error } = await supabase.from('reading_progress').upsert(
    { kid_id: kidId, lesson_id: lessonId, status, last_practiced_at: new Date().toISOString() },
    { onConflict: 'kid_id,lesson_id' },
  )
  if (error) throw error
}

export async function getMasteredLessonCount(kidId: string, unitId: string): Promise<{ mastered: number; total: number }> {
  const lessons = await getLessonsForUnit(unitId)
  if (lessons.length === 0) return { mastered: 0, total: 0 }
  const { data, error } = await supabase
    .from('reading_progress')
    .select('lesson_id, status')
    .eq('kid_id', kidId)
    .in(
      'lesson_id',
      lessons.map((l) => l.id),
    )
  if (error) throw error
  const masteredIds = new Set(
    (data ?? []).filter((r) => (r as { status: ReadingStatus }).status === 'mastered').map((r) => (r as { lesson_id: string }).lesson_id),
  )
  return { mastered: masteredIds.size, total: lessons.length }
}

async function incrementReadingLog(kidId: string): Promise<number> {
  const date = todayLocalDate()
  const { data: existing, error: fetchError } = await supabase
    .from('reading_log')
    .select('items_completed')
    .eq('kid_id', kidId)
    .eq('date', date)
    .maybeSingle()
  if (fetchError) throw fetchError

  const next = (existing?.items_completed ?? 0) + 1
  const { error: upsertError } = await supabase
    .from('reading_log')
    .upsert({ kid_id: kidId, date, items_completed: next }, { onConflict: 'kid_id,date' })
  if (upsertError) throw upsertError
  return next
}

async function getItemsCompletedToday(kidId: string): Promise<number> {
  const { data, error } = await supabase
    .from('reading_log')
    .select('items_completed')
    .eq('kid_id', kidId)
    .eq('date', todayLocalDate())
    .maybeSingle()
  if (error) throw error
  return data?.items_completed ?? 0
}

// --- Today's reading set (mirrors memorization.ts's computeTodaysSet) ---

export type ReadingTodaysSet =
  | { kind: 'no-lesson-assigned' }
  | { kind: 'caught-up' } // position reached the end of all digitized content
  | { kind: 'done-for-today'; itemsCompletedToday: number }
  | {
      kind: 'item'
      lesson: QaidaLesson
      item: QaidaItem
      itemIndexInLesson: number
      totalItemsInLesson: number
      itemsCompletedToday: number
    }

// Resolves "current position has run past this lesson's items" by rolling
// forward to the next lesson (by overall order_index) if one has been
// digitized yet, persisting that roll-forward so the next call doesn't redo
// it — same "lazily resolve, then persist" shape as computeTodaysSet, just
// across lessons instead of across ayahs.
export async function computeTodaysReadingSet(kidId: string): Promise<ReadingTodaysSet> {
  let position = await getKidReadingPosition(kidId)
  if (!position || !position.current_lesson_id) return { kind: 'no-lesson-assigned' }

  for (;;) {
    const { data: lessonRow, error: lessonError } = await supabase
      .from('qaida_lessons')
      .select('*')
      .eq('id', position.current_lesson_id)
      .maybeSingle()
    if (lessonError) throw lessonError
    const lesson = lessonRow as QaidaLesson | null
    if (!lesson) return { kind: 'no-lesson-assigned' }

    const items = await getItemsForLesson(lesson.id)

    if (position.current_item_index < items.length) {
      const itemsCompletedToday = await getItemsCompletedToday(kidId)
      if (itemsCompletedToday >= DAILY_READING_TARGET) {
        return { kind: 'done-for-today', itemsCompletedToday }
      }
      return {
        kind: 'item',
        lesson,
        item: items[position.current_item_index],
        itemIndexInLesson: position.current_item_index,
        totalItemsInLesson: items.length,
        itemsCompletedToday,
      }
    }

    // Past the end of this lesson — find what comes next by overall order.
    const { data: nextLessonRow, error: nextError } = await supabase
      .from('qaida_lessons')
      .select('*')
      .gt('order_index', lesson.order_index)
      .order('order_index')
      .limit(1)
      .maybeSingle()
    if (nextError) throw nextError
    const nextLesson = nextLessonRow as QaidaLesson | null
    if (!nextLesson) return { kind: 'caught-up' }

    await setKidReadingPosition(kidId, nextLesson.id, 0)
    await upsertReadingProgress(kidId, nextLesson.id, 'in_progress')
    position = { ...position, current_lesson_id: nextLesson.id, current_item_index: 0 }
  }
}

export interface ReadingItemCompleteResult {
  itemsCompletedToday: number
  lessonJustMastered: boolean
}

export async function markReadingItemComplete(
  kidId: string,
  lessonId: string,
  itemIndex: number,
  totalItemsInLesson: number,
): Promise<ReadingItemCompleteResult> {
  const nextIndex = itemIndex + 1
  const lessonJustMastered = nextIndex >= totalItemsInLesson
  await setKidReadingPosition(kidId, lessonId, nextIndex)
  await upsertReadingProgress(kidId, lessonId, lessonJustMastered ? 'mastered' : 'in_progress')
  const itemsCompletedToday = await incrementReadingLog(kidId)
  return { itemsCompletedToday, lessonJustMastered }
}
