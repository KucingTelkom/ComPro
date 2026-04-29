-- ==========================================
-- 1. ALTER TABLES (Menambahkan kolom yang kurang)
-- ==========================================

-- ALTER PROGRAMS
ALTER TABLE public.programs 
ADD COLUMN IF NOT EXISTS jenjang VARCHAR(50),
ADD COLUMN IF NOT EXISTS kelas_tersedia INT[],
ADD COLUMN IF NOT EXISTS single_pack_price NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS duration VARCHAR(255),
ADD COLUMN IF NOT EXISTS single_pack_duration VARCHAR(255),
ADD COLUMN IF NOT EXISTS single_pack_features TEXT[],
ADD COLUMN IF NOT EXISTS icon VARCHAR(50);

-- ALTER STUDENTS
ALTER TABLE public.students
ADD COLUMN IF NOT EXISTS jenjang VARCHAR(50),
ADD COLUMN IF NOT EXISTS kelas INT,
ADD COLUMN IF NOT EXISTS has_completed_level_test BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS total_sessions INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS paket_aktif_id INT,
ADD COLUMN IF NOT EXISTS paket_expiry TIMESTAMPTZ;

-- ALTER MATERIALS (Ubah constraint type agar mendukung 'quiz')
ALTER TABLE public.materials DROP CONSTRAINT IF EXISTS materials_type_check;
ALTER TABLE public.materials ADD COLUMN IF NOT EXISTS is_locked BOOLEAN DEFAULT false;
ALTER TABLE public.materials ADD COLUMN IF NOT EXISTS unlock_at TIMESTAMPTZ;
ALTER TABLE public.materials ADD COLUMN IF NOT EXISTS is_level_test BOOLEAN DEFAULT false;

-- ALTER TRYOUTS
ALTER TABLE public.tryouts
ADD COLUMN IF NOT EXISTS jenjang VARCHAR(50),
ADD COLUMN IF NOT EXISTS kelas INT,
ADD COLUMN IF NOT EXISTS mata_pelajaran VARCHAR(100),
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- ALTER QUESTIONS
ALTER TABLE public.questions
ADD COLUMN IF NOT EXISTS jenjang VARCHAR(50),
ADD COLUMN IF NOT EXISTS kelas INT,
ADD COLUMN IF NOT EXISTS mata_pelajaran VARCHAR(100);

-- ALTER SCHEDULES (tambah tipe hari dan durasi)
ALTER TABLE public.schedules
ADD COLUMN IF NOT EXISTS day_of_week VARCHAR(50),
ADD COLUMN IF NOT EXISTS duration VARCHAR(50);


-- ==========================================
-- 2. SEED DATA (Mengisi Tabel)
-- ==========================================

-- Hapus data lama agar tidak duplikat saat di-run ulang (opsional)
TRUNCATE TABLE public.questions CASCADE;
TRUNCATE TABLE public.tryouts CASCADE;
TRUNCATE TABLE public.materials CASCADE;
TRUNCATE TABLE public.programs CASCADE;

-- INSERT PROGRAMS
INSERT INTO public.programs (id, title, jenjang, kelas_tersedia, description, price, single_pack_price, duration, single_pack_duration, total_sessions, features, single_pack_features, icon) VALUES
(1, 'Bimbingan Belajar SD', 'SD', ARRAY[4,5,6], 'Program bimbingan belajar untuk siswa Sekolah Dasar kelas 1–6. Fokus pada penguatan dasar Matematika, Bahasa Indonesia, IPA, dan IPS dengan metode yang menyenangkan dan mudah dipahami.', 800000, 75000, 'Paket 20 Sesi', '1 Sesi (1 Jam 30 Menit)', 20, ARRAY['Matematika, Bahasa Indonesia, IPA, IPS', 'Metode belajar interaktif & menyenangkan', 'Latihan soal per bab', 'Persiapan UTS & UAS', 'Laporan progress bulanan'], ARRAY['1 Sesi bimbingan (1 jam 30 menit)', 'Pilih mata pelajaran', 'Materi per sesi'], 'book-open'),
(2, 'Bimbingan Belajar SMP', 'SMP', ARRAY[1,2,3], 'Program bimbingan belajar untuk siswa SMP kelas 7–9. Mencakup semua mata pelajaran inti dengan penekanan pada pemahaman konsep dan persiapan ujian sekolah serta ujian nasional.', 1200000, 100000, 'Paket 24 Sesi', '1 Sesi (1 Jam 30 Menit)', 24, ARRAY['Matematika, IPA, IPS, Bahasa Indonesia & Inggris', 'Latihan soal per bab & tryout', 'Persiapan UTS, UAS & Ujian Sekolah', 'Bimbingan personal 1-on-1', 'Laporan progress bulanan'], ARRAY['1 Sesi bimbingan (1 jam 30 menit)', 'Pilih mata pelajaran', 'Materi per sesi'], 'graduation-cap'),
(3, 'Bimbingan Belajar SMA', 'SMA', ARRAY[1,2,3], 'Program bimbingan belajar komprehensif untuk siswa SMA kelas 10–12. Mempersiapkan siswa menghadapi ujian sekolah, UTBK, dan seleksi masuk perguruan tinggi favorit.', 1800000, 150000, 'Paket 30 Sesi', '1 Sesi (1 Jam 30 Menit)', 30, ARRAY['Semua mata pelajaran utama SMA', 'Tryout UTBK & persiapan SNBT', 'Bimbingan personal 1-on-1', 'Latihan soal UN & persiapan UAS', 'Akses materi digital 24/7'], ARRAY['1 Sesi bimbingan (1 jam 30 menit)', 'Pilih mata pelajaran', 'Materi per sesi'], 'trophy');

-- Reset auto-increment sequence untuk programs
SELECT setval('programs_id_seq', (SELECT MAX(id) FROM programs));

-- INSERT MATERIALS
INSERT INTO public.materials (id, program_id, title, file_url, type, is_locked, is_level_test, unlock_at) VALUES
(99, 1, 'Test Level: Penilaian Awal SD', '/materials/test-level-sd.pdf', 'quiz', false, true, null),
(1, 1, 'Modul Matematika Dasar SD', '/materials/math-dasar-sd.pdf', 'document', false, false, null),
(2, 1, 'Video: Belajar Perkalian & Pembagian', '/materials/perkalian-sd.mp4', 'video', false, false, null),
(3, 1, 'Latihan Soal IPA: Makhluk Hidup', '/materials/ipa-sd-1.pdf', 'quiz', true, false, '2026-04-28T00:00:00Z'),
(4, 2, 'Modul Matematika SMP: Aljabar', '/materials/aljabar-smp.pdf', 'document', false, false, null),
(5, 2, 'Rangkuman IPA SMP: Sistem Pencernaan', '/materials/ipa-smp-1.pdf', 'document', false, false, null),
(6, 2, 'Video: Bahasa Inggris - Tenses Dasar', '/materials/english-tenses.mp4', 'video', true, false, '2026-05-02T00:00:00Z'),
(7, 3, 'Modul Matematika SMA: Trigonometri', '/materials/trigonometri-sma.pdf', 'document', false, false, null),
(8, 3, 'Video: Fisika SMA - Hukum Newton', '/materials/fisika-newton-sma.mp4', 'video', false, false, null),
(9, 3, 'Tryout Persiapan UTBK Sesi 1', '/materials/tryout-sma-1.pdf', 'quiz', true, false, '2026-05-05T00:00:00Z');

SELECT setval('materials_id_seq', (SELECT MAX(id) FROM materials));

-- INSERT TRYOUTS
INSERT INTO public.tryouts (id, program_id, title, jenjang, kelas, mata_pelajaran, duration_minutes, start_time, end_time, is_active) VALUES
(1, 1, 'Tryout Matematika SD Kelas 5', 'SD', 5, 'Matematika', 30, '2026-04-01T00:00:00Z', '2026-05-30T23:59:00Z', true),
(2, 2, 'Tryout IPA SMP Kelas 2', 'SMP', 2, 'IPA', 30, '2026-04-01T00:00:00Z', '2026-05-30T23:59:00Z', true),
(3, 3, 'Tryout Fisika SMA Kelas 2', 'SMA', 2, 'Fisika', 45, '2026-04-01T00:00:00Z', '2026-05-30T23:59:00Z', true);

SELECT setval('tryouts_id_seq', (SELECT MAX(id) FROM tryouts));

-- INSERT QUESTIONS
INSERT INTO public.questions (tryout_id, jenjang, kelas, mata_pelajaran, question_text, option_a, option_b, option_c, option_d, correct_answer) VALUES
(1, 'SD', 5, 'Matematika', 'Hasil dari 25 × 4 adalah ...', '80', '90', '100', '110', 'C'),
(1, 'SD', 5, 'Matematika', 'Planet terbesar dalam Tata Surya adalah ...', 'Mars', 'Jupiter', 'Saturnus', 'Bumi', 'B'),
(2, 'SMP', 2, 'IPA', 'Nilai dari √169 adalah ...', '11', '12', '13', '14', 'C'),
(2, 'SMP', 2, 'IPA', 'Rumus luas lingkaran adalah ...', '2πr', 'πr²', 'πd', '2πr²', 'B'),
(3, 'SMA', 2, 'Fisika', 'Turunan dari f(x) = 3x² + 2x - 1 adalah ...', '6x + 2', '3x + 2', '6x² + 2', '6x - 1', 'A'),
(3, 'SMA', 2, 'Fisika', 'Hukum Termodinamika I menyatakan tentang ...', 'Entropi', 'Kekekalan energi', 'Suhu nol mutlak', 'Entalpi', 'B');

-- CATATAN PENTING:
-- Untuk tabel users, students, schedules, dan feedbacks, sangat disarankan 
-- untuk tidak diisi manual dari SQL ini.
-- Karena id pada tabel users merujuk pada `auth.users` yang merupakan tabel internal Supabase
-- yang membutuhkan enkripsi password khusus.
-- Silakan daftarkan 1 user dari form pendaftaran website dan approve dari admin untuk membuat student.
