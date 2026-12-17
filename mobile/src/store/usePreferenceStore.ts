import { create } from 'zustand';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const STORAGE_KEY = 'kumpulke_preferences_v1';

interface PersistedPreferences {
  hideBalance: boolean;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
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
  isHydrated: boolean;
  loadPreferences: () => Promise<void>;
  toggleHideBalance: () => void;
  setHideBalance: (val: boolean) => void;
  setReminderEnabled: (val: boolean) => void;
  setReminderTime: (hour: number, minute: number) => void;
}

export const usePreferenceStore = create<PreferenceStore>((set, get) => ({
  hideBalance: false,
  reminderEnabled: false,
  reminderHour: 20,
  reminderMinute: 0,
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
        isHydrated: true,
      });
    } else {
      set({ isHydrated: true });
    }
  },

  toggleHideBalance: () => {
    const next = !get().hideBalance;
    set({ hideBalance: next });
    const s = get();
    writePersisted({
      hideBalance: next,
      reminderEnabled: s.reminderEnabled,
      reminderHour: s.reminderHour,
      reminderMinute: s.reminderMinute,
    });
  },

  setHideBalance: (val: boolean) => {
    set({ hideBalance: val });
    const s = get();
    writePersisted({
      hideBalance: val,
      reminderEnabled: s.reminderEnabled,
      reminderHour: s.reminderHour,
      reminderMinute: s.reminderMinute,
    });
  },

  setReminderEnabled: (val: boolean) => {
    set({ reminderEnabled: val });
    const s = get();
    writePersisted({
      hideBalance: s.hideBalance,
      reminderEnabled: val,
      reminderHour: s.reminderHour,
      reminderMinute: s.reminderMinute,
    });
  },

  setReminderTime: (hour: number, minute: number) => {
    const safeHour = Math.max(0, Math.min(23, hour));
    const safeMinute = Math.max(0, Math.min(59, minute));
    set({ reminderHour: safeHour, reminderMinute: safeMinute });
    const s = get();
    writePersisted({
      hideBalance: s.hideBalance,
      reminderEnabled: s.reminderEnabled,
      reminderHour: safeHour,
      reminderMinute: safeMinute,
    });
  },
}));
