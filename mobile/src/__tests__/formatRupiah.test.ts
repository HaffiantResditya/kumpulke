import { formatRupiah, cleanCurrencyInput } from '../utils/formatRupiah';

describe('formatRupiah', () => {
  it('memformat angka jutaan ke format Rupiah Indonesia dengan benar', () => {
    expect(formatRupiah(20000000)).toBe('Rp 20.000.000');
    expect(formatRupiah(500000)).toBe('Rp 500.000');
    expect(formatRupiah(1500)).toBe('Rp 1.500');
    expect(formatRupiah(0)).toBe('Rp 0');
  });

  it('membulatkan angka desimal ke bawah', () => {
    expect(formatRupiah(12500.99)).toBe('Rp 12.500');
  });

  it('menangani input string numerik dengan benar', () => {
    expect(formatRupiah('7500000')).toBe('Rp 7.500.000');
  });

  it('mengembalikan Rp 0 untuk null, undefined, atau NaN', () => {
    expect(formatRupiah(null)).toBe('Rp 0');
    expect(formatRupiah(undefined)).toBe('Rp 0');
    expect(formatRupiah('bukan-angka')).toBe('Rp 0');
  });
});

describe('cleanCurrencyInput', () => {
  it('menghapus simbol mata uang, titik, dan karakter non-angka', () => {
    expect(cleanCurrencyInput('Rp 20.000.000')).toBe(20000000);
    expect(cleanCurrencyInput('1.500.000')).toBe(1500000);
    expect(cleanCurrencyInput('abc50000xyz')).toBe(50000);
  });

  it('mengembalikan 0 jika input kosong atau tidak mengandung angka', () => {
    expect(cleanCurrencyInput('')).toBe(0);
    expect(cleanCurrencyInput('Rp .')).toBe(0);
  });
});

