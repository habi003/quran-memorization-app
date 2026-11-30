-- Reading track content seed, per PROJECT_SPEC.md §4.3/§6: the 7 fixed
-- units from the book's table of contents (structural reference data that
-- never changes, unlike lesson/item content which is digitized
-- incrementally as the teacher progresses), plus one worked lesson (Unit 1,
-- Lesson 1) to seed the "add lesson" entry UI against and give the reading
-- track something real to show immediately. Units are inserted with fixed
-- ids so Lesson 1 can reference Unit 1 directly within this same migration.

insert into qaida_units (id, unit_number, title_ar) values
  ('11111111-0000-0000-0000-000000000001', 1, 'الحركات'),
  (gen_random_uuid(), 2, 'المدود'),
  (gen_random_uuid(), 3, 'السكون'),
  (gen_random_uuid(), 4, 'التنوين'),
  (gen_random_uuid(), 5, 'الشدة'),
  (gen_random_uuid(), 6, 'أحكام ترتيل القرآن'),
  (gen_random_uuid(), 7, 'الرسم القرآني والرسم الإملائي');

insert into qaida_lessons (id, unit_id, lesson_number, title_ar, order_index) values
  ('11111111-0000-0000-0000-000000000011', '11111111-0000-0000-0000-000000000001', 1, 'الحروف بحركة الفتح', 1);

insert into qaida_items (lesson_id, order_index, item_type, content) values
  ('11111111-0000-0000-0000-000000000011', 1, 'letter_word_pair', '{"tile": "بَ", "word": "بَيْت", "meaning_en": "house", "icon_key": "home"}'),
  ('11111111-0000-0000-0000-000000000011', 2, 'letter_word_pair', '{"tile": "تَ", "word": "تَمْر", "meaning_en": "dates"}'),
  ('11111111-0000-0000-0000-000000000011', 3, 'letter_word_pair', '{"tile": "أَ", "word": "أَقْصَى", "meaning_en": "Al-Aqsa", "icon_key": "landmark"}'),
  ('11111111-0000-0000-0000-000000000011', 4, 'letter_word_pair', '{"tile": "ثَ", "word": "ثَلَّاجَة", "meaning_en": "fridge", "icon_key": "fridge"}'),
  ('11111111-0000-0000-0000-000000000011', 5, 'letter_word_pair', '{"tile": "جَ", "word": "جَمَل", "meaning_en": "camel"}'),
  ('11111111-0000-0000-0000-000000000011', 6, 'letter_word_pair', '{"tile": "حَ", "word": "حَمَامَة", "meaning_en": "dove", "icon_key": "bird"}'),
  ('11111111-0000-0000-0000-000000000011', 7, 'letter_grid_drill', '{"tiles": ["أَ","بَ","تَ","ثَ","جَ","حَ","خَ","دَ","ذَ","رَ","زَ","سَ"]}');
