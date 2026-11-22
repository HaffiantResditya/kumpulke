-- ==============================================================================
-- Kumpulke - Seed Data Demo / Testing
-- Jalankan skrip ini SETELAH mendaftar minimal 1 user di Supabase Auth
-- ==============================================================================

DO $$
DECLARE
    v_user_id UUID;
    v_goal_ps5 UUID;
    v_goal_emergency UUID;
    v_goal_japan UUID;
BEGIN
    -- Ambil user pertama yang terdaftar di auth.users
    SELECT id INTO v_user_id FROM auth.users ORDER BY created_at ASC LIMIT 1;

    IF v_user_id IS NULL THEN
        RAISE NOTICE 'Belum ada user yang terdaftar di auth.users. Silakan register akun terlebih dahulu di aplikasi mobile.';
        RETURN;
    END IF;

    -- 1. Target 1: PlayStation 5 (Kategori: Gadget - Berjalan ~60%)
    INSERT INTO public.goals (id, user_id, title, category, target_amount, current_amount, target_date, status, created_at)
    VALUES (
        uuid_generate_v4(),
        v_user_id,
        'PlayStation 5 Disc Edition',
        'Gadget',
        20000000,
        12000000,
        (CURRENT_DATE + INTERVAL '60 days')::DATE,
        'active',
        timezone('utc'::text, now() - INTERVAL '30 days')
    )
    RETURNING id INTO v_goal_ps5;

    -- Riwayat transaksi PlayStation 5
    INSERT INTO public.saving_logs (goal_id, user_id, type, amount, note, created_at) VALUES
    (v_goal_ps5, v_user_id, 'deposit', 5000000, 'Tabungan awal dari bonus akhir tahun', timezone('utc'::text, now() - INTERVAL '25 days')),
    (v_goal_ps5, v_user_id, 'deposit', 4000000, 'Gaji bulanan disisihkan', timezone('utc'::text, now() - INTERVAL '15 days')),
    (v_goal_ps5, v_user_id, 'deposit', 3000000, 'Side project freelance', timezone('utc'::text, now() - INTERVAL '5 days'));

    -- 2. Target 2: Dana Darurat (Kategori: Dana Darurat - Sudah Tercapai 100%)
    INSERT INTO public.goals (id, user_id, title, category, target_amount, current_amount, target_date, status, completed_at, created_at)
    VALUES (
        uuid_generate_v4(),
        v_user_id,
        'Dana Darurat 3 Bulan',
        'Dana Darurat',
        10000000,
        10000000,
        (CURRENT_DATE - INTERVAL '5 days')::DATE,
        'completed',
        timezone('utc'::text, now() - INTERVAL '3 days'),
        timezone('utc'::text, now() - INTERVAL '60 days')
    )
    RETURNING id INTO v_goal_emergency;

    INSERT INTO public.saving_logs (goal_id, user_id, type, amount, note, created_at) VALUES
    (v_goal_emergency, v_user_id, 'deposit', 5000000, 'Pindahan tabungan lama', timezone('utc'::text, now() - INTERVAL '50 days')),
    (v_goal_emergency, v_user_id, 'deposit', 5000000, 'Alokasi THR', timezone('utc'::text, now() - INTERVAL '3 days'));

    -- 3. Target 3: Liburan ke Jepang (Kategori: Liburan - Baru Berjalan 12.5%)
    INSERT INTO public.goals (id, user_id, title, category, target_amount, current_amount, target_date, status, created_at)
    VALUES (
        uuid_generate_v4(),
        v_user_id,
        'Liburan ke Tokyo & Kyoto',
        'Liburan',
        25000000,
        3125000,
        (CURRENT_DATE + INTERVAL '180 days')::DATE,
        'active',
        timezone('utc'::text, now() - INTERVAL '10 days')
    )
    RETURNING id INTO v_goal_japan;

    INSERT INTO public.saving_logs (goal_id, user_id, type, amount, note, created_at) VALUES
    (v_goal_japan, v_user_id, 'deposit', 3125000, 'DP tiket pesawat promo', timezone('utc'::text, now() - INTERVAL '10 days'));

    RAISE NOTICE 'Seed data berhasil dimasukkan untuk user ID: %', v_user_id;
END $$;

