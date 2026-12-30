import { calculateSavingEstimate } from '../utils/savingEstimator';

function toLocalDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

describe('calculateSavingEstimate', () => {
  it('menghitung persentase progres dan sisa kekurangan dengan benar', () => {
    const result = calculateSavingEstimate(20000000, 12000000, null, 'active');

    expect(result.percentage).toBe(60);
    expect(result.remainingAmount).toBe(8000000);
    expect(result.isOverdue).toBe(false);
    expect(result.daysRemaining).toBeNull();
    expect(result.dailyRecommendation).toBeNull();
    expect(result.monthlyRecommendation).toBeNull();
  });

  it('membatasi persentase maksimal 100% dan sisa 0 saat saldo melebihi target', () => {
    const result = calculateSavingEstimate(10000000, 12500000, null, 'completed');

    expect(result.percentage).toBe(100);
    expect(result.remainingAmount).toBe(0);
    expect(result.isOverdue).toBe(false);
  });

  it('menghitung sisa hari dan saran nabung harian/bulanan untuk target aktif dengan tenggat masa depan', () => {
    const future = new Date();
    future.setDate(future.getDate() + 30);

    const result = calculateSavingEstimate(3000000, 0, toLocalDateStr(future), 'active');

    expect(result.isOverdue).toBe(false);
    expect(result.daysRemaining).toBeGreaterThanOrEqual(29);
    expect(result.daysRemaining).toBeLessThanOrEqual(31);
    expect(result.dailyRecommendation).toBeGreaterThan(0);
    expect(result.monthlyRecommendation).toBeGreaterThan(0);
  });

  it('mendeteksi status overdue ketika target aktif melewati tanggal tenggat', () => {
    const past = new Date();
    past.setDate(past.getDate() - 5);

    const result = calculateSavingEstimate(5000000, 1000000, toLocalDateStr(past), 'active');

    expect(result.isOverdue).toBe(true);
    expect(result.daysRemaining).toBeLessThan(0);
    expect(result.dailyRecommendation).toBeNull();
  });

  it('tidak menandai overdue jika target sudah selesai (completed)', () => {
    const past = new Date();
    past.setDate(past.getDate() - 10);

    const result = calculateSavingEstimate(5000000, 5000000, toLocalDateStr(past), 'completed');

    expect(result.percentage).toBe(100);
    expect(result.isOverdue).toBe(false);
    expect(result.daysRemaining).toBeNull();
  });

  it('tidak menandai overdue jika target berstatus dibatalkan (cancelled)', () => {
    const past = new Date();
    past.setDate(past.getDate() - 7);

    const result = calculateSavingEstimate(5000000, 1000000, toLocalDateStr(past), 'cancelled');

    expect(result.percentage).toBe(20);
    expect(result.isOverdue).toBe(false);
    expect(result.daysRemaining).toBeNull();
    expect(result.dailyRecommendation).toBeNull();
  });

  it('menghitung daysRemaining = 0 tanpa overdue saat tenggat jatuh hari ini', () => {
    const today = new Date();
    const result = calculateSavingEstimate(2000000, 500000, toLocalDateStr(today), 'active');

    expect(result.isOverdue).toBe(false);
    expect(result.daysRemaining).toBe(0);
    expect(result.dailyRecommendation).toBeNull();
  });
});

