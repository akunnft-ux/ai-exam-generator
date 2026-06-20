-- ============================================
-- AI Exam Generator — Database Schema
-- ============================================

-- 1. EXTENSIONS
-- ============================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. CUSTOM TYPES
-- ============================================
CREATE TYPE soal_tipe AS ENUM ('pilihan_ganda', 'isian_singkat', 'esai');
CREATE TYPE soal_tingkat AS ENUM ('biasa', 'hots');

-- 3. TABLES
-- ============================================

-- 3.1 Profiles
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3.2 Question Sets
CREATE TABLE question_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  jenjang TEXT NOT NULL CHECK (jenjang IN ('SD', 'SMP', 'SMA')),
  mapel TEXT NOT NULL,
  bab TEXT NOT NULL,
  sub_bab TEXT,
  sekolah TEXT NOT NULL,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  total_soal_biasa INT NOT NULL DEFAULT 0,
  total_soal_hots INT NOT NULL DEFAULT 0,
  total_pg INT NOT NULL DEFAULT 0,
  total_isian INT NOT NULL DEFAULT 0,
  total_esai INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3.3 Questions
CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_set_id UUID NOT NULL REFERENCES question_sets(id) ON DELETE CASCADE,
  tipe soal_tipe NOT NULL,
  tingkat soal_tingkat NOT NULL,
  nomor INT NOT NULL,
  pertanyaan TEXT NOT NULL,
  pilihan JSONB,
  jawaban TEXT NOT NULL,
  pembahasan TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3.4 Guest Usage (rate limiting)
CREATE TABLE guest_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  count INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(ip_address, date)
);

-- 4. INDEXES
-- ============================================
CREATE INDEX idx_question_sets_user_id ON question_sets(user_id);
CREATE INDEX idx_question_sets_created_at ON question_sets(created_at DESC);
CREATE INDEX idx_questions_question_set_id ON questions(question_set_id);
CREATE INDEX idx_questions_tipe ON questions(tipe);
CREATE UNIQUE INDEX idx_questions_unique_nomor ON questions(question_set_id, nomor);
CREATE INDEX idx_guest_usage_ip_date ON guest_usage(ip_address, date);

-- 5. CONSTRAINTS
-- ============================================
ALTER TABLE questions ADD CONSTRAINT check_pilihan_ganda
  CHECK (
    (tipe = 'pilihan_ganda' AND pilihan IS NOT NULL AND jsonb_array_length(pilihan) >= 2)
    OR
    (tipe != 'pilihan_ganda')
  );

ALTER TABLE questions ADD CONSTRAINT check_isian_pendek
  CHECK (
    (tipe != 'isian_singkat' OR length(jawaban) <= 200)
  );

-- 6. TRIGGERS
-- ============================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_question_sets_updated_at
  BEFORE UPDATE ON question_sets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- 7. ROW LEVEL SECURITY
-- ============================================

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE guest_usage ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users can read own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Question Sets (owner only)
CREATE POLICY "Owner can select question sets"
  ON question_sets FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Owner can insert question sets"
  ON question_sets FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner can update question sets"
  ON question_sets FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner can delete question sets"
  ON question_sets FOR DELETE
  USING (auth.uid() = user_id);

-- Questions (via question_set ownership)
CREATE POLICY "Owner can select questions"
  ON questions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM question_sets
      WHERE question_sets.id = questions.question_set_id
      AND question_sets.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can insert questions"
  ON questions FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM question_sets
      WHERE question_sets.id = questions.question_set_id
      AND question_sets.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can update questions"
  ON questions FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM question_sets
      WHERE question_sets.id = questions.question_set_id
      AND question_sets.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can delete questions"
  ON questions FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM question_sets
      WHERE question_sets.id = questions.question_set_id
      AND question_sets.user_id = auth.uid()
    )
  );

-- Guest Usage (service role only)
CREATE POLICY "Service role only"
  ON guest_usage FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role');
