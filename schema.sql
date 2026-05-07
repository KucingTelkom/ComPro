-- ==========================================
-- SKEMA DATABASE LAMASIA (SUPABASE)
-- ==========================================

-- 1. USERS (Extends Supabase auth.users)
CREATE TABLE public.users (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(50) DEFAULT 'student' CHECK (role IN ('admin', 'student')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. PROGRAMS (Paket Belajar)
CREATE TABLE public.programs (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    price NUMERIC NOT NULL DEFAULT 0,
    total_sessions INT NOT NULL DEFAULT 0,
    features TEXT[], -- Array of features
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. REGISTRATIONS (Pendaftaran)
CREATE TABLE public.registrations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    program_id INT REFERENCES public.programs(id) ON DELETE CASCADE,
    payment_proof_url TEXT,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. STUDENTS (Data spesifik siswa aktif)
CREATE TABLE public.students (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE UNIQUE,
    program_id INT REFERENCES public.programs(id) ON DELETE SET NULL,
    remaining_sessions INT DEFAULT 0,
    joined_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. RENEWALS (Perpanjang Paket)
CREATE TABLE public.renewals (
    id SERIAL PRIMARY KEY,
    student_id INT REFERENCES public.students(id) ON DELETE CASCADE,
    program_id INT REFERENCES public.programs(id) ON DELETE CASCADE,
    payment_proof_url TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. MATERIALS (Materi Pembelajaran)
CREATE TABLE public.materials (
    id SERIAL PRIMARY KEY,
    program_id INT REFERENCES public.programs(id) ON DELETE CASCADE, -- (Opsional) Materi default untuk semua siswa di program ini
    title VARCHAR(255) NOT NULL,
    description TEXT,
    file_url TEXT NOT NULL,
    type VARCHAR(50) CHECK (type IN ('document', 'video')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6.5 MATERIAL ACCESS (Siapa saja yang bisa akses materi ini)
CREATE TABLE public.material_access (
    id SERIAL PRIMARY KEY,
    material_id INT REFERENCES public.materials(id) ON DELETE CASCADE,
    student_id INT REFERENCES public.students(id) ON DELETE CASCADE,
    UNIQUE(material_id, student_id)
);

-- 7. SCHEDULES (Jadwal Live Class / Sesi)
CREATE TABLE public.schedules (
    id SERIAL PRIMARY KEY,
    program_id INT REFERENCES public.programs(id) ON DELETE CASCADE, -- (Opsional) Jadwal default untuk program ini
    subject VARCHAR(255) NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    meeting_link TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7.5 SCHEDULE ACCESS (Siapa saja siswa yang dijadwalkan)
CREATE TABLE public.schedule_access (
    id SERIAL PRIMARY KEY,
    schedule_id INT REFERENCES public.schedules(id) ON DELETE CASCADE,
    student_id INT REFERENCES public.students(id) ON DELETE CASCADE,
    UNIQUE(schedule_id, student_id)
);

-- 8. FEEDBACKS
CREATE TABLE public.feedbacks (
    id SERIAL PRIMARY KEY,
    student_id INT REFERENCES public.students(id) ON DELETE CASCADE,
    admin_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. TRYOUTS
CREATE TABLE public.tryouts (
    id SERIAL PRIMARY KEY,
    program_id INT REFERENCES public.programs(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    jenjang VARCHAR(50),
    kelas INT,
    mata_pelajaran VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    start_time TIMESTAMPTZ, -- Kapan TO bisa mulai diakses
    end_time TIMESTAMPTZ,   -- Kapan TO ditutup
    duration_minutes INT NOT NULL DEFAULT 120,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. QUESTIONS (Bank Soal)
CREATE TABLE public.questions (
    id SERIAL PRIMARY KEY,
    jenjang VARCHAR(50),
    kelas INT,
    mata_pelajaran VARCHAR(100),
    topik VARCHAR(255),
    tingkat_kesulitan VARCHAR(20) DEFAULT 'sedang' CHECK (tingkat_kesulitan IN ('mudah', 'sedang', 'sulit')),
    tipe_soal VARCHAR(50) DEFAULT 'pilgan' CHECK (tipe_soal IN ('pilgan', 'isian', 'esai')),
    question_text TEXT NOT NULL,
    image_url TEXT, -- Opsional jika ada gambar di soal
    option_a TEXT,
    option_b TEXT,
    option_c TEXT,
    option_d TEXT,
    option_e TEXT,
    correct_answer TEXT,
    explanation TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10b. EXAM QUESTIONS (Relasi soal dengan tryout/kuis)
CREATE TABLE public.exam_questions (
    id SERIAL PRIMARY KEY,
    tryout_id INT REFERENCES public.tryouts(id) ON DELETE CASCADE,
    question_id INT REFERENCES public.questions(id) ON DELETE CASCADE,
    order_num INT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(tryout_id, question_id)
);

-- 11. TRYOUT ATTEMPTS (Hasil pengerjaan siswa)
CREATE TABLE public.tryout_attempts (
    id SERIAL PRIMARY KEY,
    student_id INT REFERENCES public.students(id) ON DELETE CASCADE,
    tryout_id INT REFERENCES public.tryouts(id) ON DELETE CASCADE,
    start_time TIMESTAMPTZ DEFAULT NOW(),
    end_time TIMESTAMPTZ,
    score NUMERIC,
    status VARCHAR(50) DEFAULT 'ongoing' CHECK (status IN ('ongoing', 'completed'))
);

-- 12. STUDENT ANSWERS (Jawaban Siswa per Soal)
CREATE TABLE public.student_answers (
    id SERIAL PRIMARY KEY,
    attempt_id INT REFERENCES public.tryout_attempts(id) ON DELETE CASCADE,
    question_id INT REFERENCES public.questions(id) ON DELETE CASCADE,
    student_answer TEXT,
    is_correct BOOLEAN,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(attempt_id, question_id)
);

-- 12. TRYOUT ANSWERS (Jawaban detail siswa)
CREATE TABLE public.tryout_answers (
    id SERIAL PRIMARY KEY,
    attempt_id INT REFERENCES public.tryout_attempts(id) ON DELETE CASCADE,
    question_id INT REFERENCES public.questions(id) ON DELETE CASCADE,
    selected_answer VARCHAR(1) CHECK (selected_answer IN ('A', 'B', 'C', 'D', 'E')),
    is_correct BOOLEAN,
    UNIQUE(attempt_id, question_id)
);
