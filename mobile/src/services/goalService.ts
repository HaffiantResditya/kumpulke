import { supabase } from '../lib/supabase';
import { Goal, CreateGoalInput, UpdateGoalInput } from '../types/goal';

function mapGoalFromDb(row: any): Goal {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    category: row.category,
    targetAmount: Number(row.target_amount),
    currentAmount: Number(row.current_amount),
    targetDate: row.target_date,
    imageUrl: row.image_url,
    status: row.status,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const goalService = {
  async getGoals(): Promise<Goal[]> {
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map(mapGoalFromDb);
  },

  async getGoalById(id: string): Promise<Goal | null> {
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data ? mapGoalFromDb(data) : null;
  },

  async createGoal(input: CreateGoalInput): Promise<Goal> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Pengguna belum terautentikasi.');

    const { data, error } = await supabase
      .from('goals')
      .insert({
        user_id: user.id,
        title: input.title,
        category: input.category,
        target_amount: input.targetAmount,
        current_amount: 0,
        target_date: input.targetDate || null,
        image_url: input.imageUrl || null,
        status: 'active',
      })
      .select()
      .single();

    if (error) throw error;
    return mapGoalFromDb(data);
  },

  async updateGoal(id: string, input: UpdateGoalInput): Promise<Goal> {
    const updates: any = { updated_at: new Date().toISOString() };
    if (input.title !== undefined) updates.title = input.title;
    if (input.category !== undefined) updates.category = input.category;
    if (input.targetAmount !== undefined) updates.target_amount = input.targetAmount;
    if (input.targetDate !== undefined) updates.target_date = input.targetDate;
    if (input.imageUrl !== undefined) updates.image_url = input.imageUrl;
    if (input.status !== undefined) updates.status = input.status;
    if (input.completedAt !== undefined) updates.completed_at = input.completedAt;

    const { data, error } = await supabase
      .from('goals')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return mapGoalFromDb(data);
  },

  async cancelGoal(id: string): Promise<Goal> {
    return this.updateGoal(id, { status: 'cancelled' });
  },

  /**
   * Kembalikan target yang dibatalkan ke status 'active' (atau 'completed' jika saldo sudah >= target).
   */
  async restoreGoal(goal: Pick<Goal, 'id' | 'currentAmount' | 'targetAmount'>): Promise<Goal> {
    const isCompleted = goal.currentAmount >= goal.targetAmount;
    return this.updateGoal(goal.id, {
      status: isCompleted ? 'completed' : 'active',
      completedAt: isCompleted ? new Date().toISOString() : null,
    });
  },

  async deleteGoal(id: string): Promise<void> {
    const { error } = await supabase.from('goals').delete().eq('id', id);
    if (error) throw error;
  },
};

