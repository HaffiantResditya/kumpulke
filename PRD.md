# **Product Requirements Document (PRD): Kumpulke**

**Judul Formal Proyek:** *Rancang Bangun Aplikasi Mobile Pelacak Pencapaian dan Target Tabungan (Kumpulke) Berbasis Expo React Native dan Supabase*  
**Tagline:** *Kumpulkan Sedikit Demi Sedikit, Wujudkan Impianmu*  
**Tim Pengembang:** Kelompok 8 — AppArchitects (Satria Abdul R., Maheswara Hani R.K., Haffiant Resditya Akbar)  
**Identitas Aplikasi (Expo Slug / Package):** kumpulke / id.kumpulke.app  
**Lokasi Dokumen di Repositori:** docs/PRD.md  

## **1. Overview**

**Kumpulke** adalah aplikasi mobile pencatat target tabungan dan pencapaian finansial (*milestone tracker*) berbasis **Expo (React Native)** dan **Supabase** (*Backend-as-a-Service* berbasis PostgreSQL). Nama **Kumpulke** diambil dari bahasa Jawa yang berarti *"kumpulkan"*, mencerminkan semangat menyisihkan uang secara bertahap hingga mencapai tujuan tertentu.  
Aplikasi ini dirancang dengan pendekatan *single-role* yang ringkas untuk membantu pengguna merencanakan pembelian barang impian atau tujuan finansial—seperti membeli PlayStation 5 senilai Rp 20.000.000, dana darurat, atau rencana liburan. Pengguna dapat **mengunggah foto barang impian secara langsung dari galeri ponsel** (misalnya foto PS5 asli) atau memilih ikon kategori bawaan agar semakin termotivasi saat menabung. Pengguna dapat mencatat setiap uang yang disisihkan maupun ditarik, memantau progres secara visual melalui *progress bar* dan estimasi nabung otomatis, menangani target yang melewati tenggat secara fleksibel, serta mendapatkan status pencapaian otomatis (**Tercapai**) begitu dana terkumpul 100%. Dengan memanfaatkan Supabase (*Database, Auth, dan Storage*) sebagai *cloud backend*, aplikasi terhubung secara aman melalui HTTPS tanpa memerlukan pengelolaan server manual.

## **2. Requirements**

### **2.1 Functional Requirements**

* **Autentikasi Pengguna:** Pengguna dapat melakukan registrasi (Register), masuk (Login), dan keluar (Logout) menggunakan email serta kata sandi yang dikelola langsung oleh **Supabase Auth**.  
* **Manajemen Target Pencapaian (CRUD Goals):** Pengguna dapat menambah, mengubah, dan menghapus target tabungan yang berisi:
  * Nama target (misal: *PlayStation 5*)
  * Nominal target (misal: *Rp 20.000.000*)
  * Kategori (*Gadget, Otomotif, Liburan, Dana Darurat, Lainnya*)
  * Tanggal target (*deadline*, opsional)
  * **Foto Target Impian (opsional):** Pengguna dapat memilih dan mengunggah foto dari galeri HP melalui `expo-image-picker` yang disimpan di **Supabase Storage**. Jika pengguna tidak mengunggah foto, sistem otomatis menampilkan ikon kategori sebagai *fallback*.
* **Pencatatan Tabungan Fleksibel (Setor & Tarik):** Pada setiap target, pengguna dapat mencatat:  
  * **Setor (deposit):** Menambah saldo tabungan menggunakan input manual maupun tombol nominal cepat (*Quick Chips*: +50rb, +100rb, +500rb) disertai catatan singkat (misal: *"Sisihkan gaji bulanan"*).  
  * **Tarik (withdraw):** Mengurangi saldo tabungan jika dana terpakai untuk kebutuhan mendesak, dengan validasi agar total saldo tidak menjadi negatif.  
* **Kalkulasi Progres & Estimasi Nabung Otomatis:**  
  * Menghitung otomatis total dana terkumpul, sisa kekurangan dana, dan persentase progres (0%–100%).  
  * Jika tanggal target diisi, aplikasi menghitung otomatis rekomendasi nominal tabungan per hari/bulan agar target selesai tepat waktu.  
* **Deteksi Pencapaian Otomatis (*Auto-Complete*):** Ketika total tabungan menyentuh atau melampaui nominal target (`current_amount >= target_amount`), sistem secara otomatis mengubah status target menjadi `completed` (**Tercapai**), mencatat waktu penyelesaian (`completed_at`), dan menampilkan penanda perayaan.  
* **Penanganan Target Melewati Tenggat (*Overdue*):** Tanpa memerlukan *cron job*, aplikasi mendeteksi secara langsung jika tanggal hari ini melewati `target_date` sementara dana belum mencapai 100%, lalu menampilkan lencana **"Melewati Tenggat"**. Pengguna diberi 3 pilihan aksi:  
  1. **Perpanjang Tenggat (*Extend*):** Mengubah tanggal target ke tanggal baru.  
  2. **Lanjutkan Menabung:** Tetap mencatat setoran hingga mencapai 100%.  
  3. **Batalkan Target (`cancelled`):** Memindahkan target ke arsip batal tanpa menghapus riwayat catatan uang yang pernah disisihkan.  
* **Filter & Riwayat Tabungan:** Pengguna dapat memfilter daftar target berdasarkan status (**Berjalan**, **Tercapai**, **Dibatalkan**) serta melihat daftar kronologis seluruh riwayat setor dan tarik pada tiap target.

### **2.2 Non-Functional Requirements**

* **Kinerja (*Performance*):** Waktu respons API di bawah 1,5 detik pada jaringan 4G standar melalui infrastruktur *cloud* Supabase (Region Singapore). Pemuatan gambar target dioptimalkan dengan kompresi sebelum upload.
* **Manajemen Media & Storage:** Pengguna dapat memilih foto target dengan batas ukuran berkas hingga **5 MB** dan mendukung format **JPEG, PNG, WebP, serta HEIC** (format bawaan kamera iOS/Android modern). Gambar dikompresi otomatis di sisi perangkat (dengan konversi HEIC ke JPEG/WebP ramah web jika diperlukan) sebelum diunggah ke bucket `goal-images` pada **Supabase Storage**.
* **Keamanan (*Security*):** Autentikasi berbasis JWT (*Supabase Auth*), penyimpanan sesi lokal terenkripsi (`expo-secure-store`), koneksi terenkripsi HTTPS/TLS, serta isolasi data ketat per `user_id` yang ditegakkan langsung di level database menggunakan **Row Level Security (RLS)** untuk tabel dan Storage bucket.  
* **Kegunaan (*Usability*):** Seluruh tampilan angka menggunakan pemisah ribuan format Rupiah (Rp 20.000.000), visualisasi gambar target yang jelas dengan aspek rasio rapi, kontras warna jelas, dan alur pencatatan tabungan maksimal 2 ketukan dari halaman detail.  
* **Testabilitas (*Testability*):** Seluruh input, tombol aksi, dan elemen interaktif memiliki atribut `testID` yang konsisten untuk pengujian UI otomatis (*End-to-End Testing*) menggunakan **Maestro Studio**.  
* **Efisiensi Biaya:** Seluruh infrastruktur pengembangan, database *cloud*, storage, *build* APK, dan pengujian berjalan pada *free tier* (biaya Rp 0).

## **3. Minimum Viable Product (MVP)**

**Tujuan MVP:** Menghadirkan aplikasi pelacak target tabungan *single-role* yang utuh, visual, ringan, dan siap didemokan dalam 4 minggu—memungkinkan pengguna menetapkan target dengan foto impian asli (seperti PlayStation 5 Rp 20.000.000), mencatat setor/tarik tabungan, memantau progres serta estimasi nabung, hingga menyelesaikan target secara otomatis saat mencapai 100%.

### **3.1 Fitur Inti MVP**

| Modul Fitur | Rincian Fungsionalitas MVP |
| :---- | :---- |
| **Autentikasi** | Register, Login, dan Logout menggunakan **Supabase Auth** (JWT Session). |
| **Dashboard Target** | Ringkasan total seluruh tabungan, filter tab (**Berjalan / Tercapai / Batal**), dan daftar kartu target dengan thumbnail foto/ikon serta *progress bar*. |
| **CRUD Target & Foto** | Tambah, edit, dan hapus target (nama, nominal target, upload foto target via galeri HP / fallback ikon kategori, serta tanggal target opsional). |
| **Catat Setor & Tarik** | Input nominal manual atau *Quick Chips* (+50rb, +100rb, +500rb), catatan singkat, validasi saldo tidak minus, dan daftar riwayat transaksi. |
| **Auto-Complete & Estimasi** | Perubahan status otomatis ke `completed` saat mencapai 100% (via *PostgreSQL RPC*) beserta rekomendasi nabung harian/bulanan. |
| **Penanganan Tenggat** | Lencana **"Melewati Tenggat"** dengan opsi Perpanjang Tenggat, Lanjutkan Menabung, atau Batalkan Target (`cancelled`). |

### **3.2 Batasan Ruang Lingkup & Kriteria Selesai**

* **Batasan (*Out-of-Scope*):** Aplikasi difokuskan murni sebagai pencatat tabungan pribadi tanpa integrasi bank/e-wallet/QRIS dan tanpa panel admin (*single-role*). Fitur visual target didukung melalui unggah foto dari galeri lokal ke Supabase Storage (bukan integrasi pencarian gambar daring / web crawler).  
* **Kriteria Selesai (*Definition of Done*):**  
  * Autentikasi Supabase berjalan stabil dengan kebijakan RLS aktif sehingga setiap pengguna hanya dapat mengakses data dan berkas gambarnya sendiri (`auth.uid() = user_id`).  
  * Penyimpanan foto target berjalan mulus di bucket Supabase Storage `goal-images` dengan thumbnail pratinjau yang responsif.  
  * Pencatatan setor/tarik berjalan atomik melalui fungsi **PostgreSQL RPC** (`record_saving_transaction`) yang memperbarui saldo, mencegah saldo negatif, dan memicu status `completed` secara otomatis.  
  * Seluruh 5 layar utama lulus pengujian E2E otomatis di **Maestro Studio** dan file `.apk` hasil **EAS Build** berjalan lancar saat didemokan melalui **scrcpy**.

## **4. User Flow**

### **Flow 1: Membuat Target Baru (dengan Foto Impian)**

> 1. Pengguna login dan masuk ke **Beranda**, lalu menekan tombol **+ Tambah Target**.  
> 2. Pengguna mengisi nama target (*"PlayStation 5"*), nominal target (20.000.000), memilih kategori (*Gadget*), dan opsional mengisi tanggal target (misal 10 bulan ke depan).  
> 3. Pengguna menekan tombol **Pilih Foto Target**, memilih gambar PS5 dari galeri perangkat, lalu melihat pratinjau foto langsung di formulir.  
> 4. Menekan **Simpan Target** -> Foto diunggah ke Supabase Storage (`goal-images/{user_id}/{goal_id}.jpg`), lalu data target beserta URL foto disimpan ke tabel `goals` di Supabase.  
> 5. Aplikasi kembali ke Beranda dan menampilkan kartu **PlayStation 5** berfoto di tab **Berjalan** dengan progres 0% dan saran nabung Rp 2.000.000/bulan.

### **Flow 2: Menyisihkan Uang (*Setor*) atau Menarik Dana (*Tarik*)**

> 1. Pengguna mengetuk kartu **PlayStation 5** untuk membuka halaman **Detail Target**.  
> 2. Pengguna menekan tombol **+ Catat Tabungan** (atau **- Tarik**), memilih *Quick Chip* atau mengetik nominal (misal Rp 2.500.000), menambahkan catatan (*"Bonus proyek"*), lalu menekan **Simpan**.  
> 3. Aplikasi memanggil fungsi RPC Supabase `record_saving_transaction` yang secara atomik menyimpan baris baru di `saving_logs` dan memperbarui `current_amount` pada tabel `goals`.  
> 4. *Progress bar* langsung naik ke 12,5% (Rp 2.500.000 / Rp 20.000.000) dan riwayat baru muncul di urutan paling atas.

### **Flow 3: Target Tercapai Otomatis (*Milestone Selesai*)**

> 1. Pengguna memasukkan setoran terakhir yang membuat `current_amount` mencapai atau melebihi Rp 20.000.000.  
> 2. Fungsi RPC di PostgreSQL mendeteksi progres $\ge 100\%$, otomatis mengubah status menjadi `completed`, dan mengisi timestamp `completed_at`.  
> 3. Halaman Detail menampilkan banner hijau **"Selamat! Target PlayStation 5 Tercapai"** di atas foto target, dan target otomatis berpindah ke tab **Tercapai**.

### **Flow 4: Target Melewati Tenggat Waktu (*Exception Path*)**

> 1. Tanggal hari ini melewati `target_date`, namun tabungan baru terkumpul Rp 16.500.000 dari Rp 20.000.000.  
> 2. Kartu target menampilkan lencana kuning amber **"Melewati Tenggat"** (foto, uang, dan riwayat tetap aman).  
> 3. Di halaman Detail, pengguna memilih salah satu aksi: menekan **Perpanjang Tenggat** untuk memperbarui `target_date`, tetap menekan **+ Catat Tabungan** hingga lunas, atau menekan **Batalkan Target** untuk mengubah status menjadi `cancelled`.

## **5. Architecture**

### **5.1 System Architecture**

**Kumpulke** menggunakan arsitektur **Mobile Client – Backend-as-a-Service (BaaS)** yang ringan, selalu online via HTTPS, dan bebas dari pengelolaan server maupun proses *background* berat (*no custom server*, *no WebSocket*, *no cron job*):

```
+------------------------------------------------------+
| Mobile App — Kumpulke                                |
| (Expo React Native + TypeScript)                     |
| - Dashboard, Detail & Riwayat                        |
| - Progress Bar & Estimasi Nabung                     |
| - Image Picker (expo-image-picker)                   |
| - Format Rupiah & Quick Chips                        |
| - Supabase JS SDK (@supabase/supabase-js)            |
+--------------------------+---------------------------+
                           | HTTPS / REST & Storage (JWT Auth)
                           v
+------------------------------------------------------+
| Supabase Cloud Platform (Singapore)                  |
| - Supabase Auth (Register/Login/Session JWT)         |
| - PostgREST Auto-API (CRUD Goals & Logs)             |
| - Supabase Storage (Bucket: goal-images)             |
| - Row Level Security (Isolasi Data & Foto per User)  |
| - PostgreSQL RPC (Transaksi Atomik Setor/Tarik)      |
+--------------------------+---------------------------+
                           |
                           v
+------------------------------------------------------+
| PostgreSQL Database & Storage Objects                |
| - auth.users (Bawaan Auth)                           |
| - public.goals (termasuk kolom image_url)            |
| - public.saving_logs                                 |
| - storage.objects (Berkas foto JPG/PNG/WebP/HEIC)    |
+------------------------------------------------------+
```

### **5.2 Repository Structure**

Struktur direktori proyek untuk memisahkan dokumentasi, skema database Supabase, dan kode aplikasi mobile:

```
kumpulke/
├── docs/
│   └── PRD.md                       # Dokumen PRD & MVP Kumpulke
├── supabase/
│   ├── schema.sql                   # Definisi tabel, RLS Policy, Storage & fungsi RPC
│   └── seed.sql                     # Data sampel demo (PlayStation 5, dll.)
├── mobile/                          # Frontend Expo (TypeScript)
│   ├── .maestro/                    # Skrip automated UI testing (.yaml)
│   ├── app/                         # Expo Router: (auth), index, goals/[id], goals/create, goals/edit
│   └── src/
│       ├── components/              # GoalCard, ProgressBar, SavingModal, ImagePickerField
│       ├── constants/               # theme.ts, categories.ts
│       ├── lib/                     # supabase.ts (Inisialisasi Client + SecureStore)
│       ├── services/                # authService.ts, goalService.ts, storageService.ts
│       ├── store/                   # useAuthStore.ts, useGoalStore.ts
│       ├── types/                   # goal.ts, user.ts
│       └── utils/                   # formatRupiah.ts, savingEstimator.ts, imageCompressor.ts
└── README.md
```

## **6. Database Schema & Keamanan (PostgreSQL / Supabase)**

Dirancang pada **Supabase PostgreSQL & Storage (Region Singapore, Free Tier)** menggunakan tabel autentikasi bawaan (`auth.users`), bucket storage, dan **2 tabel publik inti** (`goals` dan `saving_logs`):

### **6.1 Spesifikasi Tabel Relasional**

| Nama Tabel | Kolom Utama (Fields) | Tipe Data PostgreSQL | Relasi & Keterangan |
| :---- | :---- | :---- | :---- |
| **auth.users** | `id` (PK), `email`, `encrypted_password`, `raw_user_meta_data`, `created_at` | UUID, VARCHAR, JSONB, TIMESTAMPTZ | Dikelola otomatis oleh **Supabase Auth**. Nama tampilan pengguna disimpan pada `raw_user_meta_data->>'name'`. |
| **public.goals** | `id` (PK), `user_id` (FK), `title`, `category`, `target_amount`, `current_amount`, `target_date`, `image_url`, `status`, `completed_at`, `created_at`, `updated_at` | UUID, UUID, TEXT, TEXT, BIGINT, BIGINT, DATE (nullable), TEXT (nullable), TEXT (CHECK), TIMESTAMPTZ (nullable), TIMESTAMPTZ, TIMESTAMPTZ | FK `user_id -> auth.users.id` (*on delete cascade*). `image_url` menampung public URL foto target dari Supabase Storage. `status`: `'active'`, `'completed'`, `'cancelled'`. `current_amount` default 0. |
| **public.saving_logs** | `id` (PK), `goal_id` (FK), `user_id` (FK), `type`, `amount`, `note`, `created_at` | UUID, UUID, UUID, TEXT (CHECK), BIGINT, TEXT (nullable), TIMESTAMPTZ | FK `goal_id -> public.goals.id` (*on delete cascade*). FK `user_id -> auth.users.id`. `type`: `'deposit'` atau `'withdraw'`. |

### **6.2 Spesifikasi Supabase Storage**

* **Bucket Name:** `goal-images` (Public bucket untuk kemudahan caching gambar di mobile app). Batas ukuran berkas maksimum 5 MB.
* **Format Berkas:** JPEG, PNG, WebP, dan HEIC.
* **Struktur Path Berkas:** `{user_id}/{goal_id}_{timestamp}.[ext]`
* **Storage RLS Policy:**
  * **SELECT:** Terbuka untuk umum (Public read) agar gambar dapat di-render langsung melalui URL publik.
  * **INSERT:** `auth.uid() = (storage.foldername(name))[1]::uuid` (Hanya user pemilik yang dapat mengunggah ke folder miliknya).
  * **UPDATE & DELETE:** `auth.uid() = (storage.foldername(name))[1]::uuid` (Hanya user pemilik yang dapat mengubah atau menghapus foto miliknya).

### **6.3 Logika Kalkulasi, Keamanan RLS & Integritas Transaksi**

* **Persentase Progres:**  
  $$\text{Progres (\%)} = \min\left(100,\ \frac{\text{current\_amount}}{\text{target\_amount}} \times 100\%\right)$$

* **Estimasi Nabung Harian** (jika `target_date` diisi dan belum lewat):
  $$\text{Saran Harian} = \frac{\max(0,\ \text{target\_amount} - \text{current\_amount})}{\text{Sisa Hari}}$$

* **Row Level Security (RLS):** Aktif pada tabel `goals` dan `saving_logs` dengan aturan `auth.uid() = user_id` untuk operasi `SELECT`, `INSERT`, `UPDATE`, dan `DELETE`.  
* **Transaksi Atomik (PostgreSQL RPC):** Seluruh aksi setor/tarik diproses melalui fungsi:
  ```sql
  record_saving_transaction(
    p_goal_id UUID, 
    p_type TEXT, 
    p_amount BIGINT, 
    p_note TEXT DEFAULT NULL
  )
  ```
  Fungsi ini menjamin:
  1. Validasi hak milik (`goals.user_id = auth.uid()`).
  2. Pengecekan saldo mencukupi saat penarikan agar saldo tidak menjadi negatif.
  3. Penambahan baris transaksi ke `saving_logs`.
  4. Pembaruan `current_amount` pada `goals`.
  5. Perubahan otomatis status target menjadi `'completed'` (jika saldo mencapai $\ge 100\%$) atau mengembalikan status ke `'active'` (jika saldo ditarik ke bawah $100\%$) dalam satu transaksi utuh.

## **7. Tech Stack**

| Kategori | Teknologi / Paket | Kegunaan Utama |
| :---- | :---- | :---- |
| **Mobile Framework** | Expo + React Native + TypeScript | Pengembangan aplikasi Android lintas platform dengan *type safety*. |
| **Navigasi & UI** | Expo Router, NativeWind (Tailwind CSS), lucide-react-native | Routing berbasis file, styling cepat, dan ikon kategori/aksi. |
| **Media & Gambar** | expo-image-picker, expo-image | Pemilihan foto dari galeri HP, kompresi, dan rendering gambar target berkecepatan tinggi dengan caching. |
| **State & Keamanan** | Zustand, expo-secure-store | Manajemen state autentikasi & target, serta penyimpanan sesi token terenkripsi. |
| **Backend & Auth (BaaS)** | **Supabase** (@supabase/supabase-js) | Autentikasi (Supabase Auth), REST API otomatis (PostgREST), Supabase Storage, keamanan RLS, dan transaksi atomik via RPC. |
| **Database Cloud** | **Supabase PostgreSQL** (Singapore, Free Tier) | Database relasional PostgreSQL *cloud* terkelola (gratis hingga 500 MB & 50.000 MAU). |
| **Testing & Demo** | **Maestro Studio**, **scrcpy**, **EAS Build** | Pengujian UI otomatis (.yaml), *mirroring* HP saat presentasi, dan *build* APK. |

## **8. Design Guidelines & Rencana UI (5 Layar Bersih)**

### **8.1 Visual Design System**

* **Target Viewport:** Mobile App (390 x 844 px), gaya modern *fintech* visual, bersih, *border-radius* kartu 16px, tombol 12px.  
* **Color Palette:**  
  * **Primary (Emerald Hijau):** `#059669` — Identitas **Kumpulke**, tombol utama, *progress bar*, dan status **Tercapai**.  
  * **Primary Soft:** `#D1FAE5` / `#ECFDF5` — Latar lencana pencapaian dan ikon kategori fallback.  
  * **Warning / Overdue (Kuning Amber):** `#D97706` (latar `#FEF3C7`) — Lencana **"Melewati Tenggat"**.  
  * **Danger / Withdraw / Cancel (Merah):** `#DC2626` (latar `#FEE2E2`) — Tombol tarik dana, pembatalan target, dan keluar.  
  * **Background & Surface:** Latar `#F8FAFC`, kartu putih `#FFFFFF`, teks utama `#0F172A`, teks sekunder `#64748B`.  
* **Typography:** Plus Jakarta Sans atau Inter (angka Rupiah rata dan mudah dibaca).

### **8.2 Daftar 5 Layar Inti**

> 1. **Layar Login & Register:**  
>    * Logo minimalis **Kumpulke** (ikon celengan/target), input Email & Kata Sandi, tombol hijau penuh **"Masuk"** / **"Daftar"**.  
> 2. **Beranda (Dashboard Target):**  
>    * Header sapaan & tombol profil/keluar.  
>    * Kartu Ringkasan Utama warna Emerald (`#059669`): **"Total Tabungan Terkumpul"** (contoh: Rp 14.500.000) + ringkasan jumlah target aktif dan tercapai.  
>    * Tab Filter: **Berjalan** | **Tercapai** | **Batal**.  
>    * Daftar Kartu Target: Thumbnail foto target impian (misal foto PS5) di sisi kiri atau header kartu (dengan fallback ikon kategori jika tanpa foto), judul, nominal (Rp 12.000.000 / Rp 20.000.000), *progress bar* hijau dengan persentase (60%), serta sisa hari atau lencana kuning **"Melewati Tenggat"**.  
>    * *Floating Action Button* (+) di kanan bawah untuk membuat target baru.  
> 3. **Form Tambah / Edit Target:**  
>    * Pratinjau Foto Target di bagian atas dengan tombol **"Pilih Foto dari Galeri"** (opsional) dan tombol hapus foto.  
>    * Input Nama Target, input Nominal Target (auto-format Rp), *chip* Kategori (*Gadget, Otomotif, Liburan, Dana Darurat, Lainnya*), pemilih Tanggal Target (opsional), dan tombol **"Simpan Target"**.  
> 4. **Detail Target & Riwayat Nabung:**  
>    * Hero Banner / Header Foto Target Impian ukuran besar dengan overlay gradien halus, nama target, kategori, nominal terkumpul vs target, *progress bar* lebar, sisa kekurangan dana, dan kartu kecil **Estimasi Nabung** (*"Sisihkan Rp 67.000/hari agar tercapai tepat waktu"*).  
>    * Banner status khusus: Hijau **"SELAMAT! TARGET TERCAPAI"** saat 100%, atau Amber **"Melewati Tenggat"** beserta tombol **Perpanjang Tenggat** / **Batalkan Target**.  
>    * 2 Tombol Aksi Sejajar: **"+ Catat Tabungan"** (Emerald) dan **"- Tarik"** (Outline Merah/Abu).  
>    * Daftar Riwayat Transaksi di bawahnya (nominal +Rp 500.000 hijau / -Rp 200.000 merah, catatan, dan tanggal).  
> 5. **Modal Input Tabungan (*Bottom Sheet*):**  
>    * Muncul di atas layar Detail berisi judul *"Catat Tabungan"* atau *"Tarik Dana"*, input angka Rupiah besar, baris *Quick Chips* (+50rb, +100rb, +500rb), kolom catatan singkat, dan tombol **"Simpan"**.

### **8.3 Konvensi testID (Maestro Studio)**

* **Auth:** `input-email`, `input-password`, `btn-login`.  
* **Beranda:** `tab-berjalan`, `tab-tercapai`, `fab-tambah-target`, `card-goal-0`.  
* **Form Target:** `btn-pick-image`, `img-goal-preview`, `input-goal-title`, `input-goal-target`, `chip-category-gadget`, `btn-save-goal`.  
* **Detail & Modal:** `btn-open-deposit`, `btn-open-withdraw`, `chip-quick-500k`, `input-saving-amount`, `input-saving-note`, `btn-submit-saving`, `badge-completed`.

## **9. Development Process Flow (4 Minggu)**

> 1. **Minggu 1 — Inisialisasi, Desain UI, Setup Supabase & Storage:**  
>    * Merapikan struktur repositori `kumpulke/` (`docs/`, `supabase/`, `mobile/`).  
>    * Membuat proyek **Supabase** (Region Singapore) dan membuat bucket storage `goal-images`.  
>    * Menyelesaikan panduan visual & komponen UI berbasis Expo + NativeWind.  
> 2. **Minggu 2 — Konfigurasi Database, Storage Policy & Fungsi RPC Supabase:**  
>    * Menjalankan `schema.sql` di SQL Editor Supabase untuk membuat tabel `goals` (dengan kolom `image_url`), tabel `saving_logs`, mengaktifkan **Row Level Security (RLS)** pada tabel dan storage bucket, serta membuat fungsi RPC `record_saving_transaction`.  
>    * Mengisi data sampel awal (`seed.sql`) dan menghubungkan `@supabase/supabase-js` + `expo-secure-store` di proyek Expo.  
> 3. **Minggu 3 — Pengembangan Mobile Expo (5 Layar MVP & Image Picker):**  
>    * Setup Expo Router, NativeWind, Zustand, `expo-image-picker`, `expo-image`, dan *helper* format Rupiah + estimasi nabung.  
>    * Membangun seluruh 5 layar MVP terintegrasi langsung dengan Supabase Auth, CRUD Goals dengan upload foto, dan RPC transaksi lengkap dengan atribut `testID`.  
> 4. **Minggu 4 — Automated Testing (Maestro), Build APK & Presentasi:**  
>    * Menulis dan menjalankan skrip `.yaml` di `mobile/.maestro/` (Login → Buat Target PS5 berfoto Rp 20 Juta → Setor Tabungan → Verifikasi Progres Naik & Status Tercapai).  
>    * Melakukan *build* APK via **EAS Build** dan gladi resik *live demo* menggunakan **scrcpy**.
