import {
  normalizeIndonesianPhone,
  buildGoalRecapMessage,
  buildAnalyticsRecapMessage,
} from '../utils/whatsappHelper';
import { Goal } from '../types/goal';

describe('normalizeIndonesianPhone', () => {
  it('mengubah format 08xx menjadi 628xx tanpa simbol', () => {
    expect(normalizeIndonesianPhone('0812-3456-7890')).toBe('6281234567890');
    expect(normalizeIndonesianPhone('+62 812 3456 7890')).toBe('6281234567890');
    expect(normalizeIndonesianPhone('81234567890')).toBe('6281234567890');
  });

  it('mengembalikan null untuk input kosong atau terlalu pendek', () => {
    expect(normalizeIndonesianPhone('')).toBeNull();
    expect(normalizeIndonesianPhone(null)).toBeNull();
    expect(normalizeIndonesianPhone('08123')).toBeNull();
  });
});

describe('buildGoalRecapMessage & buildAnalyticsRecapMessage', () => {
  const sampleGoal: Goal = {
    id: 'goal-1',
    userId: 'user-1',
    title: 'PlayStation 5',
    category: 'Gadget',
    targetAmount: 10000000,
    currentAmount: 10000000,
    targetDate: null,
    imageUrl: null,
    status: 'completed',
    completedAt: '2026-12-17T00:00:00Z',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-17T00:00:00Z',
  };

  it('membuat pesan perayaan saat target berstatus completed', () => {
    const msg = buildGoalRecapMessage(
      sampleGoal,
      { percentage: 100, remainingAmount: 0, daysRemaining: null, dailyRecommendation: null },
      'Haffiant'
    );

    expect(msg).toContain('TARGET TABUNGAN TERCAPAI');
    expect(msg).toContain('PlayStation 5');
    expect(msg).toContain('Rp 10.000.000');
  });

  it('membuat pesan laporan analisis dengan persentase total akurat', () => {
    const msg = buildAnalyticsRecapMessage({
      userName: 'Haffiant',
      period: '6 Bulan',
      totalDeposit: 5000000,
      totalWithdraw: 500000,
      totalSaved: 5000000,
      totalTarget: 10000000,
      activeCount: 1,
      completedCount: 1,
    });

    expect(msg).toContain('Laporan Analisis Tabungan');
    expect(msg).toContain('Rp 5.000.000 / Rp 10.000.000 (50.0%)');
  });
});

