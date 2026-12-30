import * as SecureStore from 'expo-secure-store';
import { usePreferenceStore } from '../store/usePreferenceStore';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
}));

describe('usePreferenceStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    usePreferenceStore.setState({
      hideBalance: false,
      reminderEnabled: false,
      reminderHour: 20,
      reminderMinute: 0,
      darkMode: false,
      isHydrated: false,
    });
  });

  it('mengubah dan menyimpan status Mode Gelap (darkMode)', () => {
    usePreferenceStore.getState().toggleDarkMode();
    expect(usePreferenceStore.getState().darkMode).toBe(true);
    expect(SecureStore.setItemAsync).toHaveBeenCalled();

    usePreferenceStore.getState().toggleDarkMode();
    expect(usePreferenceStore.getState().darkMode).toBe(false);
  });

  it('mengubah dan menyimpan status Sembunyikan Saldo (hideBalance)', () => {
    usePreferenceStore.getState().toggleHideBalance();
    expect(usePreferenceStore.getState().hideBalance).toBe(true);

    usePreferenceStore.getState().setHideBalance(false);
    expect(usePreferenceStore.getState().hideBalance).toBe(false);
  });

  it('mengatur jam pengingat dengan pembatasan rentang valid (0-23 & 0-59)', () => {
    usePreferenceStore.getState().setReminderEnabled(true);
    usePreferenceStore.getState().setReminderTime(7, 0);

    expect(usePreferenceStore.getState().reminderEnabled).toBe(true);
    expect(usePreferenceStore.getState().reminderHour).toBe(7);
    expect(usePreferenceStore.getState().reminderMinute).toBe(0);

    // Uji batas luar rentang
    usePreferenceStore.getState().setReminderTime(29, -5);
    expect(usePreferenceStore.getState().reminderHour).toBe(23);
    expect(usePreferenceStore.getState().reminderMinute).toBe(0);
  });

  it('memuat preferensi tersimpan dari SecureStore saat loadPreferences', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce(
      JSON.stringify({
        hideBalance: true,
        reminderEnabled: true,
        reminderHour: 7,
        reminderMinute: 30,
        darkMode: true,
      })
    );

    await usePreferenceStore.getState().loadPreferences();
    const state = usePreferenceStore.getState();

    expect(state.isHydrated).toBe(true);
    expect(state.hideBalance).toBe(true);
    expect(state.reminderEnabled).toBe(true);
    expect(state.reminderHour).toBe(7);
    expect(state.reminderMinute).toBe(30);
    expect(state.darkMode).toBe(true);
  });
});

