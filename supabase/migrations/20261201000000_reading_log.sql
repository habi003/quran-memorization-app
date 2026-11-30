-- Tracks how many Qaida items a kid has completed on a given day — the
-- reading track's equivalent of assignments.daily_ayah_target, needed
-- because nothing else in the reading schema has a per-item historical
-- timestamp (kid_reading_position is a single current pointer, not a log;
-- reading_progress is keyed per lesson, not per item).
create table reading_log (
  kid_id uuid not null references kids(id) on delete cascade,
  date date not null,
  items_completed int not null default 0,
  primary key (kid_id, date)
);

alter table reading_log enable row level security;
create policy "owner access via kid" on reading_log
  for all using (
    exists (select 1 from kids where kids.id = reading_log.kid_id and kids.owner_id = auth.uid())
  );
