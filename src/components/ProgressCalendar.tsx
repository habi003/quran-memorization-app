import { useEffect, useMemo, useState } from 'react'
import { X, Flame, Trophy } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { streakFromDates } from '../lib/gamification'

interface ProgressCalendarProps {
  kidId: string
  kidName: string
  onClose: () => void
}

const WEEKS_SHOWN = 12
const DAYS_SHOWN = WEEKS_SHOWN * 7

function toDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Longest-ever run of consecutive practiced days, as opposed to
// streakFromDates's "current run ending today" — walks the sorted dates once
// rather than probing day-by-day from today, since a long-past streak could
// be far outside any reasonable probe window.
function longestStreak(dates: string[]): number {
  if (dates.length === 0) return 0
  const sorted = Array.from(new Set(dates)).sort()
  let longest = 1
  let current = 1
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1])
    const cur = new Date(sorted[i])
    const dayGap = Math.round((cur.getTime() - prev.getTime()) / 86_400_000)
    current = dayGap === 1 ? current + 1 : 1
    longest = Math.max(longest, current)
  }
  return longest
}

// A GitHub-contributions-style activity calendar + a simple weekly bar graph
// — Quranly's "calendar and graph for progress tracking" feature, adapted to
// what practice_log actually records: a practiced/not-practiced boolean per
// day, not a count, so cells are binary rather than intensity-shaded.
export function ProgressCalendar({ kidId, kidName, onClose }: ProgressCalendarProps) {
  const [dates, setDates] = useState<string[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    supabase
      .from('practice_log')
      .select('date')
      .eq('kid_id', kidId)
      .eq('completed', true)
      .then(({ data, error: fetchError }) => {
        if (cancelled) return
        if (fetchError) {
          setError(fetchError.message)
          return
        }
        setDates(Array.from(new Set((data ?? []).map((r) => r.date as string))))
      })
    return () => {
      cancelled = true
    }
  }, [kidId])

  const practicedSet = useMemo(() => new Set(dates ?? []), [dates])

  // Grid runs Sunday-first, 7 rows x WEEKS_SHOWN columns, ending today —
  // padded back to the most recent Sunday so full weeks line up in columns.
  const grid = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const endOfWeek = new Date(today)
    endOfWeek.setDate(today.getDate() + (6 - today.getDay()))
    const start = new Date(endOfWeek)
    start.setDate(endOfWeek.getDate() - (DAYS_SHOWN - 1))

    const weeks: { key: string; practiced: boolean; isFuture: boolean }[][] = []
    const cursor = new Date(start)
    for (let w = 0; w < WEEKS_SHOWN; w++) {
      const week: { key: string; practiced: boolean; isFuture: boolean }[] = []
      for (let d = 0; d < 7; d++) {
        const key = toDateKey(cursor)
        week.push({ key, practiced: practicedSet.has(key), isFuture: cursor > today })
        cursor.setDate(cursor.getDate() + 1)
      }
      weeks.push(week)
    }
    return weeks
  }, [practicedSet])

  const weeklyCounts = useMemo(() => grid.map((week) => week.filter((d) => d.practiced).length), [grid])

  const currentStreak = useMemo(() => streakFromDates(dates ?? []), [dates])
  const bestStreak = useMemo(() => longestStreak(dates ?? []), [dates])

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 px-4 py-8">
      <div className="flex min-h-full items-center justify-center">
        <div className="animate-pop flex w-full max-w-md flex-col items-center gap-4 rounded-2xl bg-white p-6 text-center shadow-lg">
          <div className="relative flex w-full items-center justify-center">
            <p className="text-sm font-semibold text-slate-700">{kidName}'s progress</p>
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

          {!error && dates === null && <p className="text-sm text-slate-400">Loading…</p>}

          {dates !== null && (
            <>
              <div className="flex w-full items-center justify-center gap-6">
                <div className="flex items-center gap-1.5 text-sm text-slate-600">
                  <Flame className="h-4 w-4 text-orange-500" />
                  <span className="font-semibold text-slate-800">{currentStreak}</span> day streak
                </div>
                <div className="flex items-center gap-1.5 text-sm text-slate-600">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  <span className="font-semibold text-slate-800">{bestStreak}</span> best
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <div className="flex gap-1">
                  {grid.map((week, wi) => (
                    <div key={wi} className="flex flex-col gap-1">
                      {week.map((day) => (
                        <div
                          key={day.key}
                          title={day.key}
                          className={`h-3 w-3 rounded-sm ${
                            day.isFuture
                              ? 'bg-transparent'
                              : day.practiced
                                ? 'bg-emerald-500'
                                : 'bg-slate-100'
                          }`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <p className="-mt-1 w-full text-left text-xs text-slate-400">Last {WEEKS_SHOWN} weeks</p>

              <div className="flex w-full items-end gap-1.5" style={{ height: 56 }}>
                {weeklyCounts.map((count, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
                    <div
                      className="w-full rounded-sm bg-emerald-200"
                      style={{ height: `${Math.max(4, (count / 7) * 100)}%` }}
                      title={`${count}/7 days practiced`}
                    />
                  </div>
                ))}
              </div>
              <p className="-mt-1 w-full text-left text-xs text-slate-400">Days practiced per week</p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
