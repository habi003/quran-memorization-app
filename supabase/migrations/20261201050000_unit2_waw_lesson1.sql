-- Unit 2 ("المدود"), Lesson 1 of the third madd subsection ("٣- المد
-- بالواو") — the book restarts "الدرس الأول" numbering at the start of
-- each madd-letter subsection (alif/yaa/waw), as it already did going
-- from the yaa subsection's Lesson 4 back to Lesson 1 here; lesson_number
-- is read straight off the page, same as the other Unit 2 lessons.
-- Page 31 of the family's physical copy (per the parent) — a letterform
-- drill (no "تدريب"/"أمثلة قرآنية" heading, just rows of tiles),
-- transcribed from a photo: each tile pairs a consonant+damma with its
-- waw-madd form (بُ / بُو), walking the standard hijaiyyah letter order.
-- Flagging for the parent to compare against the physical page before
-- this is taught.
insert into qaida_lessons (id, unit_id, lesson_number, title_ar, page_number, teacher_note_ar, order_index)
values (
  '22222222-0000-0000-0000-000000000005',
  (select id from qaida_units where unit_number = 2),
  1,
  'اَلْمَدُّ بِالْوَاوِ',
  31,
  'نقول: واو طبيعي (أو) ثم نجمع في النطق بين الحرف الممدود وغير الممدود لبيان الفرق بينهما في الزمن الصوتي، ثم نجمع في القراءة بين المدود الثلاثة (أ، ى، و) لتمكين المتعلم من أنواعه.',
  (select coalesce(max(order_index), 0) + 1 from qaida_lessons)
);

insert into qaida_items (lesson_id, order_index, item_type, content) values
  ('22222222-0000-0000-0000-000000000005', 1, 'letter_grid_drill', '{"tiles": ["أُ","أَوْ","بُ","بُو","تُ","تُو","ثُ","ثُو"]}'),
  ('22222222-0000-0000-0000-000000000005', 2, 'letter_grid_drill', '{"tiles": ["جُ","جُو","حُ","حُو","خُ","خُو","دُ","دُو"]}'),
  ('22222222-0000-0000-0000-000000000005', 3, 'letter_grid_drill', '{"tiles": ["ذُ","ذُو","رُ","رُو","زُ","زُو","سُ","سُو"]}'),
  ('22222222-0000-0000-0000-000000000005', 4, 'letter_grid_drill', '{"tiles": ["شُ","شُو","صُ","صُو","ضُ","ضُو","طُ","طُو"]}'),
  ('22222222-0000-0000-0000-000000000005', 5, 'letter_grid_drill', '{"tiles": ["ظُ","ظُو","عُ","عُو","غُ","غُو","فُ","فُو"]}'),
  ('22222222-0000-0000-0000-000000000005', 6, 'letter_grid_drill', '{"tiles": ["قُ","قُو","كُ","كُو","لُ","لُو","مُ","مُو"]}'),
  ('22222222-0000-0000-0000-000000000005', 7, 'letter_grid_drill', '{"tiles": ["نُ","نُو","هُ","هُو","وُ","وُو","يُ","يُو"]}');
