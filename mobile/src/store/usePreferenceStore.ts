import { create } from 'zustand';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const STORAGE_KEY = 'kumpulke_preferences_v1';

interface PersistedPreferences {
  hideBalance: boolean;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  darkMode: boolean;
}

async function readPersisted(): Promise<Partial<PersistedPreferences> | null> {
  try {
    let raw: string | null = null;
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        raw = localStorage.getItem(STORAGE_KEY);
      }
    } else {
      raw = await SecureStore.getItemAsync(STORAGE_KEY);
    }
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function writePersisted(data: PersistedPreferences): Promise<void> {
  try {
    const raw = JSON.stringify(data);
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, raw);
      }
    } else {
      await SecureStore.setItemAsync(STORAGE_KEY, raw);
    }
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
}

interface PreferenceStore {
  hideBalance: boolean;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  darkMode: boolean;
  isHydrated: boolean;
  loadPreferences: () => Promise<void>;
  toggleHideBalance: () => void;
  setHideBalance: (val: boolean) => void;
  setReminderEnabled: (val: boolean) => void;
  setReminderTime: (hour: number, minute: number) => void;
  toggleDarkMode: () => void;
  setDarkMode: (val: boolean) => void;
}

function persistSnapshot(state: PreferenceStore) {
  writePersisted({
    hideBalance: state.hideBalance,
    reminderEnabled: state.reminderEnabled,
    reminderHour: state.reminderHour,
    reminderMinute: state.reminderMinute,
    darkMode: state.darkMode,
  });
}

export const usePreferenceStore = create<PreferenceStore>((set, get) => ({
  hideBalance: false,
  reminderEnabled: false,
  reminderHour: 20,
  reminderMinute: 0,
  darkMode: false,
  isHydrated: false,

  loadPreferences: async () => {
    const saved = await readPersisted();
    if (saved) {
      set({
        hideBalance: typeof saved.hideBalance === 'boolean' ? saved.hideBalance : false,
        reminderEnabled: typeof saved.reminderEnabled === 'boolean' ? saved.reminderEnabled : false,
        reminderHour:
          typeof saved.reminderHour === 'number' && saved.reminderHour >= 0 && saved.reminderHour <= 23
            ? saved.reminderHour
            : 20,
        reminderMinute:
          typeof saved.reminderMinute === 'number' && saved.reminderMinute >= 0 && saved.reminderMinute <= 59
            ? saved.reminderMinute
            : 0,
        darkMode: typeof saved.darkMode === 'boolean' ? saved.darkMode : false,
        isHydrated: true,
      });
    } else {
      set({ isHydrated: true });
    }
  },

  toggleHideBalance: () => {
    set((state) => ({ hideBalance: !state.hideBalance }));
    persistSnapshot(get());
  },

  setHideBalance: (val: boolean) => {
    set({ hideBalance: val });
    persistSnapshot(get());
  },

  setReminderEnabled: (val: boolean) => {
    set({ reminderEnabled: val });
    persistSnapshot(get());
  },

  setReminderTime: (hour: number, minute: number) => {
    const safeHour = Math.max(0, Math.min(23, hour));
    const safeMinute = Math.max(0, Math.min(59, minute));
    set({ reminderHour: safeHour, reminderMinute: safeMinute });
    persistSnapshot(get());
  },

  toggleDarkMode: () => {
    set((state) => ({ darkMode: !state.darkMode }));
    persistSnapshot(get());
  },

  setDarkMode: (val: boolean) => {
    set({ darkMode: val });
    persistSnapshot(get());
  },
}));
