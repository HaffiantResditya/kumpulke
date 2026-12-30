import { supabase } from '../lib/supabase';
import { transactionService } from '../services/transactionService';

jest.mock('../lib/supabase', () => ({
  supabase: {
    rpc: jest.fn(),
    from: jest.fn(),
  },
}));

describe('transactionService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('recordTransaction', () => {
    it('mencatat transaksi setor (deposit) via RPC record_saving_transaction', async () => {
      const rpcResponse = {
        success: true,
        log_id: 'log-1',
        new_current_amount: 1000000,
        target_amount: 10000000,
        status: 'active' as const,
      };
      (supabase.rpc as jest.Mock).mockResolvedValue({ data: rpcResponse, error: null });

      const result = await transactionService.recordTransaction({
        goalId: 'goal-1',
        type: 'deposit',
        amount: 1000000,
        note: 'Bonus kerja lembur',
      });

      expect(supabase.rpc).toHaveBeenCalledWith('record_saving_transaction', {
        p_goal_id: 'goal-1',
        p_type: 'deposit',
        p_amount: 1000000,
        p_note: 'Bonus kerja lembur',
      });
      expect(result).toEqual(rpcResponse);
    });

    it('mencatat transaksi tarik (withdraw) via RPC record_saving_transaction', async () => {
      const rpcResponse = {
        success: true,
        log_id: 'log-2',
        new_current_amount: 900000,
        target_amount: 10000000,
        status: 'active' as const,
      };
      (supabase.rpc as jest.Mock).mockResolvedValue({ data: rpcResponse, error: null });

      const result = await transactionService.recordTransaction({
        goalId: 'goal-1',
        type: 'withdraw',
        amount: 100000,
        note: 'Keperluan mendadak',
      });

      expect(supabase.rpc).toHaveBeenCalledWith('record_saving_transaction', {
        p_goal_id: 'goal-1',
        p_type: 'withdraw',
        p_amount: 100000,
        p_note: 'Keperluan mendadak',
      });
      expect(result.new_current_amount).toBe(900000);
    });

    it('melempar error ketika RPC gagal (misalnya saldo penarikan tidak mencukupi)', async () => {
      (supabase.rpc as jest.Mock).mockResolvedValue({
        data: null,
        error: new Error('Saldo tabungan tidak mencukupi'),
      });

      await expect(
        transactionService.recordTransaction({
          goalId: 'goal-1',
          type: 'withdraw',
          amount: 99999999,
        })
      ).rejects.toThrow('Saldo tabungan tidak mencukupi');
    });
  });

  describe('getGoalTransactions & getAllTransactions', () => {
    it('getGoalTransactions mengambil dan memetakan riwayat khusus satu target', async () => {
      const orderMock = jest.fn().mockResolvedValue({
        data: [
          {
            id: 'log-1',
            goal_id: 'goal-1',
            user_id: 'user-1',
            type: 'deposit',
            amount: '1000000',
            note: 'Bonus kerja lembur',
            created_at: '2026-12-30T08:00:00Z',
          },
        ],
        error: null,
      });
      const eqMock = jest.fn().mockReturnValue({ order: orderMock });
      const selectMock = jest.fn().mockReturnValue({ eq: eqMock });
      (supabase.from as jest.Mock).mockReturnValue({ select: selectMock });

      const logs = await transactionService.getGoalTransactions('goal-1');

      expect(supabase.from).toHaveBeenCalledWith('saving_logs');
      expect(eqMock).toHaveBeenCalledWith('goal_id', 'goal-1');
      expect(logs).toHaveLength(1);
      expect(logs[0]).toEqual({
        id: 'log-1',
        goalId: 'goal-1',
        userId: 'user-1',
        type: 'deposit',
        amount: 1000000,
        note: 'Bonus kerja lembur',
        createdAt: '2026-12-30T08:00:00Z',
      });
    });

    it('getAllTransactions memetakan riwayat global beserta judul/kategori target dan fallback default', async () => {
      const orderMock = jest.fn().mockResolvedValue({
        data: [
          {
            id: 'log-1',
            goal_id: 'goal-1',
            user_id: 'user-1',
            type: 'deposit',
            amount: '1000000',
            note: 'Bonus kerja lembur',
            created_at: '2026-12-30T08:00:00Z',
            goals: { title: 'PlayStation 5 Disc Edition', category: 'Gadget' },
          },
          {
            id: 'log-2',
            goal_id: 'goal-2',
            user_id: 'user-1',
            type: 'withdraw',
            amount: '100000',
            note: 'Keperluan mendadak',
            created_at: '2026-12-30T09:00:00Z',
            goals: null,
          },
        ],
        error: null,
      });
      const selectMock = jest.fn().mockReturnValue({ order: orderMock });
      (supabase.from as jest.Mock).mockReturnValue({ select: selectMock });

      const logs = await transactionService.getAllTransactions();

      expect(logs).toHaveLength(2);
      expect(logs[0].goalTitle).toBe('PlayStation 5 Disc Edition');
      expect(logs[0].goalCategory).toBe('Gadget');
      expect(logs[1].goalTitle).toBe('Target');
      expect(logs[1].goalCategory).toBe('Lainnya');
      expect(logs[1].amount).toBe(100000);
    });
  });
});
