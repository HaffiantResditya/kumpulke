# **Product Requirements Document (PRD): Kumpulke**

**Judul Formal Proyek:** *Rancang Bangun Aplikasi Mobile Pelacak Pencapaian dan Target Tabungan (Kumpulke) Berbasis Expo React Native dan Supabase*  
**Tagline:** *Kumpulkan Sedikit Demi Sedikit, Wujudkan Impianmu*  
**Tim Pengembang:** Kelompok 8 — AppArchitects (Satria Abdul R., Maheswara Hani R.K., Haffiant Resditya Akbar)  
**Identitas Aplikasi (Expo Slug / Package):** kumpulke / id.kumpulke.app  
**Lokasi Dokumen di Repositori:** docs/PRD.md  

---

## **1. Overview**

**Kumpulke** adalah aplikasi mobile pencatat target tabungan dan pencapaian finansial (*milestone tracker*) modern bergaya *FinTech* berbasis **Expo (React Native)** dan **Supabase** (*Backend-as-a-Service* berbasis PostgreSQL). Nama **Kumpulke** diambil dari bahasa Jawa yang berarti *"kumpulkan"*, mencerminkan semangat menyisihkan uang secara bertahap hingga impian terwujud.

Aplikasi dirancang dengan pendekatan *single-role* yang intuitif dan kaya visual. Pengguna dapat merencanakan pembelian barang impian—seperti membeli PlayStation 5 senilai Rp 20.000.000, dana darurat, maupun liburan—dengan **mengunggah foto barang impian langsung dari galeri** ponsel untuk meningkatkan motivasi menabung. 

Pengguna dapat menyisihkan maupun menarik dana secara fleksibel melalui modal *Quick Chips*, memantau progres tabungan melalui *progress bar*, mendapatkan rekomendasi nabung otomatis harian/bulanan, menganalisis statistik tren tabungan lewat grafik visual, meninjau riwayat mutasi global, serta merayakan pencapaian target otomatis (**Tercapai**) begitu dana menyentuh 100%. Dengan backend Supabase (*Auth, Database PostgreSQL, dan Storage*), aplikasi beroperasi secara aman, cepat, dan terisolasi per pengguna menggunakan *Row Level Security* (RLS).

---

## **2. Requirements**

### **2.1 Functional Requirements**

* **Autentikasi & Akun Pengguna:**
  * **Registrasi (Register):** Mendaftar akun baru dengan Nama Lengkap, Email, Nomor WhatsApp/HP, dan Kata Sandi via **Supabase Auth**. Metadata profil disimpan pada `raw_user_meta_data`.
  * **Masuk (Login) & Keluar (Logout):** Masuk via Email dan Kata Sandi dengan opsi *Ingat Saya*, serta dialog konfirmasi keluar (*Logout Confirmation Dialog*) di tab Profil.
* **Manajemen Target Pencapaian (CRUD Goals):**
  * **Tambah & Edit Target:** Pengguna dapat menentukan Nama Target (*PlayStation 5*), Nominal Target (auto-format Rupiah), Kategori (*Gadget, Otomotif, Liburan, Dana Darurat, Lainnya*), dan Tanggal Target (*deadline*, opsional).
  * **Unggah Foto Target Impian (opsional):** Pengguna dapat memilih dan mengunggah foto barang impian dari galeri perangkat (hingga 5 MB; format JPEG, PNG, WebP, HEIC). Jika tidak mengunggah foto, sistem otomatis menampilkan ikon kategori bawaan sebagai *fallback*.
  * **Hapus & Batalkan Target:** Menghapus target atau memindahkannya ke status batal (`cancelled`).
* **Pencatatan Tabungan Fleksibel (Setor & Tarik):**
  * **Setor (Deposit):** Menambah saldo target melalui input manual atau tombol nominal instan (*Quick Chips*: `+50rb`, `+100rb`, `+500rb`, `+1jt`) disertai catatan singkat (*"Sisihkan gaji bulanan"*).
  * **Tarik (Withdraw):** Mengurangi saldo target jika ada kebutuhan mendesak dengan validasi ketat agar saldo tidak menjadi negatif.
* **Kalkulasi Otomatis & Rekomendasi Rutin:**
  * Menghitung total dana terkumpul, sisa kekurangan dana, dan persentase progres secara *real-time*.
  * Kartu rekomendasi tabungan rutin: menghitung saran nominal yang harus disisihkan per hari atau per bulan berdasarkan sisa hari menuju tenggat waktu.
* **Deteksi Pencapaian Otomatis (*Auto-Complete*):**
  * Begitu saldo mencapai $\ge 100\%$, fungsi RPC PostgreSQL secara otomatis mengubah status target menjadi `completed`, mencatat waktu `completed_at`, dan menampilkan banner hijau perayaan *"🎉 SELAMAT! TARGET TERCAPAI"*.
  * Jika dana ditarik kembali di bawah 100%, sistem secara cerdas mengembalikan status menjadi `active`.
* **Penanganan Target Melewati Tenggat (*Overdue*):**
  * Mendeteksi langsung target aktif yang melewati `target_date` dengan lencana kuning amber **"Melewati Tenggat"** tanpa perlu cron job. Memberikan aksi: *Perpanjang Tenggat*, *Lanjutkan Menabung*, atau *Batalkan Target*.
* **Riwayat Aktivitas Tabungan Global:**
  * Tab khusus yang menampilkan daftar kronologis seluruh mutasi uang (setoran & penarikan) dari **semua target**, dilengkapi pencarian catatan, filter bulan (*e.g., November 2024*), dan filter kategori.
* **Analisis & Statistik Finansial:**
  * Tab visualisasi statistik menabung: filter periode (1 Bulan, 3 Bulan, 6 Bulan, 1 Tahun), total tabungan periode, diagram batang tren menabung, distribusi persentase kategori tabungan, serta kartu pencapaian/konsistensi menabung.

### **2.2 Non-Functional Requirements**

* **Kinerja (*Performance*):** Waktu respon API rata-rata di bawah 1,5 detik pada jaringan 4G via Supabase Cloud (Region Singapore).
* **Manajemen Media & Format HEIC:** Mendukung upload foto hingga **5 MB** dalam format **JPEG, PNG, WebP, dan HEIC**. Kompresi dilakukan di sisi client sebelum disimpan ke bucket Supabase Storage `goal-images`.
* **Keamanan (*Security*):** Autentikasi berbasis JWT token, penyimpanan sesi aman lokal (`expo-secure-store`), koneksi HTTPS terenkripsi, serta isolasi data multi-tenant ketat per `user_id` di level database dan storage via **Row Level Security (RLS)**.
* **Kegunaan (*Usability*):** Tampilan visual standar *FinTech* modern dengan 4 bilah navigasi bawah (*Bottom Navigation Bar*), format mata uang Rupiah otomatis (Rp 20.000.000), kontras warna jelas, dan alur pencatatan maksimal 2 ketukan.
* **Testabilitas (*Testability*):** Seluruh elemen input, tombol aksi, dan tab navigasi memiliki atribut `testID` untuk otomasi pengujian **Maestro Studio**.
* **Efisiensi Biaya:** 100% menggunakan arsitektur *free-tier* (Supabase BaaS, EAS Build, Maestro E2E, scrcpy).

---

## **3. Minimum Viable Product (MVP)**

### **3.1 Modul Fitur MVP**

| Modul Fitur | Deskripsi Fungsionalitas |
| :--- | :--- |
| **Autentikasi & Akun** | Register (Nama, Email, No. HP, Password), Login JWT, dan Logout dengan dialog konfirmasi. |
| **Tab 1: Target (Beranda)** | Ringkasan total tabungan terkumpul, filter chip (*Semua, Berjalan, Tercapai*), daftar kartu target impian berfoto/ikon dengan *progress bar*, dan FAB (+) Tambah Target. |
| **Tab 2: Riwayat Global** | Riwayat kronologis transaksi setor & tarik dari semua target, search bar catatan, filter bulan/kategori, dan banner total transaksi berjalan. |
| **Tab 3: Analisis Tabungan** | Kartu konsistensi menabung, total tabungan periode, grafik batang tren menabung 6 bulan, dan distribusi persentase kategori. |
| **Tab 4: Profil Pengguna** | Tampilan info profil (nama, email, no. HP), statistik target, dan tombol Keluar (Logout dialog). |
| **CRUD Target & Foto** | Form pembuatan/edit target: pratinjau foto target dari galeri (max 5MB, support HEIC), nominal, kategori, tanggal target, dan estimasi nabung rutin. |
| **Detail Target & Setor/Tarik** | Hero banner foto target, progress bar lebar, 2 tombol aksi (`+ Catat Tabungan` dan `- Tarik`), riwayat log per target, serta banner auto-complete perayaan. |
| **Modal Input Tabungan** | *Bottom Sheet* interaktif dengan angka Rupiah besar, Quick Chips (`+50rb`, `+100rb`, `+500rb`, `+1jt`), dan catatan singkat. |

### **3.2 Batasan Ruang Lingkup & Kriteria Selesai**

* **Batasan (*Out-of-Scope*):** Tanpa integrasi payment gateway bank/QRIS manual, tanpa panel admin multi-role, dan tanpa sinkronisasi rekening bank otomatis.
* **Kriteria Selesai (*Definition of Done*):**
  * Seluruh 4 tab bottom navigation dan alur form beroperasi mulus di Expo.
  * Transaksi setor dan tarik berjalan secara atomik melalui PostgreSQL RPC `record_saving_transaction`.
  * Foto target impian terunggah dengan aman ke bucket Supabase Storage `goal-images` dengan RLS aktif.
  * Pengujian end-to-end otomatis berhasil dieksekusi via Maestro Studio dan APK dapat didemokan via scrcpy.

---

## **4. Navigasi & Information Architecture (4 Tab)**

Aplikasi menggunakan arsitektur navigasi **Expo Router Bottom Tabs** yang terbagi dalam 4 tab utama:

```
[Kumpulke Mobile App]
  ├── (auth)
  │    ├── Login Screen
  │    └── Register Screen (Nama, Email, No. HP, Password)
  │
  ├── (tabs) - Bottom Navigation Bar
  │    ├── Tab 1: 🎯 Target (Beranda / Dashboard Utama)
  │    │           └── FAB (+) -> Modal / Screen Tambah Target
  │    ├── Tab 2: 📜 Riwayat (Aktivitas Transaksi Global & Filter)
  │    ├── Tab 3: 📊 Analisis (Grafik Tren Menabung & Distribusi Kategori)
  │    └── Tab 4: 👤 Profil (Info Akun, Ringkasan Milestone & Dialog Logout)
  │
  └── goals/
       ├── Form Tambah / Edit Target (dengan Image Picker Galeri)
       └── Detail Target (Progres, Banner Selesai, Riwayat Target, Bottom Sheet Setor/Tarik)
```

---

## **5. Arsitektur Teknis & Struktur Repositori**

### **5.1 Arsitektur Sistem**

```
+-------------------------------------------------------------+
| Mobile App — Kumpulke                                       |
| (Expo React Native + TypeScript + Expo Router Tabs)         |
| - 4 Bottom Tabs: Target, Riwayat, Analisis, Profil          |
| - Detail Target, Form Goals, & Bottom Sheet Modal           |
| - Image Picker (Galeri HP max 5 MB; JPG/PNG/WebP/HEIC)      |
| - Supabase Client SDK (@supabase/supabase-js)               |
+------------------------------+------------------------------+
                               | HTTPS / REST, Storage & RPC
                               v
+-------------------------------------------------------------+
| Supabase Cloud Platform (Region Singapore)                  |
| - Supabase Auth (Register, Login, Session JWT)              |
| - PostgREST Auto-API (Tabel goals & saving_logs)            |
| - Supabase Storage (Bucket Public: goal-images)             |
| - Row Level Security (Isolasi data & foto per user_id)      |
| - PostgreSQL RPC (Transaksi atomik record_saving_transaction)|
+------------------------------+------------------------------+
                               |
                               v
+-------------------------------------------------------------+
| PostgreSQL Database Engine                                  |
| - auth.users                                                |
| - public.goals (termasuk kolom image_url)                   |
| - public.saving_logs                                        |
| - storage.objects                                           |
+-------------------------------------------------------------+
```

### **5.2 Struktur Direktori Repositori**

```text
kumpulke/
├── docs/
│   └── PRD.md                       # Dokumen PRD Kumpulke
├── supabase/
│   ├── schema.sql                   # DDL Tabel, RLS, Storage Bucket, & Fungsi RPC
│   └── seed.sql                     # Data demo simulasi (PlayStation 5, Liburan, dsb.)
├── mobile/                          # Frontend Expo React Native
│   ├── .maestro/                    # Skrip automated UI testing (.yaml)
│   ├── app/                         # Expo Router Structure
│   │   ├── (auth)/
│   │   │   ├── _layout.tsx
│   │   │   ├── login.tsx            # Layar Masuk
│   │   │   └── register.tsx         # Layar Daftar
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx          # Bilah Bottom Navigation (4 Tab)
│   │   │   ├── index.tsx            # Tab 1: Target (Beranda)
│   │   │   ├── history.tsx          # Tab 2: Riwayat Global
│   │   │   ├── analytics.tsx        # Tab 3: Analisis Tabungan & Grafik
│   │   │   └── profile.tsx          # Tab 4: Profil & Konfirmasi Logout
│   │   ├── goals/
│   │   │   ├── create.tsx           # Layar Tambah Target (+ Upload Foto)
│   │   │   ├── edit.tsx             # Layar Edit Target
│   │   │   └── [id].tsx             # Layar Detail Target & Riwayat
│   │   └── _layout.tsx              # Root Layout & Session Gate
│   └── src/
│       ├── components/              # GoalCard, SavingModal, QuickChips, ImagePickerField, ChartView
│       ├── constants/               # theme.ts, categories.ts
│       ├── lib/                     # supabase.ts (Supabase Client + SecureStore Adapter)
│       ├── services/                # authService.ts, goalService.ts, storageService.ts
│       ├── store/                   # useAuthStore.ts, useGoalStore.ts
│       ├── types/                   # goal.ts, user.ts, transaction.ts
│       └── utils/                   # formatRupiah.ts, savingEstimator.ts, imageCompressor.ts
├── logo.png                         # Logo visual Kumpulke
└── README.md                        # Panduan instalasi dan dokumentasi GitHub
```

---

## **6. Database & Storage Specification**

### **6.1 Spesifikasi Tabel Relasional**

| Nama Tabel | Kolom Utama | Tipe Data | Keterangan & Relasi |
| :--- | :--- | :--- | :--- |
| **auth.users** | `id`, `email`, `raw_user_meta_data`, `created_at` | UUID, VARCHAR, JSONB, TIMESTAMPTZ | Dikelola Supabase Auth. Metadata menyimpan `name` dan `phone_number`. |
| **public.goals** | `id`, `user_id`, `title`, `category`, `target_amount`, `current_amount`, `target_date`, `image_url`, `status`, `completed_at`, `created_at`, `updated_at` | UUID, UUID, TEXT, TEXT, BIGINT, BIGINT, DATE, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ | FK `user_id -> auth.users.id` (CASCADE). `image_url` opsional. `status`: `'active'`, `'completed'`, `'cancelled'`. |
| **public.saving_logs** | `id`, `goal_id`, `user_id`, `type`, `amount`, `note`, `created_at` | UUID, UUID, UUID, TEXT, BIGINT, TEXT, TIMESTAMPTZ | FK `goal_id -> public.goals.id` (CASCADE). `type`: `'deposit'` atau `'withdraw'`. |

### **6.2 Spesifikasi Supabase Storage**

* **Bucket:** `goal-images` (Public bucket, limit 5 MB per berkas).
* **Format Diizinkan:** `image/jpeg`, `image/png`, `image/webp`, `image/heic`, `image/heif`.
* **Struktur Folder:** `{user_id}/{goal_id}_{timestamp}.[ext]`.
* **Storage RLS:** Pengguna hanya dapat melakukan `INSERT`, `UPDATE`, dan `DELETE` di dalam folder `auth.uid()::text`.

### **6.3 Transaksi Atomik (PostgreSQL RPC)**

Fungsi database `record_saving_transaction(p_goal_id, p_type, p_amount, p_note)` memastikan:
1. Validasi kepemilikan target (`user_id = auth.uid()`).
2. Validasi penarikan tidak melebihi saldo saat ini.
3. Penambahan baris transaksi ke tabel `saving_logs`.
4. Pembaruan saldo `current_amount` pada tabel `goals`.
5. Pengubahan status otomatis:
   * Menjadi `'completed'` dan mengisi `completed_at` jika saldo $\ge 100\%$.
   * Menjadi `'active'` dan mengosongkan `completed_at` jika dana ditarik kembali $< 100\%$.

---

## **7. Design System & Rincian Layar (Stitch Alignment)**

### **7.1 Visual Design Tokens**

* **Primary Emerald:** `#059669` (Warna utama identitas Kumpulke, tombol simpan/masuk, progress bar).
* **Primary Soft / Tint:** `#D1FAE5` / `#ECFDF5` (Latar badge kategori dan chip aktif).
* **Warning / Overdue (Kuning Amber):** `#D97706` (Latar `#FEF3C7`) untuk status melewati tenggat.
* **Danger / Withdraw (Merah):** `#DC2626` (Latar `#FEE2E2`) untuk tombol tarik, batalkan target, dan konfirmasi keluar.
* **Neutral Background:** Latar `#F8FAFC`, permukaan kartu `#FFFFFF`, teks utama `#0F172A`, teks sekunder `#64748B`.
* **Radius:** Kartu 16px, tombol 12px, chips 20px (pill).

### **7.2 Rincian Tampilan Layar Utama**

1. **Layar Masuk (Login):** Logo Kumpulke, input Email & Kata Sandi, checkbox Ingat Saya, tombol hijau *"Masuk"*, dan link ke Registrasi.
2. **Layar Daftar (Register):** Input Nama Lengkap, Email, Nomor WhatsApp/HP, Kata Sandi, checkbox persetujuan syarat & ketentuan, dan tombol *"Daftar Sekarang"*.
3. **Tab 1: Target (Beranda):**
   * Header: Sapaan nama (*"Halo, Budi 👋"*).
   * Kartu Ringkasan Emerald: Total Dana Terkumpul (*Rp 14.500.000 / Rp 38.000.000*), progress bar, dan badge target aktif/selesai.
   * Filter Chips: *Semua, Berjalan, Tercapai*.
   * Daftar Kartu Target: Thumbnail foto target/ikon kategori, judul, progress bar, nominal terkumpul vs target, persentase, dan estimasi waktu.
   * Floating Action Button (FAB +) untuk menambah target baru.
4. **Tab 2: Riwayat Global:**
   * Search bar pencarian catatan tabungan.
   * Filter dropdown bulan (*November 2024*) dan kategori.
   * Banner ringkasan total mutasi berjalan.
   * List kronologis transaksi setor (+ hijau) dan tarik (- merah) dari semua target.
5. **Tab 3: Analisis Tabungan:**
   * Filter periode waktu (1 Bulan, 3 Bulan, 6 Bulan, 1 Tahun).
   * Kartu apresiasi konsistensi (*"Komitmen Luar Biasa! TOP 10%"*).
   * Kartu total tabungan periode terpilih.
   * Grafik batang interaktif tren menabung 6 bulan.
   * Komposisi distribusi persentase per kategori tabungan.
6. **Tab 4: Profil Pengguna & Logout:**
   * Informasi akun pengguna (Avatar, Nama, Email, No. HP).
   * Ringkasan pencapaian target.
   * Tombol *"Keluar dari Akun"* yang memicu dialog modal konfirmasi keluar (Batal / Ya, Keluar).
7. **Form Tambah / Edit Target:**
   * Komponen upload foto target impian dari galeri (max 5 MB; JPEG/PNG/WebP/HEIC) dengan pratinjau interaktif.
   * Input Nama Target, Nominal Target (auto-format Rp), Kategori Chips, Tanggal Target (Datepicker).
   * Kartu otomatis Rekomendasi Tabungan Rutin (*"Sisihkan tabung Rp 2.000.000/bulan"*).
   * Tombol *"Simpan Target"*.
8. **Detail Target & Riwayat:**
   * Hero banner foto target impian dengan overlay gradien, judul, nominal, dan sisa hari.
   * Banner perayaan hijau *"🎉 SELAMAT! TARGET TERCAPAI"* saat 100%.
   * 2 Tombol aksi: `+ Catat Tabungan` (Emerald) dan `- Tarik` (Outline Merah).
   * Daftar riwayat mutasi khusus untuk target tersebut.
9. **Modal Catat Tabungan (Bottom Sheet):**
   * Muncul dari bawah saat tombol catat/tarik ditekan.
   * Input nominal besar, deretan Quick Chips (`+50rb`, `+100rb`, `+500rb`, `+1jt`), input catatan, dan tombol simpan.

---

### **7.3 Konvensi testID (Maestro Studio)**

* **Navigasi Tab:** `tab-target`, `tab-history`, `tab-analytics`, `tab-profile`.
* **Auth:** `input-name`, `input-email`, `input-phone`, `input-password`, `btn-login`, `btn-register`, `btn-logout-confirm`.
* **Target & Form:** `btn-add-goal-fab`, `btn-pick-image`, `img-goal-preview`, `input-goal-title`, `input-goal-target`, `chip-category-gadget`, `btn-save-goal`.
* **Detail & Transaksi:** `btn-open-deposit`, `btn-open-withdraw`, `chip-quick-500k`, `input-saving-amount`, `input-saving-note`, `btn-submit-saving`, `badge-completed`.

---

## **8. Timeline Pengembangan (4 Minggu)**

> 1. **Minggu 1 — Fondasi & Setup BaaS:**  
>    * Menyiapkan repositori, skema database `schema.sql`, bucket storage `goal-images`, RLS policy, dan fungsi RPC atomik di Supabase.  
>    * Inisialisasi frontend Expo TypeScript dengan Expo Router Tabs, NativeWind, dan Supabase Client.  
> 2. **Minggu 2 — Implementasi Auth & Tab Navigasi:**  
>    * Membangun alur Auth (Login, Register dengan No. HP, Persistensi SecureStore).  
>    * Membangun kerangka 4 Bottom Tabs (Target, Riwayat, Analisis, Profil) beserta komponen dasar UI.  
> 3. **Minggu 3 — Fitur Inti (CRUD Target, Upload Foto, Setor/Tarik & Grafik):**  
>    * Integrasi `expo-image-picker` (foto max 5 MB, HEIC support) dan upload Supabase Storage.  
>    * Implementasi Bottom Sheet modal setor/tarik via RPC `record_saving_transaction`.  
>    * Integrasi visualisasi grafik di Tab Analisis dan riwayat di Tab Riwayat Global.  
> 4. **Minggu 4 — Pengujian Otomatis Maestro, Build EAS & Presentasi:**  
>    * Menjalankan skrip otomasi Maestro E2E (`.yaml`).  
>    * Build file APK via EAS Build dan gladi resik live demo menggunakan scrcpy.
