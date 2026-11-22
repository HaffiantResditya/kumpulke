<p align="center">
  <img src="docs/assets/logo.png" width="96" height="96" alt="Kumpulke Logo" />
</p>

# 🎯 Kumpulke — Pelacak Pencapaian dan Target Tabungan

> **"Kumpulkan Sedikit Demi Sedikit, Wujudkan Impianmu"**

**Kumpulke** adalah aplikasi mobile pencatat target tabungan dan pencapaian finansial (*milestone tracker*) berbasis **Expo React Native (TypeScript)** dan **Supabase (PostgreSQL & Storage)**. Dirancang untuk membantu pengguna merencanakan pembelian barang impian secara visual (dengan upload foto target asli), memantau progres tabungan, menyisihkan atau menarik dana secara fleksibel, serta menyelesaikan target secara otomatis.

---

## 👥 Tim Pengembang (Kelompok 8 — AppArchitects)
* **Satria Abdul R.**
* **Maheswara Hani R.K.**
* **Haffiant Resditya Akbar**

---

## 🛠️ Tech Stack

| Kategori | Teknologi |
| :--- | :--- |
| **Framework Mobile** | React Native (Expo SDK, TypeScript) |
| **Routing & Navigasi** | Expo Router |
| **Styling & Icons** | NativeWind (Tailwind CSS), Lucide React Native |
| **Media Handling** | expo-image-picker, expo-image (Maksimal 5 MB; JPEG, PNG, WebP, HEIC) |
| **State & Security** | Zustand, expo-secure-store |
| **Backend & Storage** | Supabase (PostgreSQL, Supabase Auth, Supabase Storage, PostgREST RPC) |
| **Testing & Demo** | Maestro Studio (Automated E2E .yaml), scrcpy, EAS Build |

---

## 📁 Struktur Repositori

```text
kumpulke/
├── docs/
│   └── PRD.md                       # Product Requirements Document lengkap
├── supabase/
│   ├── schema.sql                   # Skema DDL tabel, RLS, Storage & Fungsi RPC
│   └── seed.sql                     # Data contoh simulasi testing/demo
├── mobile/                          # Aplikasi Frontend Expo (React Native)
│   ├── .maestro/                    # Pengujian UI otomatis Maestro (.yaml)
│   ├── app/                         # Routing Expo Router
│   └── src/                         # Komponen, store, lib, dan utils
└── logo.png                         # Identitas visual aplikasi
```

---

## 🚀 Panduan Setup Awal

### 1. Setup Backend Supabase
1. Buat project baru di [Supabase Dashboard](https://supabase.com) (Pilih Region **Singapore**).
2. Buka menu **SQL Editor**.
3. Buka berkas `supabase/schema.sql`, salin seluruh isinya, lalu klik tombol **Run**.
4. Database tabel `goals`, `saving_logs`, bucket `goal-images`, kebijakan RLS, dan RPC `record_saving_transaction` akan otomatis terkonfigurasi.

### 2. Setup Frontend Mobile
1. Pastikan Node.js (>= 18) telah terpasang.
2. Masuk ke direktori `mobile/`:
   ```bash
   cd mobile
   npm install
   ```
3. Buat file `.env` di folder `mobile/`:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key-anda>
   ```
4. Jalankan aplikasi:
   ```bash
   npx expo start
   ```
5. Buka melalui aplikasi **Expo Go** di ponsel Android atau emulator.

