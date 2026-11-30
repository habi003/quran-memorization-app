-- Unit 2 ("المدود"), Lesson 4 ("الدرس الرابع" — still within the "المد
-- بالياء" subsection started at Lesson 1), page 30 of the family's
-- physical copy (per the parent — the PDF scan's own page footer reads
-- one higher, so there's a one-page offset between the scan and the
-- physical book somewhere before this point; worth a glance since the
-- already-seeded Lesson 3 migration is also recorded as page 30) —
-- transcribed from a photo of the page. The topic is the
-- "small yaa" (ے) specific to Qur'anic script (الياء المدية الصغيرة
-- الخاصة بالرسم القرآنى) — a silent connecting yaa written after a
-- kasra-ha that Qur'anic orthography shows but imla'i spelling omits.
-- The physical book's examples carry that small raised-yaa glyph; it's
-- stored here with plain kasra spelling instead (no silent letter), since
-- (a) the app has no Qur'anic-script font configured — see CLAUDE.md's
-- Stack section, no @font-face/Amiri-type font anywhere in the repo — so
-- the special combining mark (U+06E6) would very likely render as a
-- missing-glyph box rather than the intended small yaa, and (b) read as
-- an isolated drill word (not continuing into the next word), the mark is
-- silent either way, so dropping it doesn't change how the word is
-- actually pronounced here. Flagging for the parent to compare against
-- the physical page before this is taught, same as any photo transcription.
insert into qaida_lessons (id, unit_id, lesson_number, title_ar, page_number, teacher_note_ar, order_index)
values (
  '22222222-0000-0000-0000-000000000004',
  (select id from qaida_units where unit_number = 2),
  4,
  'اَلْمَدُّ بِالْيَاءِ',
  30,
  'يعرف المتعلم أن الياء الصغيرة لا تأتي إلا في كلمات القرآن، وهى كالياء الكبيرة فى الزمن الصوتى، ولا تُنطق زيادة عند الوقف. ولا تنسَ (الاتساق الصوتي) مع مراجعة تدريبات الألف المدية الصغيرة صفحة (27).',
  (select coalesce(max(order_index), 0) + 1 from qaida_lessons)
);

insert into qaida_items (lesson_id, order_index, item_type, content) values
  ('22222222-0000-0000-0000-000000000004', 1, 'word_reading', '{"word": "وَقِيلِهِ"}'),
  ('22222222-0000-0000-0000-000000000004', 2, 'word_reading', '{"word": "شِيعَتِهِ"}'),
  ('22222222-0000-0000-0000-000000000004', 3, 'word_reading', '{"word": "لِصَاحِبِهِ"}'),
  ('22222222-0000-0000-0000-000000000004', 4, 'phrase_reading', '{"phrase": "هَٰذِهِ نَاقَةُ"}'),
  ('22222222-0000-0000-0000-000000000004', 5, 'phrase_reading', '{"phrase": "عَمَلَهُ فَرَآهُ"}'),
  ('22222222-0000-0000-0000-000000000004', 6, 'phrase_reading', '{"phrase": "سَنُعِيدُهَا سِيرَتَهَا"}'),
  ('22222222-0000-0000-0000-000000000004', 7, 'phrase_reading', '{"phrase": "وَصَحْبَتِهِ وَبَنِيهِ"}'),
  ('22222222-0000-0000-0000-000000000004', 8, 'phrase_reading', '{"phrase": "سَرَابِيلَ تَقِيكُمْ"}'),
  ('22222222-0000-0000-0000-000000000004', 9, 'phrase_reading', '{"phrase": "بَلَىٰ قَدِرِينَ"}'),
  ('22222222-0000-0000-0000-000000000004', 10, 'phrase_reading', '{"phrase": "وَلِيَ فِيهَا مَآرِبُ"}'),
  ('22222222-0000-0000-0000-000000000004', 11, 'phrase_reading', '{"phrase": "فِيهَا مَنَافِعُ وَمَشَارِبُ"}'),
  ('22222222-0000-0000-0000-000000000004', 12, 'phrase_reading', '{"phrase": "ءَايَاتُنَا فَنَسِيَهَا"}'),
  ('22222222-0000-0000-0000-000000000004', 13, 'phrase_reading', '{"phrase": "وَكُتُبِهِ وَرُسُلِهِ"}'),
  ('22222222-0000-0000-0000-000000000004', 14, 'phrase_reading', '{"phrase": "خَالِدِينَ فِيهَا"}'),
  ('22222222-0000-0000-0000-000000000004', 15, 'phrase_reading', '{"phrase": "كَذَٰلِكَ يُرِيهِمْ"}');
