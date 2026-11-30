export type TextSize = 'small' | 'medium' | 'large'

export interface Kid {
  id: string
  owner_id: string
  name: string
  avatar: string | null
  preferred_reciter: string
  theme: string
  text_size: TextSize
  animations_enabled: boolean
  stars_balance: number
  created_at: string
}

// --- DB rows ---

export type AssignmentStatus = 'learning' | 'mastered' | 'superseded'
export type TargetPeriod = 'daily' | 'weekly'

export interface Assignment {
  id: string
  kid_id: string
  surah_number: number
  daily_ayah_target: number
  target_period: TargetPeriod
  status: AssignmentStatus
  assigned_at: string
  // Null on both means "whole surah" — set together, never independently.
  start_ayah: number | null
  end_ayah: number | null
}

export type MemorizationStatus = 'new' | 'learning' | 'memorized'
export type ReviewBucket = 'sabaq' | 'sabqi' | 'manzil'

export interface MemorizationProgress {
  kid_id: string
  surah_number: number
  ayah_number: number
  status: MemorizationStatus
  review_bucket: ReviewBucket
  last_reviewed_at: string | null
  // Set once, the first time status becomes 'memorized' — a DB trigger
  // enforces this never changes afterward, unlike last_reviewed_at (which
  // revision also bumps, for the least-recently-reviewed rotation's sake).
  memorized_at: string | null
}

export type PracticeTrack = 'memorization' | 'reading'

export interface PracticeLog {
  id: string
  kid_id: string
  date: string
  track: PracticeTrack
  completed: boolean
  created_at: string
}

// --- Reading track (Qaida — milestone 6) ---

export type QaidaItemType =
  | 'letter_isolated'
  | 'letter_word_pair'
  | 'letter_grid_drill'
  | 'position_forms'
  | 'similar_letters'
  | 'syllable_build'
  | 'word_reading'
  | 'phrase_reading'
  | 'sentence_reading'
  | 'paragraph_reading'
  | 'quranic_example'
  | 'rule_comparison'

export interface QaidaUnit {
  id: string
  unit_number: number
  title_ar: string
}

export interface QaidaLesson {
  id: string
  unit_id: string
  lesson_number: number
  title_ar: string | null
  page_number: number | null
  teacher_note_ar: string | null
  order_index: number
}

// content's shape depends on item_type — see the item_type reference table
// in PROJECT_SPEC.md §4.3. Kept loosely typed rather than a per-type union,
// since it's read generically by QaidaItemDisplay's item_type switch and
// written generically by the parent entry form; narrowing happens at the
// point of use, not at the fetch boundary.
export interface QaidaItem {
  id: string
  lesson_id: string
  order_index: number
  item_type: QaidaItemType
  content: Record<string, string | string[]>
  created_at: string
}

export type ReadingStatus = 'not_started' | 'in_progress' | 'mastered'

export interface ReadingProgress {
  kid_id: string
  lesson_id: string
  status: ReadingStatus
  last_practiced_at: string | null
}

// A pointer, not a status — the teacher's pace doesn't map cleanly to
// "lesson complete," so this just tracks where to resume.
export interface KidReadingPosition {
  kid_id: string
  current_lesson_id: string | null
  current_item_index: number
  updated_at: string
}

export interface ReadingLog {
  kid_id: string
  date: string
  items_completed: number
}

// One editable note per kid+surah+ayah — written by a parent, visible to
// both parent and kid.
export interface AyahNote {
  kid_id: string
  surah_number: number
  ayah_number: number
  note: string
  updated_at: string
}

// --- alquran.cloud API response shapes (cached client-side, never stored in our DB) ---

export interface ApiSurahMeta {
  number: number
  name: string
  englishName: string
  englishNameTranslation: string
  numberOfAyahs: number
  revelationType: string
}

export interface ApiReciter {
  identifier: string // e.g. 'ar.alafasy' — stored as-is in kids.preferred_reciter
  language: string
  name: string
  englishName: string
  format: string
  type: string
}

export interface Ayah {
  numberInSurah: number
  number: number // global ayah number (1-6236), needed for the CDN audio fallback
  arabic: string
  transliteration: string
  audioUrl: string
}

export interface SurahContent {
  number: number
  name: string
  englishName: string
  englishNameTranslation: string
  numberOfAyahs: number
  ayahs: Ayah[]
}

// --- Gamification (milestone 4) ---

// Full DB domain per PROJECT_SPEC.md §4.4 — gamification.ts only ever writes
// 'ayah_complete' | 'surah_complete' | 'streak_bonus'; the rest are reserved
// for the reading track (milestone 6).
export type StarsReason =
  | 'ayah_complete'
  | 'surah_complete'
  | 'streak_bonus'
  | 'milestone_bonus'
  | 'item_complete'
  | 'perfect_day'
  | 'lesson_complete'

export interface StarsLog {
  id: string
  kid_id: string
  amount: number
  reason: StarsReason
  created_at: string
}

export interface Badge {
  id: string
  kid_id: string
  badge_key: string
  earned_at: string
  // Null until the kid taps to unlock it in Kid Mode — see badge_claims
  // migration. Legacy rows (pre-claim system) are backfilled to earned_at.
  claimed_at: string | null
}
