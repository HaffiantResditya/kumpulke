import { supabase } from '../lib/supabase';
import { SavingLog, SavingTransactionInput, TransactionRpcResult } from '../types/transaction';

export const transactionService = {
  /**
   * Panggil PostgreSQL RPC record_saving_transaction untuk transaksi atomik
   */
  async recordTransaction(input: SavingTransactionInput): Promise<TransactionRpcResult> {
    const { data, error } = await supabase.rpc('record_saving_transaction', {
      p_goal_id: input.goalId,
      p_type: input.type,
      p_amount: input.amount,
      p_note: input.note || null,
    });

    if (error) throw error;
    return data as TransactionRpcResult;
  },

  /**
   * Ambil riwayat transaksi khusus 1 target
   */
  async getGoalTransactions(goalId: string): Promise<SavingLog[]> {
    const { data, error } = await supabase
      .from('saving_logs')
      .select('*')
      .eq('goal_id', goalId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data || []).map((row) => ({
      id: row.id,
      goalId: row.goal_id,
      userId: row.user_id,
      type: row.type,
      amount: Number(row.amount),
      note: row.note,
      createdAt: row.created_at,
    }));
  },

  /**
   * Ambil seluruh riwayat transaksi global (Tab 2: Riwayat Global)
   */
  async getAllTransactions(): Promise<SavingLog[]> {
    const { data, error } = await supabase
      .from('saving_logs')
      .select(`
        id,
        goal_id,
        user_id,
        type,
        amount,
        note,
        created_at,
        goals (
          title,
          category
        )
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data || []).map((row: any) => ({
      id: row.id,
      goalId: row.goal_id,
      userId: row.user_id,
      type: row.type,
      amount: Number(row.amount),
      note: row.note,
      createdAt: row.created_at,
      goalTitle: row.goals?.title || 'Target',
      goalCategory: row.goals?.category || 'Lainnya',
    }));
  },
};

