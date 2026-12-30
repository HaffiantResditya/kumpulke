import * as Notifications from 'expo-notifications';
import {
  formatReminderTime,
  scheduleDailySavingReminder,
  cancelDailySavingReminder,
  sendTestSavingNotification,
} from '../services/notificationService';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: {
    DAILY: 'daily',
    TIME_INTERVAL: 'timeInterval',
  },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn().mockResolvedValue(null),
  getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  cancelScheduledNotificationAsync: jest.fn().mockResolvedValue(undefined),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('notif-id-1'),
}));

describe('notificationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
  });

  describe('formatReminderTime', () => {
    it('memformat jam dan menit dengan 2 digit nol di depan', () => {
      expect(formatReminderTime(7, 0)).toBe('07:00');
      expect(formatReminderTime(8, 5)).toBe('08:05');
      expect(formatReminderTime(0, 0)).toBe('00:00');
      expect(formatReminderTime(20, 30)).toBe('20:30');
      expect(formatReminderTime(23, 59)).toBe('23:59');
    });
  });

  describe('scheduleDailySavingReminder', () => {
    it('menjadwalkan pengingat harian pada jam 07:00 dan membatalkan jadwal lama', async () => {
      const result = await scheduleDailySavingReminder({
        hour: 7,
        minute: 0,
        userName: 'Testing Aplikasi',
        activeGoalsCount: 2,
      });

      expect(result).toEqual({ success: true });
      expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('kumpulke-daily-saving-reminder');
      expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          identifier: 'kumpulke-daily-saving-reminder',
          content: expect.objectContaining({
            body: expect.stringContaining('2 target impianmu'),
          }),
          trigger: expect.objectContaining({
            type: 'daily',
            hour: 7,
            minute: 0,
          }),
        })
      );
    });

    it('mengembalikan permission_denied jika izin notifikasi ditolak', async () => {
      (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({ status: 'denied' });
      (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValueOnce({ status: 'denied' });

      const result = await scheduleDailySavingReminder({ hour: 7, minute: 0 });
      expect(result).toEqual({ success: false, reason: 'permission_denied' });
      expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    });
  });

  describe('sendTestSavingNotification & cancelDailySavingReminder', () => {
    it('menjadwalkan notifikasi tes dalam 3 detik', async () => {
      const result = await sendTestSavingNotification({
        userName: 'Testing Aplikasi',
        activeGoalsCount: 1,
      });

      expect(result).toEqual({ success: true });
      expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          trigger: expect.objectContaining({
            type: 'timeInterval',
            seconds: 3,
            repeats: false,
          }),
        })
      );
    });

    it('membatalkan pengingat harian tanpa melempar error', async () => {
      await cancelDailySavingReminder();
      expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('kumpulke-daily-saving-reminder');
    });
  });
});
