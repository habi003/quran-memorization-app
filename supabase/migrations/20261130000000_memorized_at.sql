-- memorization_progress.last_reviewed_at serves two different purposes
-- today, and they conflict: it's the signal for "which mastered surah is
-- most overdue for revision" (getSurahsForReview, flagSurahForRevision), but
-- it's also what computeTodaysSet reads to decide "was this ayah completed
-- within the current daily/weekly period." Revising an ayah that belongs to
-- the *current, not-yet-mastered* assignment (via "Revise {surah} from the
-- start" on the done-for-period screen) bumps last_reviewed_at to today —
-- which then makes computeTodaysSet think that ayah was *freshly memorized*
-- today, artificially re-filling an already-exhausted period's quota and
-- blocking new ayahs, even though nothing new was actually memorized.
--
-- memorized_at splits this out: set once, the first time an ayah's status
-- becomes 'memorized', and never touched again afterward — a trigger (not
-- client code) enforces this regardless of which write path touches the
-- row, the same reasoning as the stars_balance trigger.
alter table memorization_progress add column memorized_at timestamptz;

create or replace function set_memorized_at()
returns trigger as $$
begin
  if new.status = 'memorized' then
    if TG_OP = 'UPDATE' then
      new.memorized_at := coalesce(old.memorized_at, now());
    else
      new.memorized_at := coalesce(new.memorized_at, now());
    end if;
  end if;
  return new;
end;
$$ language plpgsql;

create trigger memorization_progress_set_memorized_at
before insert or update on memorization_progress
for each row execute function set_memorized_at();
