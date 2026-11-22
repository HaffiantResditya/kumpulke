export type TransactionType = 'deposit' | 'withdraw';

export interface SavingLog {
  id: string;
  goalId: string;
  userId: string;
  type: TransactionType;
  amount: number;
  note: string | null;
  createdAt: string;
  goalTitle?: string;
  goalCategory?: string;
}

export interface SavingTransactionInput {
  goalId: string;
  type: TransactionType;
  amount: number;
  note?: string;
}

export interface TransactionRpcResult {
  success: boolean;
  log_id: string;
  new_current_amount: number;
  target_amount: number;
  status: 'active' | 'completed';
}

