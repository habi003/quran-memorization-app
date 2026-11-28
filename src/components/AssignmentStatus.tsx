import { BookPlus, RefreshCw, Check, ListChecks, Repeat, Headphones, CalendarDays, StickyNote } from 'lucide-react'
import type { ApiSurahMeta, Assignment, Kid } from '../types/database'
import { AVATAR_ICONS } from '../lib/avatarIcons'
import { getTheme } from '../lib/themes'

interface AssignmentStatusProps {
  kid: Kid
  assignment: Assignment | null
  surahMeta: ApiSurahMeta | null
  suggestedSurahMeta?: ApiSurahMeta | null
  memorizedCount: number
  practicedToday: boolean
  reciterName?: string
  onAssign: () => void
  onMarkCompleted: () => void
  onPickRevision: () => void
  onViewProgress: () => void
  onViewNotes: () => void
}

export function AssignmentStatus({
  kid,
  assignment,
  surahMeta,
  suggestedSurahMeta,
  memorizedCount,
  practicedToday,
  reciterName,
  onAssign,
  onMarkCompleted,
  onPickRevision,
  onViewProgress,
  onViewNotes,
}: AssignmentStatusProps) {
  const hasRange = assignment?.start_ayah != null && assignment?.end_ayah != null
  const rangeAyahCount = hasRange ? assignment!.end_ayah! - assignment!.start_ayah! + 1 : null
  const Icon = kid.avatar ? AVATAR_ICONS[kid.avatar] : undefined
  const theme = getTheme(kid.theme)
  const isMastered = assignment?.status === 'mastered'

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl bg-slate-50 px-3 py-2">
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-full text-white ${theme.accentBg}`}>
          {Icon ? <Icon className="h-5 w-5" /> : kid.name[0]?.toUpperCase()}
        </div>
        <div>
          <p className="flex items-center gap-1.5 font-medium text-slate-800">
            {kid.name}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                practicedToday ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
              }`}
            >
              {practicedToday ? 'Practiced today' : 'Not yet today'}
            </span>
          </p>
          {reciterName && (
            <p className="flex items-center gap-1 text-[11px] text-slate-400">
              <Headphones className="h-3 w-3" /> {reciterName}
            </p>
          )}
          {!assignment && <p className="text-xs text-slate-400">No surah assigned yet</p>}
          {assignment?.status === 'learning' && surahMeta && (
            <p className="text-xs text-slate-500">
              {surahMeta.englishName} <span className="text-slate-400">({surahMeta.englishNameTranslation})</span>
              {hasRange && (
                <span className="text-slate-400">
                  {' '}
                  · ayahs {assignment!.start_ayah}–{assignment!.end_ayah}
                </span>
              )}{' '}
              — {memorizedCount}/{rangeAyahCount ?? surahMeta.numberOfAyahs} memorized
            </p>
          )}
          {isMastered && surahMeta && (
            <p className="text-xs text-emerald-600">
              🎉 {surahMeta.englishName} ({surahMeta.englishNameTranslation}) complete!
              {suggestedSurahMeta &&
                ` Suggested next: ${suggestedSurahMeta.englishName} (${suggestedSurahMeta.englishNameTranslation})`}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1">
        {assignment && surahMeta && (
          <button
            type="button"
            onClick={onViewNotes}
            aria-label="View or add notes for this surah"
            title="View or add notes for this surah"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200"
          >
            <StickyNote className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onViewProgress}
          aria-label="View progress calendar"
          title="View progress calendar"
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200"
        >
          <CalendarDays className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onPickRevision}
          aria-label="Pick a surah to revise"
          title="Pick a surah to revise"
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200"
        >
          <Repeat className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onMarkCompleted}
          aria-label="Mark surahs already completed"
          title="Mark surahs already completed"
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200"
        >
          <ListChecks className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onAssign}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50"
        >
          {!assignment ? (
            <>
              <BookPlus className="h-4 w-4" /> Assign
            </>
          ) : isMastered ? (
            <>
              <Check className="h-4 w-4" /> {suggestedSurahMeta ? 'Approve next' : 'Assign new surah'}
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" /> Change
            </>
          )}
        </button>
      </div>
    </li>
  )
}
