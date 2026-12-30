import { supabase } from '../lib/supabase';
import { goalService } from '../services/goalService';

jest.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: jest.fn(),
    },
    from: jest.fn(),
  },
}));

const sampleDbRow = {
  id: 'goal-1',
  user_id: 'user-1',
  title: 'PlayStation 5 Disc Edition',
  category: 'Gadget',
  target_amount: '10000000',
  current_amount: '1000000',
  target_date: '2027-06-30',
  image_url: null,
  status: 'active',
  completed_at: null,
  created_at: '2026-12-30T00:00:00Z',
  updated_at: '2026-12-30T00:00:00Z',
};

describe('goalService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('getGoals mengambil daftar target dan memetakan kolom DB ke camelCase', async () => {
    const orderMock = jest.fn().mockResolvedValue({ data: [sampleDbRow], error: null });
    const selectMock = jest.fn().mockReturnValue({ order: orderMock });
    (supabase.from as jest.Mock).mockReturnValue({ select: selectMock });

    const goals = await goalService.getGoals();

    expect(supabase.from).toHaveBeenCalledWith('goals');
    expect(goals).toHaveLength(1);
    expect(goals[0]).toEqual({
      id: 'goal-1',
      userId: 'user-1',
      title: 'PlayStation 5 Disc Edition',
      category: 'Gadget',
      targetAmount: 10000000,
      currentAmount: 1000000,
      targetDate: '2027-06-30',
      imageUrl: null,
      status: 'active',
      completedAt: null,
      createdAt: '2026-12-30T00:00:00Z',
      updatedAt: '2026-12-30T00:00:00Z',
    });
  });

  it('createGoal menyimpan target baru dengan status active dan saldo awal 0', async () => {
    (supabase.auth.getUser as jest.Mock).mockResolvedValue({
      data: { user: { id: 'user-1' } },
    });

    const singleMock = jest.fn().mockResolvedValue({
      data: { ...sampleDbRow, current_amount: '0' },
      error: null,
    });
    const selectMock = jest.fn().mockReturnValue({ single: singleMock });
    const insertMock = jest.fn().mockReturnValue({ select: selectMock });
    (supabase.from as jest.Mock).mockReturnValue({ insert: insertMock });

    const created = await goalService.createGoal({
      title: 'PlayStation 5 Disc Edition',
      category: 'Gadget',
      targetAmount: 10000000,
      targetDate: '2027-06-30',
    });

    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'user-1',
        title: 'PlayStation 5 Disc Edition',
        category: 'Gadget',
        target_amount: 10000000,
        current_amount: 0,
        target_date: '2027-06-30',
        status: 'active',
      })
    );
    expect(created.currentAmount).toBe(0);
    expect(created.status).toBe('active');
  });

  it('createGoal melempar error jika pengguna belum terautentikasi', async () => {
    (supabase.auth.getUser as jest.Mock).mockResolvedValue({
      data: { user: null },
    });

    await expect(
      goalService.createGoal({
        title: 'Target Baru',
        category: 'Lainnya',
        targetAmount: 500000,
      })
    ).rejects.toThrow('Pengguna belum terautentikasi.');
  });

  it('cancelGoal mengubah status target menjadi cancelled', async () => {
    const singleMock = jest.fn().mockResolvedValue({
      data: { ...sampleDbRow, status: 'cancelled' },
      error: null,
    });
    const selectMock = jest.fn().mockReturnValue({ single: singleMock });
    const eqMock = jest.fn().mockReturnValue({ select: selectMock });
    const updateMock = jest.fn().mockReturnValue({ eq: eqMock });
    (supabase.from as jest.Mock).mockReturnValue({ update: updateMock });

    const cancelled = await goalService.cancelGoal('goal-1');

    expect(updateMock).toHaveBeenCalledWith(expect.objectContaining({ status: 'cancelled' }));
    expect(eqMock).toHaveBeenCalledWith('id', 'goal-1');
    expect(cancelled.status).toBe('cancelled');
  });

  it('restoreGoal memulihkan ke active jika saldo belum mencapai target, atau completed jika sudah tercapai', async () => {
    const singleMock = jest
      .fn()
      .mockResolvedValueOnce({ data: { ...sampleDbRow, status: 'active' }, error: null })
      .mockResolvedValueOnce({
        data: { ...sampleDbRow, current_amount: '10000000', status: 'completed', completed_at: '2026-12-30T00:00:00Z' },
        error: null,
      });
    const selectMock = jest.fn().mockReturnValue({ single: singleMock });
    const eqMock = jest.fn().mockReturnValue({ select: selectMock });
    const updateMock = jest.fn().mockReturnValue({ eq: eqMock });
    (supabase.from as jest.Mock).mockReturnValue({ update: updateMock });

    const restoredActive = await goalService.restoreGoal({
      id: 'goal-1',
      currentAmount: 1000000,
      targetAmount: 10000000,
    });
    expect(updateMock).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ status: 'active', completed_at: null })
    );
    expect(restoredActive.status).toBe('active');

    const restoredCompleted = await goalService.restoreGoal({
      id: 'goal-1',
      currentAmount: 10000000,
      targetAmount: 10000000,
    });
    expect(updateMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ status: 'completed', completed_at: expect.any(String) })
    );
    expect(restoredCompleted.status).toBe('completed');
  });

  it('deleteGoal menghapus target berdasarkan id', async () => {
    const eqMock = jest.fn().mockResolvedValue({ error: null });
    const deleteMock = jest.fn().mockReturnValue({ eq: eqMock });
    (supabase.from as jest.Mock).mockReturnValue({ delete: deleteMock });

    await goalService.deleteGoal('goal-1');

    expect(supabase.from).toHaveBeenCalledWith('goals');
    expect(eqMock).toHaveBeenCalledWith('id', 'goal-1');
  });
});

