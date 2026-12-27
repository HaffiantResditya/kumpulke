export function isEmailAlreadyRegisteredError(rawMessage?: string): boolean {
  const lower = (rawMessage || '').toLowerCase();
  return (
    lower.includes('user already registered') ||
    lower.includes('already been registered') ||
    lower.includes('already exists') ||
    lower.includes('email_exists') ||
    lower.includes('duplicate key')
  );
}

/**
 * Menerjemahkan pesan error mentah dari Supabase Auth ke bahasa Indonesia yang ramah pengguna.
 */
export function formatAuthError(rawMessage?: string, context: 'login' | 'register' = 'login'): string {
  const lower = (rawMessage || '').toLowerCase();

  if (lower.includes('failed to fetch') || lower.includes('network request failed')) {
    return 'Tidak dapat terhubung ke server. Pastikan koneksi internet Anda stabil dan coba lagi.';
  }

  if (lower.includes('invalid login credentials') || lower.includes('invalid_credentials')) {
    return 'Email atau kata sandi salah. Silakan periksa kembali dan coba lagi.';
  }

  if (lower.includes('email not confirmed')) {
    return 'Akun Anda belum terverifikasi. Silakan periksa kotak masuk email Anda.';
  }

  if (isEmailAlreadyRegisteredError(rawMessage)) {
    return 'Akun dengan email ini sudah terdaftar. Silakan masuk ke akun Anda atau gunakan menu Lupa Kata Sandi.';
  }

  if (lower.includes('unable to validate email') || lower.includes('invalid email')) {
    return 'Format alamat email tidak valid. Contoh: nama@gmail.com';
  }

  if (lower.includes('password should be at least') || lower.includes('weak password')) {
    return 'Kata sandi terlalu pendek atau lemah. Gunakan minimal 8 karakter.';
  }

  if (
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('for security purposes')
  ) {
    return 'Terlalu banyak percobaan dalam waktu singkat. Harap tunggu beberapa menit lalu coba lagi.';
  }

  if (context === 'register') {
    return 'Pendaftaran gagal diproses. Silakan periksa kembali data Anda dan coba lagi.';
  }

  return 'Email atau kata sandi salah. Silakan periksa kembali data Anda.';
}

