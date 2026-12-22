import { formatAuthError } from '../utils/authErrorHelper';

describe('formatAuthError', () => {
  it('menerjemahkan Invalid login credentials ke pesan ramah bahasa Indonesia', () => {
    const msg = formatAuthError('Invalid login credentials', 'login');
    expect(msg).toBe('Email atau kata sandi salah. Silakan periksa kembali dan coba lagi.');
  });

  it('menerjemahkan error email sudah terdaftar saat register', () => {
    const msg = formatAuthError('User already registered', 'register');
    expect(msg).toContain('sudah terdaftar');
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

