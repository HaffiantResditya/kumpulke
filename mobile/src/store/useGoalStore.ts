import { create } from 'zustand';
import { Goal, GoalStatus } from '../types/goal';
import { goalService } from '../services/goalService';

export type FilterTab = 'all' | 'active' | 'completed' | 'cancelled';

interface GoalStore {
  goals: Goal[];
  isLoading: boolean;
  activeFilter: FilterTab;
  setActiveFilter: (filter: FilterTab) => void;
  fetchGoals: () => Promise<void>;
  addGoal: (goal: Goal) => void;
  updateGoalInState: (goal: Goal) => void;
  removeGoalFromState: (id: string) => void;
}

export const useGoalStore = create<GoalStore>((set, get) => ({
  goals: [],
  isLoading: false,
  activeFilter: 'all',

  setActiveFilter: (activeFilter) => set({ activeFilter }),

  fetchGoals: async () => {
    try {
      set({ isLoading: true });
      const goals = await goalService.getGoals();
      set({ goals, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  addGoal: (goal) => {
    set((state) => ({ goals: [goal, ...state.goals] }));
  },

  updateGoalInState: (updatedGoal) => {
    set((state) => ({
      goals: state.goals.map((g) => (g.id === updatedGoal.id ? updatedGoal : g)),
    }));
  },

  removeGoalFromState: (id) => {
    set((state) => ({
      goals: state.goals.filter((g) => g.id !== id),
    }));
  },
}));

