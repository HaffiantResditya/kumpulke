export type GoalCategory = 
  | 'Gadget' 
  | 'Otomotif' 
  | 'Liburan' 
  | 'Dana Darurat' 
  | 'Elektronik' 
  | 'Lainnya';

export type GoalStatus = 'active' | 'completed' | 'cancelled';

export interface Goal {
  id: string;
  userId: string;
  title: string;
  category: GoalCategory;
  targetAmount: number;
  currentAmount: number;
  targetDate: string | null;
  imageUrl: string | null;
  status: GoalStatus;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGoalInput {
  title: string;
  category: GoalCategory;
  targetAmount: number;
  targetDate?: string | null;
  imageUrl?: string | null;
}

export interface UpdateGoalInput {
  title?: string;
  category?: GoalCategory;
  targetAmount?: number;
  targetDate?: string | null;
  imageUrl?: string | null;
  status?: GoalStatus;
  completedAt?: string | null;
}

