-- The original schema gave qaida_lessons/qaida_items authenticated
-- select/insert/update but never delete — the parent entry screen being
-- built now needs to delete a lesson or item (e.g. undoing a typo), which
-- RLS would otherwise silently reject.
create policy "authenticated delete" on qaida_lessons
  for delete using (auth.role() = 'authenticated');

create policy "authenticated delete" on qaida_items
  for delete using (auth.role() = 'authenticated');
