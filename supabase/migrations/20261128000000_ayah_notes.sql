-- Lets a parent attach a short note to a specific ayah (e.g. "struggled with
-- tajweed here, revisit") that the kid can also see while practicing or
-- revising that ayah. One editable note per kid+surah+ayah, not a thread —
-- writing again replaces the previous note rather than appending.
create table ayah_notes (
  kid_id uuid not null references kids(id),
  surah_number int not null,
  ayah_number int not null,
  note text not null,
  updated_at timestamptz not null default now(),
  primary key (kid_id, surah_number, ayah_number)
);

alter table ayah_notes enable row level security;
create policy "owner access via kid" on ayah_notes
  for all using (
    exists (select 1 from kids where kids.id = ayah_notes.kid_id and kids.owner_id = auth.uid())
  );
