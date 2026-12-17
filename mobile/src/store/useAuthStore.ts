import { create } from 'zustand';
import { UserProfile } from '../types/user';
import { authService } from '../services/authService';

interface AuthStore {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isPasswordRecovery: boolean;
  initialize: () => Promise<void>;
  setUser: (user: UserProfile | null) => void;
  setPasswordRecovery: (val: boolean) => void;
  updateProfile: (name: string, phoneNumber?: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  isPasswordRecovery: false,

  initialize: async () => {
    try {
      set({ isLoading: true });
      const user = await authService.getCurrentUser();
      set({ user, isAuthenticated: !!user, isLoading: false });
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  setUser: (user) => set({ user, isAuthenticated: !!user }),

  setPasswordRecovery: (val) => set({ isPasswordRecovery: val }),

  updateProfile: async (name: string, phoneNumber?: string) => {
    const updated = await authService.updateProfile(name, phoneNumber);
    set({ user: updated });
  },

  logout: async () => {
    try {
      await authService.logout();
    } finally {
      set({ user: null, isAuthenticated: false });
    }
  },
}));

