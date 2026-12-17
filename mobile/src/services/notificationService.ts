import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const REMINDER_CHANNEL_ID = 'kumpulke-saving-reminders';
const DAILY_REMINDER_IDENTIFIER = 'kumpulke-daily-saving-reminder';

let isHandlerConfigured = false;
let isChannelConfigured = false;

/**
 * Mengatur perilaku notifikasi saat aplikasi sedang terbuka (foreground)
 * dan mendaftarkan Android Notification Channel.
 */
export async function configureNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;

  if (!isHandlerConfigured) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    isHandlerConfigured = true;
  }

  if (Platform.OS === 'android' && !isChannelConfigured) {
    try {
      await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
        name: 'Pengingat Menabung Kumpulke',
        description: 'Notifikasi pengingat rutin harian untuk target tabungan impian Anda.',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF0DA775',
      });
      isChannelConfigured = true;
    } catch {
      // Fallback aman (mis. pada keterbatasan Expo Go Android): tetap lanjut memakai channel default
      isChannelConfigured = false;
    }
  }
}

/**
 * Meminta izin notifikasi dari sistem operasi (Android 13+ & iOS).
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  await configureNotifications();

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === 'granted') {
    return true;
  }

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Membatalkan jadwal pengingat menabung harian yang aktif.
 */
export async function cancelDailySavingReminder(): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    await Notifications.cancelScheduledNotificationAsync(DAILY_REMINDER_IDENTIFIER);
  } catch {
    // Abaikan jika belum ada jadwal dengan identifier tersebut
  }
}

/**
 * Menjadwalkan notifikasi lokal harian pada jam & menit tertentu.
 * Mengembalikan true jika berhasil dijadwalkan, atau false jika izin ditolak / platform web.
 */
export async function scheduleDailySavingReminder(params: {
  hour: number;
  minute: number;
  userName?: string;
  activeGoalsCount?: number;
}): Promise<{ success: boolean; reason?: 'web' | 'permission_denied' }> {
  if (Platform.OS === 'web') {
    return { success: false, reason: 'web' };
  }

  const granted = await requestNotificationPermissions();
  if (!granted) {
    return { success: false, reason: 'permission_denied' };
  }

  // Batalkan jadwal lama agar tidak duplikat
  await cancelDailySavingReminder();

  const greeting = params.userName ? `Halo ${params.userName}!` : 'Halo!';
  const body =
    params.activeGoalsCount && params.activeGoalsCount > 0
      ? `${greeting} Jangan lupa sisihkan dana hari ini untuk ${params.activeGoalsCount} target impianmu di Kumpulke.`
      : `${greeting} Yuk sisihkan sedikit dana hari ini agar impianmu makin cepat terwujud!`;

  await Notifications.scheduleNotificationAsync({
    identifier: DAILY_REMINDER_IDENTIFIER,
    content: {
      title: '🎯 Waktunya Menabung — Kumpulke',
      body,
      sound: 'default',
      data: { screen: '/(tabs)' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: params.hour,
      minute: params.minute,
      ...(Platform.OS === 'android' && isChannelConfigured
        ? { channelId: REMINDER_CHANNEL_ID }
        : {}),
    },
  });

  return { success: true };
}

/**
 * Mengirim notifikasi uji coba dalam 3 detik agar pengguna dapat langsung
 * memverifikasi notifikasi berjalan di perangkat mereka.
 */
export async function sendTestSavingNotification(params: {
  userName?: string;
  activeGoalsCount?: number;
}): Promise<{ success: boolean; reason?: 'web' | 'permission_denied' }> {
  if (Platform.OS === 'web') {
    return { success: false, reason: 'web' };
  }

  const granted = await requestNotificationPermissions();
  if (!granted) {
    return { success: false, reason: 'permission_denied' };
  }

  const greeting = params.userName ? `Halo ${params.userName}!` : 'Halo!';
  const body =
    params.activeGoalsCount && params.activeGoalsCount > 0
      ? `${greeting} Pengingat Kumpulke aktif untuk ${params.activeGoalsCount} target impianmu. Semangat menabung!`
      : `${greeting} Notifikasi pengingat Kumpulke sudah aktif dan siap menemani target tabunganmu!`;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🔔 Tes Pengingat — Kumpulke',
      body,
      sound: 'default',
      data: { screen: '/(tabs)' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3,
      repeats: false,
      ...(Platform.OS === 'android' && isChannelConfigured
        ? { channelId: REMINDER_CHANNEL_ID }
        : {}),
    },
  });

  return { success: true };
}

/**
 * Format jam & menit ke string "HH:MM" (contoh: 08:05, 20:00)
 */
export function formatReminderTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

