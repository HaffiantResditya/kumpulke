-- ==============================================================================
-- Kumpulke - PostgreSQL Database Schema & Security Definition
-- Platform: Supabase PostgreSQL (Region Singapore)
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TABLE DEFINITIONS

-- 2.1 Table: public.goals (Target Tabungan)
CREATE TABLE IF NOT EXISTS public.goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Lainnya',
    target_amount BIGINT NOT NULL CHECK (target_amount > 0),
    current_amount BIGINT NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
    target_date DATE NULL,
    image_url TEXT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    completed_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.2 Table: public.saving_logs (Riwayat Setor & Tarik)
CREATE TABLE IF NOT EXISTS public.saving_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    goal_id UUID NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('deposit', 'withdraw')),
    amount BIGINT NOT NULL CHECK (amount > 0),
    note TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_goals_user_id ON public.goals(user_id);
CREATE INDEX IF NOT EXISTS idx_goals_status ON public.goals(status);
CREATE INDEX IF NOT EXISTS idx_saving_logs_goal_id ON public.saving_logs(goal_id);
CREATE INDEX IF NOT EXISTS idx_saving_logs_user_id ON public.saving_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_saving_logs_created_at ON public.saving_logs(created_at DESC);

-- 4. ROW LEVEL SECURITY (RLS) POLICIES

-- 4.1 Enable RLS
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saving_logs ENABLE ROW LEVEL SECURITY;

-- 4.2 Policies for public.goals
DROP POLICY IF EXISTS "Users can view their own goals" ON public.goals;
CREATE POLICY "Users can view their own goals"
    ON public.goals FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own goals" ON public.goals;
CREATE POLICY "Users can create their own goals"
    ON public.goals FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own goals" ON public.goals;
CREATE POLICY "Users can update their own goals"
    ON public.goals FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own goals" ON public.goals;
CREATE POLICY "Users can delete their own goals"
    ON public.goals FOR DELETE
    USING (auth.uid() = user_id);

-- 4.3 Policies for public.saving_logs
DROP POLICY IF EXISTS "Users can view their own saving logs" ON public.saving_logs;
CREATE POLICY "Users can view their own saving logs"
    ON public.saving_logs FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own saving logs" ON public.saving_logs;
CREATE POLICY "Users can insert their own saving logs"
    ON public.saving_logs FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own saving logs" ON public.saving_logs;
CREATE POLICY "Users can delete their own saving logs"
    ON public.saving_logs FOR DELETE
    USING (auth.uid() = user_id);

-- 5. ATOMIC TRANSACTION FUNCTION (PostgreSQL RPC)
-- Menangani setor/tarik, validasi saldo, pencatatan log, dan auto-complete/reactivate
CREATE OR REPLACE FUNCTION public.record_saving_transaction(
    p_goal_id UUID,
    p_type TEXT,
    p_amount BIGINT,
    p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_user_id UUID;
    v_current_amount BIGINT;
    v_target_amount BIGINT;
    v_status TEXT;
    v_new_amount BIGINT;
    v_log_id UUID;
BEGIN
    -- Validasi user auth
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Akses ditolak: Pengguna belum terautentikasi.';
    END IF;

    -- Validasi input
    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Nominal transaksi harus lebih besar dari 0.';
    END IF;

    IF p_type NOT IN ('deposit', 'withdraw') THEN
        RAISE EXCEPTION 'Tipe transaksi tidak valid (harus deposit atau withdraw).';
    END IF;

    -- Kunci dan baca data goal
    SELECT current_amount, target_amount, status
    INTO v_current_amount, v_target_amount, v_status
    FROM public.goals
    WHERE id = p_goal_id AND user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Target tabungan tidak ditemukan atau bukan milik Anda.';
    END IF;

    IF v_status = 'cancelled' THEN
        RAISE EXCEPTION 'Target tabungan ini sudah dibatalkan dan tidak dapat diubah lagi.';
    END IF;

    -- Hitung saldo baru
    IF p_type = 'deposit' THEN
        v_new_amount := v_current_amount + p_amount;
    ELSE -- withdraw
        IF v_current_amount < p_amount THEN
            RAISE EXCEPTION 'Saldo tidak mencukupi untuk melakukan penarikan sebesar Rp % (Saldo saat ini: Rp %).', p_amount, v_current_amount;
        END IF;
        v_new_amount := v_current_amount - p_amount;
    END IF;

    -- Tambah catatan ke saving_logs
    INSERT INTO public.saving_logs (goal_id, user_id, type, amount, note, created_at)
    VALUES (p_goal_id, v_user_id, p_type, p_amount, p_note, timezone('utc'::text, now()))
    RETURNING id INTO v_log_id;

    -- Update saldo dan status target secara otomatis
    IF v_new_amount >= v_target_amount THEN
        -- Target tercapai (completed)
        UPDATE public.goals
        SET current_amount = v_new_amount,
            status = 'completed',
            completed_at = COALESCE(completed_at, timezone('utc'::text, now())),
            updated_at = timezone('utc'::text, now())
        WHERE id = p_goal_id;
    ELSE
        -- Target masih berjalan (active) - jika sebelumnya completed lalu ditarik, status kembali active
        UPDATE public.goals
        SET current_amount = v_new_amount,
            status = 'active',
            completed_at = NULL,
            updated_at = timezone('utc'::text, now())
        WHERE id = p_goal_id;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'log_id', v_log_id,
        'new_current_amount', v_new_amount,
        'target_amount', v_target_amount,
        'status', CASE WHEN v_new_amount >= v_target_amount THEN 'completed' ELSE 'active' END
    );
END;
$$;

-- 6. SUPABASE STORAGE SETUP (Bucket: goal-images)
-- Catatan: Dapat dijalankan pada SQL Editor Supabase untuk inisialisasi bucket & policy otomatis

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'goal-images', 
    'goal-images', 
    true, 
    5242880, -- 5 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

-- Storage RLS Policies
DROP POLICY IF EXISTS "Public can view goal images" ON storage.objects;
CREATE POLICY "Public can view goal images"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'goal-images');

DROP POLICY IF EXISTS "Authenticated users can upload goal images" ON storage.objects;
CREATE POLICY "Authenticated users can upload goal images"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'goal-images' 
        AND auth.role() = 'authenticated'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

DROP POLICY IF EXISTS "Users can update their own goal images" ON storage.objects;
CREATE POLICY "Users can update their own goal images"
    ON storage.objects FOR UPDATE
    USING (
        bucket_id = 'goal-images' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

DROP POLICY IF EXISTS "Users can delete their own goal images" ON storage.objects;
CREATE POLICY "Users can delete their own goal images"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'goal-images' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

-- 7. AUTO-CONFIRM USER TRIGGER
-- Memastikan semua pengguna yang mendaftar dari aplikasi mobile langsung aktif otomatis tanpa perlu verifikasi email
CREATE OR REPLACE FUNCTION public.auto_confirm_user()
RETURNS TRIGGER AS $$
BEGIN
    NEW.email_confirmed_at = COALESCE(NEW.email_confirmed_at, timezone('utc'::text, now()));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_auto_confirm ON auth.users;
CREATE TRIGGER on_auth_user_auto_confirm
    BEFORE INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.auto_confirm_user();

-- Aktifkan semua akun yang sebelumnya sempat tertahan belum terverifikasi
UPDATE auth.users SET email_confirmed_at = timezone('utc'::text, now()) WHERE email_confirmed_at IS NULL;


