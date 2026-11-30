import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Settings, PenLine } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { hasPin } from '../lib/pin'
import { fetchSurahList, fetchReciters } from '../lib/quran'
import {
  assignSurah,
  flagSurahForRevision,
  markSurahAlreadyCompleted,
  todayLocalDate,
  type AyahRange,
  type TargetPeriod,
} from '../lib/memorization'
import { checkAndAwardSurahCompleteBadge, streakFromDates } from '../lib/gamification'
import { getCurrentTitle } from '../lib/badgeCatalog'
import { useAuth } from '../context/AuthContext'
import { getDisplayName, hasCustomName } from '../lib/displayName'
import type { ApiSurahMeta, Assignment, Kid, MemorizationProgress } from '../types/database'
import { KidCard } from '../components/KidCard'
import { LoadingScreen } from '../components/LoadingScreen'
import { ModeToggle } from '../components/ModeToggle'
import { AssignmentStatus } from '../components/AssignmentStatus'
import { SurahPicker } from '../components/SurahPicker'
import { MarkCompletedSurahs } from '../components/MarkCompletedSurahs'
import { RevisionPicker } from '../components/RevisionPicker'
import { ProgressCalendar } from '../components/ProgressCalendar'
import { SurahNotes } from '../components/SurahNotes'
import { WelcomeNamePrompt } from '../components/WelcomeNamePrompt'
import { playTap } from '../lib/sounds'

// Suggests the surah *before* the one just completed — many memorization
// programs work backward from the shorter/later surahs (e.g. finishing 96
// suggests 95), not forward through the Quran.
function suggestedNextSurah(assignment: Assignment | null): number | null {
  if (assignment?.status !== 'mastered') return null
  return assignment.surah_number > 1 ? assignment.surah_number - 1 : null
}

export function ParentDashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [kids, setKids] = useState<Kid[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [assignments, setAssignments] = useState<Record<string, Assignment>>({})
  const [surahMetaByNumber, setSurahMetaByNumber] = useState<Record<number, ApiSurahMeta>>({})
  const [memorizedCounts, setMemorizedCounts] = useState<Record<string, number>>({})
  const [assignmentsLoading, setAssignmentsLoading] = useState(true)
  const [assigningKid, setAssigningKid] = useState<Kid | null>(null)
  const [markingCompletedKid, setMarkingCompletedKid] = useState<Kid | null>(null)
  const [revisingKid, setRevisingKid] = useState<Kid | null>(null)
  const [viewingProgressKid, setViewingProgressKid] = useState<Kid | null>(null)
  const [notesKid, setNotesKid] = useState<Kid | null>(null)
  const [reciterNames, setReciterNames] = useState<Record<string, string>>({})
  const [streaksByKid, setStreaksByKid] = useState<Record<string, number>>({})
  const [titlesByKid, setTitlesByKid] = useState<Record<string, string>>({})
  const [practicedTodayByKid, setPracticedTodayByKid] = useState<Record<string, boolean>>({})
  const [isLive, setIsLive] = useState(false)
  // Whether the family currently has at least one kid — a stable boolean the
  // Realtime effect below can depend on instead of the `kids` array itself.
  // Depending on `kids` directly would tear down and recreate the
  // subscription on every single refetch (since loadKids() always produces a
  // new array reference), causing constant resubscribe churn; this only
  // flips on a real "zero kids" <-> "at least one kid" transition.
  const [hasKids, setHasKids] = useState(false)
  const refetchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const loadKids = useCallback(async () => {
    const { data, error: fetchError } = await supabase.from('kids').select('*').order('created_at')
    if (fetchError) setError(fetchError.message)
    else setKids((data ?? []) as Kid[])
  }, [])

  useEffect(() => {
    loadKids()
  }, [loadKids])

  useEffect(() => {
    fetchReciters()
      .then((list) => {
        setReciterNames(Object.fromEntries(list.map((r) => [r.identifier, r.englishName])))
      })
      .catch(() => {
        // Reciter names are a display nicety — fine to just show nothing.
      })
  }, [])

  const loadAssignments = useCallback(async (kidList: Kid[]) => {
    if (kidList.length === 0) {
      setAssignments({})
      setMemorizedCounts({})
      setStreaksByKid({})
      setTitlesByKid({})
      setPracticedTodayByKid({})
      setAssignmentsLoading(false)
      return
    }

    setAssignmentsLoading(true)
    const kidIds = kidList.map((k) => k.id)

    const [assignmentRes, progressRes, surahList, practiceLogRes, badgesRes] = await Promise.all([
      supabase.from('assignments').select('*').in('kid_id', kidIds).order('assigned_at', { ascending: false }),
      supabase.from('memorization_progress').select('kid_id, surah_number, status').in('kid_id', kidIds),
      fetchSurahList().catch(() => [] as ApiSurahMeta[]),
      supabase.from('practice_log').select('kid_id, date').in('kid_id', kidIds),
      supabase.from('badges').select('kid_id, badge_key, claimed_at').in('kid_id', kidIds),
    ])
    if (practiceLogRes.error) setError(practiceLogRes.error.message)
    if (badgesRes.error) setError(badgesRes.error.message)

    if (assignmentRes.error) setError(assignmentRes.error.message)
    if (progressRes.error) setError(progressRes.error.message)

    // Rows are ordered newest-first, so the first row seen per kid is their
    // current assignment (learning or mastered) — superseded ones are always
    // older than whatever replaced them, so no extra filtering is needed.
    const currentByKid: Record<string, Assignment> = {}
    for (const row of (assignmentRes.data ?? []) as Assignment[]) {
      if (!currentByKid[row.kid_id]) currentByKid[row.kid_id] = row
    }

    const counts: Record<string, number> = {}
    for (const row of (progressRes.data ?? []) as Pick<MemorizationProgress, 'kid_id' | 'surah_number' | 'status'>[]) {
      if (row.status !== 'memorized') continue
      const key = `${row.kid_id}:${row.surah_number}`
      counts[key] = (counts[key] ?? 0) + 1
    }

    const surahMap: Record<number, ApiSurahMeta> = {}
    for (const s of surahList) surahMap[s.number] = s

    const datesByKid: Record<string, string[]> = {}
    for (const row of (practiceLogRes.data ?? []) as { kid_id: string; date: string }[]) {
      ;(datesByKid[row.kid_id] ??= []).push(row.date)
    }
    const streaks: Record<string, number> = {}
    for (const id of kidIds) streaks[id] = streakFromDates(datesByKid[id] ?? [])

    const today = todayLocalDate()
    const practicedToday: Record<string, boolean> = {}
    for (const id of kidIds) practicedToday[id] = (datesByKid[id] ?? []).includes(today)

    const claimedKeysByKid: Record<string, string[]> = {}
    for (const row of (badgesRes.data ?? []) as { kid_id: string; badge_key: string; claimed_at: string | null }[]) {
      if (!row.claimed_at) continue
      ;(claimedKeysByKid[row.kid_id] ??= []).push(row.badge_key)
    }
    const titles: Record<string, string> = {}
    for (const id of kidIds) {
      const info = getCurrentTitle(claimedKeysByKid[id] ?? [])
      if (info) titles[id] = info.title
    }

    setAssignments(currentByKid)
    setMemorizedCounts(counts)
    setSurahMetaByNumber(surahMap)
    setStreaksByKid(streaks)
    setTitlesByKid(titles)
    setPracticedTodayByKid(practicedToday)
    setAssignmentsLoading(false)
  }, [])

  useEffect(() => {
    if (kids) loadAssignments(kids)
  }, [kids, loadAssignments])

  useEffect(() => {
    setHasKids(Boolean(kids && kids.length > 0))
  }, [kids])

  // Live updates from any device — the kid's tablet during practice, or
  // another parent device assigning a surah or adding a kid. practice_log
  // covers ayah-by-ayah progress; assignments covers a surah being
  // (re)assigned from elsewhere; badges covers a kid claiming a badge in Kid
  // Mode's Customize panel, which can happen well after the practice session
  // that earned it (so it does *not* reliably co-occur with a practice_log
  // write, unlike mastery transitions which always do); kids covers a kid's
  // self-serve avatar/theme/text-size/animation changes plus a new kid being
  // added. Every path refetches via loadKids() (not loadAssignments
  // directly) specifically so kid-level fields actually refresh too —
  // loadAssignments alone only recomputes assignment/progress/streak data
  // from whatever `kids` array it's handed, it never re-queries `kids`
  // itself, so an avatar/theme change would otherwise never appear here
  // short of a full page reload. loadKids() updates `kids` state, which the
  // effect above cascades into a fresh loadAssignments automatically.
  //
  // No `filter` is passed, relying entirely on each table's "owner access
  // via kid" RLS policy (or, for `kids`, "owner full access") to scope
  // delivery to only this parent's own family — postgres_changes Realtime
  // enforces RLS using the subscriber's JWT, the same trust boundary every
  // other query in this app already depends on.
  useEffect(() => {
    if (!hasKids) return

    function scheduleRefetch() {
      // Debounced — a session can write several rows in quick succession
      // (one practice_log row per ayah), and each refetch is 5+ batched
      // queries plus a full `kids` reload.
      if (refetchDebounceRef.current) clearTimeout(refetchDebounceRef.current)
      refetchDebounceRef.current = setTimeout(loadKids, 600)
    }

    const channel = supabase
      .channel('family-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'practice_log' }, scheduleRefetch)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'assignments' }, scheduleRefetch)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'badges' }, scheduleRefetch)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kids' }, scheduleRefetch)
      .subscribe((status) => setIsLive(status === 'SUBSCRIBED'))

    return () => {
      if (refetchDebounceRef.current) clearTimeout(refetchDebounceRef.current)
      setIsLive(false)
      supabase.removeChannel(channel)
    }
  }, [hasKids, loadKids])

  async function handleAssign(surahNumber: number, target: number, period: TargetPeriod, range?: AyahRange) {
    if (!assigningKid) return
    await assignSurah(assigningKid.id, surahNumber, target, period, range)
    if (kids) await loadAssignments(kids)
  }

  async function handleMarkCompleted(surahs: ApiSurahMeta[]) {
    if (!markingCompletedKid) return
    for (const s of surahs) {
      await markSurahAlreadyCompleted(markingCompletedKid.id, s.number, s.numberOfAyahs)
      // Badge only, no stars — this is backfilling history, not a real
      // practice event (see gamification.ts's checkAndAwardSurahCompleteBadge).
      await checkAndAwardSurahCompleteBadge(markingCompletedKid.id, s.number)
    }
    if (kids) await loadAssignments(kids)
  }

  async function handlePickRevision(surahNumbers: number[]) {
    if (!revisingKid) return
    for (const surahNumber of surahNumbers) {
      await flagSurahForRevision(revisingKid.id, surahNumber)
    }
  }

  function switchToKidMode() {
    // KidPicker locks the parent gate itself once it has actually mounted at
    // /kids — locking here instead would race with this navigation (the
    // context update can be seen by RequireParentUnlock while still matched
    // to /parent, bouncing through the PIN screen before /kids is reached).
    navigate('/kids')
  }

  function goToSettings() {
    playTap()
    navigate('/parent/settings')
  }

  function goToQaida() {
    playTap()
    navigate('/parent/qaida')
  }

  if (kids === null) return <LoadingScreen />

  return (
    <div className="animate-fade-in-up mx-auto flex min-h-screen max-w-2xl flex-col gap-6 bg-gradient-to-b from-slate-50 to-white px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="" className="h-9 w-9 rounded-lg shadow-sm shadow-emerald-900/10" />
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Assalamu Alaikum, {getDisplayName(user)}</h1>
            <p className="flex items-center gap-1.5 text-sm text-slate-500">
              Here's how the family is doing.
              {isLive && (
                <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  Live
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ModeToggle mode="parent" onSwitch={switchToKidMode} />
          <button
            type="button"
            onClick={goToQaida}
            aria-label="Qaida content"
            title="Qaida content"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-200 active:scale-90"
          >
            <PenLine className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goToSettings}
            aria-label="Settings"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-200 active:scale-90"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </div>

      {!hasPin() && (
        <div className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-800">
          Set a Parent PIN to protect Parent Mode →{' '}
          <button type="button" onClick={goToSettings} className="font-semibold underline">
            Settings
          </button>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold text-slate-700">Kids</h2>
        {kids.length === 0 ? (
          <p className="text-slate-500">
            No kids yet —{' '}
            <button type="button" onClick={goToSettings} className="underline">
              add one in Settings
            </button>
            .
          </p>
        ) : (
          <div className="flex flex-wrap justify-center gap-4">
            {kids.map((kid) => (
              <KidCard
                key={kid.id}
                kid={kid}
                onClick={() => navigate(`/kids/${kid.id}/home`)}
                reciterName={reciterNames[kid.preferred_reciter]}
                streakDays={streaksByKid[kid.id]}
                title={titlesByKid[kid.id]}
              />
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold text-slate-700">Assignment</h2>
        {assignmentsLoading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : kids.length === 0 ? (
          <p className="text-slate-500">Add a kid first to assign a surah.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {kids.map((kid) => {
              const assignment = assignments[kid.id] ?? null
              const surahMeta = assignment ? (surahMetaByNumber[assignment.surah_number] ?? null) : null
              const memorizedCount = assignment ? (memorizedCounts[`${kid.id}:${assignment.surah_number}`] ?? 0) : 0
              const nextSurahNumber = suggestedNextSurah(assignment)
              const suggestedSurahMeta = nextSurahNumber ? (surahMetaByNumber[nextSurahNumber] ?? null) : null
              return (
                <AssignmentStatus
                  key={kid.id}
                  kid={kid}
                  assignment={assignment}
                  surahMeta={surahMeta}
                  suggestedSurahMeta={suggestedSurahMeta}
                  memorizedCount={memorizedCount}
                  practicedToday={practicedTodayByKid[kid.id] ?? false}
                  reciterName={reciterNames[kid.preferred_reciter]}
                  onAssign={() => setAssigningKid(kid)}
                  onMarkCompleted={() => setMarkingCompletedKid(kid)}
                  onPickRevision={() => setRevisingKid(kid)}
                  onViewProgress={() => setViewingProgressKid(kid)}
                  onViewNotes={() => setNotesKid(kid)}
                />
              )
            })}
          </ul>
        )}
      </section>

      {assigningKid &&
        (() => {
          const assignment = assignments[assigningKid.id] ?? null
          const isMastered = assignment?.status === 'mastered'
          const nextSurahNumber = suggestedNextSurah(assignment)
          const initialSurahNumber = isMastered ? (nextSurahNumber ?? undefined) : assignment?.surah_number
          return (
            <SurahPicker
              kidId={assigningKid.id}
              initialSurahNumber={initialSurahNumber}
              isSuggestion={isMastered && nextSurahNumber !== null}
              initialTarget={assignment?.daily_ayah_target}
              initialPeriod={assignment?.target_period}
              initialStartAyah={!isMastered ? (assignment?.start_ayah ?? undefined) : undefined}
              initialEndAyah={!isMastered ? (assignment?.end_ayah ?? undefined) : undefined}
              onAssign={handleAssign}
              onClose={() => setAssigningKid(null)}
            />
          )
        })()}

      {markingCompletedKid && (
        <MarkCompletedSurahs
          kidId={markingCompletedKid.id}
          onConfirm={handleMarkCompleted}
          onClose={() => setMarkingCompletedKid(null)}
        />
      )}

      {revisingKid && (
        <RevisionPicker kidId={revisingKid.id} onConfirm={handlePickRevision} onClose={() => setRevisingKid(null)} />
      )}

      {viewingProgressKid && (
        <ProgressCalendar
          kidId={viewingProgressKid.id}
          kidName={viewingProgressKid.name}
          onClose={() => setViewingProgressKid(null)}
        />
      )}

      {notesKid &&
        (() => {
          const assignment = assignments[notesKid.id] ?? null
          const surahMeta = assignment ? (surahMetaByNumber[assignment.surah_number] ?? null) : null
          if (!assignment || !surahMeta) return null
          return (
            <SurahNotes
              kidId={notesKid.id}
              surahNumber={assignment.surah_number}
              surahName={surahMeta.englishName}
              onClose={() => setNotesKid(null)}
            />
          )
        })()}

      {user && !hasCustomName(user) && <WelcomeNamePrompt suggestedName={getDisplayName(user)} />}
    </div>
  )
}
