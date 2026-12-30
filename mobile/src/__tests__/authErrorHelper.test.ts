import { formatAuthError, isEmailAlreadyRegisteredError } from '../utils/authErrorHelper';

describe('isEmailAlreadyRegisteredError', () => {
  it('mendeteksi berbagai format pesan error email sudah terdaftar dari Supabase', () => {
    expect(isEmailAlreadyRegisteredError('User already registered')).toBe(true);
    expect(isEmailAlreadyRegisteredError('A user with this email address has already been registered')).toBe(true);
    expect(isEmailAlreadyRegisteredError('Email already exists')).toBe(true);
    expect(isEmailAlreadyRegisteredError('email_exists')).toBe(true);
    expect(isEmailAlreadyRegisteredError('duplicate key value violates unique constraint')).toBe(true);
  });

  it('mengembalikan false untuk error lain atau pesan kosong', () => {
    expect(isEmailAlreadyRegisteredError('Invalid login credentials')).toBe(false);
    expect(isEmailAlreadyRegisteredError('Network request failed')).toBe(false);
    expect(isEmailAlreadyRegisteredError('')).toBe(false);
    expect(isEmailAlreadyRegisteredError(undefined)).toBe(false);
  });
});

describe('formatAuthError', () => {
  it('menerjemahkan Invalid login credentials ke pesan ramah bahasa Indonesia', () => {
    const msg = formatAuthError('Invalid login credentials', 'login');
    expect(msg).toBe('Email atau kata sandi salah. Silakan periksa kembali dan coba lagi.');
  });

  it('menerjemahkan error email sudah terdaftar saat register secara presisi', () => {
    const msg = formatAuthError('User already registered', 'register');
    expect(msg).toBe(
      'Akun dengan email ini sudah terdaftar. Silakan masuk ke akun Anda atau gunakan menu Lupa Kata Sandi.'
    );
  });

  it('menerjemahkan error email belum terverifikasi, format email tidak valid, dan kata sandi lemah', () => {
    expect(formatAuthError('Email not confirmed', 'login')).toContain('belum terverifikasi');
    expect(formatAuthError('Unable to validate email address: invalid format', 'register')).toContain(
      'Format alamat email tidak valid'
    );
    expect(formatAuthError('Password should be at least 8 characters', 'register')).toContain('minimal 8 karakter');
  });

  it('menerjemahkan error koneksi jaringan', () => {
    const msg = formatAuthError('Network request failed', 'login');
    expect(msg).toContain('koneksi internet');
  });

  it('menerjemahkan error rate limit', () => {
    const msg = formatAuthError('For security purposes, you can only request this after 60 seconds.', 'login');
    expect(msg).toContain('Terlalu banyak percobaan');
  });

  it('memberikan fallback sesuai konteks login atau register', () => {
    expect(formatAuthError('Unknown error', 'login')).toContain('Email atau kata sandi salah');
    expect(formatAuthError('Unknown error', 'register')).toContain('Pendaftaran gagal');
  });
});
