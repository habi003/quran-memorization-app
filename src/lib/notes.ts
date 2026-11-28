import { supabase } from './supabase'
import type { AyahNote } from '../types/database'

// Returns every note for a surah as a Map keyed by ayah number — the shape
// both the parent's note editor and the kid's practice/revision screens
// actually want (an O(1) "does ayah N have a note" lookup), rather than a
// plain array every caller would have to re-index themselves.
export async function getSurahNotes(kidId: string, surahNumber: number): Promise<Map<number, string>> {
  const { data, error } = await supabase
    .from('ayah_notes')
    .select('ayah_number, note')
    .eq('kid_id', kidId)
    .eq('surah_number', surahNumber)
  if (error) throw error

  return new Map((data ?? []).map((r) => [r.ayah_number as number, r.note as string]))
}

// Writing an empty/whitespace-only note deletes the row rather than storing
// a blank one — the editor's "clear" action and "save an empty note" are the
// same user intent, so there's no reason to keep a dead row around.
export async function setAyahNote(
  kidId: string,
  surahNumber: number,
  ayahNumber: number,
  note: string,
): Promise<void> {
  const trimmed = note.trim()
  if (!trimmed) {
    const { error } = await supabase
      .from('ayah_notes')
      .delete()
      .eq('kid_id', kidId)
      .eq('surah_number', surahNumber)
      .eq('ayah_number', ayahNumber)
    if (error) throw error
    return
  }

  const { error } = await supabase.from('ayah_notes').upsert(
    {
      kid_id: kidId,
      surah_number: surahNumber,
      ayah_number: ayahNumber,
      note: trimmed,
      updated_at: new Date().toISOString(),
    } satisfies AyahNote,
    { onConflict: 'kid_id,surah_number,ayah_number' },
  )
  if (error) throw error
}
