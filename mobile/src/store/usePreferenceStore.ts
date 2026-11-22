import { create } from 'zustand';

interface PreferenceStore {
  hideBalance: boolean;
  reminderEnabled: boolean;
  toggleHideBalance: () => void;
  setHideBalance: (val: boolean) => void;
  setReminderEnabled: (val: boolean) => void;
}

export const usePreferenceStore = create<PreferenceStore>((set) => ({
  hideBalance: false,
  reminderEnabled: true,
  toggleHideBalance: () => set((state) => ({ hideBalance: !state.hideBalance })),
  setHideBalance: (val: boolean) => set({ hideBalance: val }),
  setReminderEnabled: (val: boolean) => set({ reminderEnabled: val }),
}));

