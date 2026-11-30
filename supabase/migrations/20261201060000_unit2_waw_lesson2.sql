-- Unit 2 ("المدود"), Lesson 2 of the "٣- المد بالواو" subsection, page 32
-- of the family's physical copy (per the parent) — transcribed from a photo of the page;
-- flagging for the parent to compare against the physical page before
-- this is taught, same as the other lessons in this batch. Two drills:
-- Tadreeb 1 pairs a
-- feminine/passive form carrying the waw madd with its shortened form
-- lacking it (كُونِي ← كُنْ), read right-to-left as printed; Tadreeb 2
-- ("أمثلة قرآنية") is a straight list of Qur'anic vocabulary words
-- containing the waw madd.
insert into qaida_lessons (id, unit_id, lesson_number, title_ar, page_number, teacher_note_ar, order_index)
values (
  '22222222-0000-0000-0000-000000000006',
  (select id from qaida_units where unit_number = 2),
  2,
  'اَلْمَدُّ بِالْوَاوِ',
  32,
  'نقرأ الكلمات في التدريب الأول مقطعين لا مقطع واحد ... ثم (مُو) ثم (هِنْ) ثم نجمع بينهما، ثم يعرف المتعلم بأن الحرف الذي عليه صفر مستدير لا ينطق مثل كلمة (يُغُوثُ)، ولا تنسَ القراءة اليومية لصفحة (18، 32).',
  (select coalesce(max(order_index), 0) + 1 from qaida_lessons)
);

insert into qaida_items (lesson_id, order_index, item_type, content) values
  ('22222222-0000-0000-0000-000000000006', 1, 'phrase_reading', '{"phrase": "كُونِي ← كُنْ"}'),
  ('22222222-0000-0000-0000-000000000006', 2, 'phrase_reading', '{"phrase": "قُولِي ← قُلْ"}'),
  ('22222222-0000-0000-0000-000000000006', 3, 'phrase_reading', '{"phrase": "صُومِي ← صُمْ"}'),
  ('22222222-0000-0000-0000-000000000006', 4, 'phrase_reading', '{"phrase": "تُوبِي ← تُبْ"}'),
  ('22222222-0000-0000-0000-000000000006', 5, 'phrase_reading', '{"phrase": "عُودِي ← عُدْ"}'),
  ('22222222-0000-0000-0000-000000000006', 6, 'phrase_reading', '{"phrase": "بُوحِي ← بُحْ"}'),
  ('22222222-0000-0000-0000-000000000006', 7, 'phrase_reading', '{"phrase": "شُوهِدَ ← شُهِدَ"}'),
  ('22222222-0000-0000-0000-000000000006', 8, 'phrase_reading', '{"phrase": "حُوسِبَ ← حُسِبَ"}'),
  ('22222222-0000-0000-0000-000000000006', 9, 'phrase_reading', '{"phrase": "لُوحِظَ ← لُحِظَ"}'),
  ('22222222-0000-0000-0000-000000000006', 10, 'word_reading', '{"word": "أُوتِيَ"}'),
  ('22222222-0000-0000-0000-000000000006', 11, 'word_reading', '{"word": "مُوهِنُ"}'),
  ('22222222-0000-0000-0000-000000000006', 12, 'word_reading', '{"word": "يُولِجُ"}'),
  ('22222222-0000-0000-0000-000000000006', 13, 'word_reading', '{"word": "طُوبَى"}'),
  ('22222222-0000-0000-0000-000000000006', 14, 'word_reading', '{"word": "نُودِيَ"}'),
  ('22222222-0000-0000-0000-000000000006', 15, 'word_reading', '{"word": "يَقُولُ"}'),
  ('22222222-0000-0000-0000-000000000006', 16, 'word_reading', '{"word": "رَسُولُ"}'),
  ('22222222-0000-0000-0000-000000000006', 17, 'word_reading', '{"word": "تُوبُوا"}'),
  ('22222222-0000-0000-0000-000000000006', 18, 'word_reading', '{"word": "دُونِ"}'),
  ('22222222-0000-0000-0000-000000000006', 19, 'word_reading', '{"word": "شُورَى"}'),
  ('22222222-0000-0000-0000-000000000006', 20, 'word_reading', '{"word": "أَخُوكَ"}'),
  ('22222222-0000-0000-0000-000000000006', 21, 'word_reading', '{"word": "هَارُونَ"}'),
  ('22222222-0000-0000-0000-000000000006', 22, 'word_reading', '{"word": "حُدُودُ"}'),
  ('22222222-0000-0000-0000-000000000006', 23, 'word_reading', '{"word": "يَغُوثُ"}'),
  ('22222222-0000-0000-0000-000000000006', 24, 'word_reading', '{"word": "يَحُورَ"}'),
  ('22222222-0000-0000-0000-000000000006', 25, 'word_reading', '{"word": "صُدُورُ"}'),
  ('22222222-0000-0000-0000-000000000006', 26, 'word_reading', '{"word": "أَكُونَ"}'),
  ('22222222-0000-0000-0000-000000000006', 27, 'word_reading', '{"word": "يُوسُفُ"}'),
  ('22222222-0000-0000-0000-000000000006', 28, 'word_reading', '{"word": "تَمُورُ"}'),
  ('22222222-0000-0000-0000-000000000006', 29, 'word_reading', '{"word": "نُورِثُ"}'),
  ('22222222-0000-0000-0000-000000000006', 30, 'word_reading', '{"word": "أَبُوهُمَا"}'),
  ('22222222-0000-0000-0000-000000000006', 31, 'word_reading', '{"word": "سَاهُونَ"}'),
  ('22222222-0000-0000-0000-000000000006', 32, 'word_reading', '{"word": "رُوحِنَا"}'),
  ('22222222-0000-0000-0000-000000000006', 33, 'word_reading', '{"word": "طَالُوتَ"}'),
  ('22222222-0000-0000-0000-000000000006', 34, 'word_reading', '{"word": "يُوثِقُ"}');
