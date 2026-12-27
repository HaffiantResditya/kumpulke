import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Switch,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  LogOut,
  Target,
  CheckCircle2,
  Shield,
  Edit3,
  Award,
  Bell,
  Eye,
  EyeOff,
  HelpCircle,
  Info,
  Check,
  X,
  Sparkles,
  Lock,
  Wallet,
  MessageCircle,
  Clock,
  BellRing,
  ChevronUp,
  ChevronDown,
  Moon,
  Sun,
} from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../../src/constants/theme';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useGoalStore } from '../../src/store/useGoalStore';
import { usePreferenceStore } from '../../src/store/usePreferenceStore';
import { formatRupiah } from '../../src/utils/formatRupiah';
import { buildReminderMessage, normalizeIndonesianPhone, openWhatsAppMessage } from '../../src/utils/whatsappHelper';
import {
  scheduleDailySavingReminder,
  cancelDailySavingReminder,
  sendTestSavingNotification,
  formatReminderTime,
} from '../../src/services/notificationService';

const REMINDER_PRESETS = [
  { label: '07:00', hour: 7, minute: 0 },
  { label: '12:00', hour: 12, minute: 0 },
  { label: '18:00', hour: 18, minute: 0 },
  { label: '20:00', hour: 20, minute: 0 },
  { label: '21:00', hour: 21, minute: 0 },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, updateProfile, logout } = useAuthStore();
  const { goals } = useGoalStore();
  const {
    hideBalance,
    setHideBalance,
    reminderEnabled,
    setReminderEnabled,
    reminderHour,
    reminderMinute,
    setReminderTime,
    darkMode,
    setDarkMode,
  } = usePreferenceStore();
  const { colors, shadows } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // Modal States
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showFaqModal, setShowFaqModal] = useState(false);
  const [showTimeModal, setShowTimeModal] = useState(false);

  // Reminder Time Picker Draft State
  const [draftHour, setDraftHour] = useState(reminderHour);
  const [draftMinute, setDraftMinute] = useState(reminderMinute);
  const [isScheduling, setIsScheduling] = useState(false);

  // Edit Profile Form State
  const [editName, setEditName] = useState(user?.name || '');
  const [editPhone, setEditPhone] = useState(user?.phoneNumber || '');
  const [isUpdating, setIsUpdating] = useState(false);

  // Data calculations
  const activeGoals = goals.filter((g) => g.status === 'active').length;
  const completedGoals = goals.filter((g) => g.status === 'completed').length;
  const totalSaved = goals.reduce((acc, g) => acc + g.currentAmount, 0);

  // Badges Calculation
  const hasFirstGoal = goals.length > 0;
  const hasCompletedGoal = completedGoals > 0;
  const hasEmergencyFund = goals.some((g) => g.category === 'Dana Darurat');
  const hasSubstantialSavings = totalSaved >= 1000000;

  const handleOpenEdit = () => {
    setEditName(user?.name || '');
    setEditPhone(user?.phoneNumber || '');
    setShowEditModal(true);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('Perhatian', 'Nama tidak boleh kosong.');
      return;
    }

    try {
      setIsUpdating(true);
      await updateProfile(editName.trim(), editPhone.trim());
      setShowEditModal(false);
      Alert.alert('Sukses', 'Profil berhasil diperbarui!');
    } catch (err: any) {
      Alert.alert('Gagal', err.message || 'Gagal memperbarui profil.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleConfirmLogout = async () => {
    setShowLogoutModal(false);
    await logout();
    router.replace('/(auth)/login');
  };

  const handleToggleReminder = async (nextVal: boolean) => {
    if (isScheduling) return;
    try {
      setIsScheduling(true);
      if (nextVal) {
        const res = await scheduleDailySavingReminder({
          hour: reminderHour,
          minute: reminderMinute,
          userName: user?.name,
          activeGoalsCount: activeGoals,
        });

        if (!res.success) {
          if (res.reason === 'permission_denied') {
            Alert.alert(
              'Izin Notifikasi Ditolak',
              'Aktifkan izin notifikasi Kumpulke di Pengaturan HP Anda agar pengingat harian dapat berjalan.'
            );
            setReminderEnabled(false);
            return;
          }
          if (res.reason === 'web') {
            setReminderEnabled(true);
            Alert.alert(
              'Info Browser',
              'Notifikasi terjadwal otomatis berjalan di aplikasi Android/iOS. Pengaturan jam Anda tetap disimpan.'
            );
            return;
          }
        }

        setReminderEnabled(true);
        Alert.alert(
          'Pengingat Aktif',
          `Notifikasi menabung harian dijadwalkan setiap hari pukul ${formatReminderTime(reminderHour, reminderMinute)}.`
        );
      } else {
        await cancelDailySavingReminder();
        setReminderEnabled(false);
      }
    } catch (err: any) {
      Alert.alert('Gagal', err?.message || 'Gagal mengatur jadwal notifikasi.');
    } finally {
      setIsScheduling(false);
    }
  };

  const handleOpenTimePicker = () => {
    setDraftHour(reminderHour);
    setDraftMinute(reminderMinute);
    setShowTimeModal(true);
  };

  const handleSaveReminderTime = async () => {
    try {
      setIsScheduling(true);
      setReminderTime(draftHour, draftMinute);
      setShowTimeModal(false);

      if (reminderEnabled) {
        const res = await scheduleDailySavingReminder({
          hour: draftHour,
          minute: draftMinute,
          userName: user?.name,
          activeGoalsCount: activeGoals,
        });

        if (res.success) {
          Alert.alert(
            'Jadwal Diperbarui',
            `Pengingat menabung harian kini aktif setiap pukul ${formatReminderTime(draftHour, draftMinute)}.`
          );
        } else if (res.reason === 'permission_denied') {
          Alert.alert(
            'Izin Notifikasi Diperlukan',
            'Jam disimpan, namun izin notifikasi belum aktif di Pengaturan HP Anda.'
          );
        }
      }
    } catch (err: any) {
      Alert.alert('Gagal', err?.message || 'Gagal memperbarui jadwal notifikasi.');
    } finally {
      setIsScheduling(false);
    }
  };

  const handleTestNotification = async () => {
    try {
      const res = await sendTestSavingNotification({
        userName: user?.name,
        activeGoalsCount: activeGoals,
      });

      if (res.success) {
        Alert.alert(
          'Tes Notifikasi Dijadwalkan',
          'Notifikasi pengingat akan muncul di HP Anda dalam 3 detik.'
        );
      } else if (res.reason === 'web') {
        Alert.alert(
          'Hanya di Perangkat Mobile',
          'Tes notifikasi lokal hanya tersedia saat dijalankan di HP Android/iOS.'
        );
      } else {
        Alert.alert(
          'Izin Notifikasi Ditolak',
          'Aktifkan izin notifikasi untuk Kumpulke di Pengaturan HP Anda terlebih dahulu.'
        );
      }
    } catch (err: any) {
      Alert.alert('Gagal', err?.message || 'Gagal mengirim tes notifikasi.');
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.pageTitle}>Profil & Pengaturan</Text>

        {/* User Card Utama */}
        <View style={[styles.userCard, shadows.card]}>
          <View style={styles.avatarBig}>
            <Text style={styles.avatarBigText}>
              {(user?.name || 'U').charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.userName}>{user?.name || 'Pengguna'}</Text>
          <Text style={styles.userEmail}>{user?.email || '-'}</Text>
          {user?.phoneNumber ? (
            <Text style={styles.userPhone}>{user.phoneNumber}</Text>
          ) : null}

          <TouchableOpacity
            testID="btn-edit-profile"
            style={styles.editProfileBtn}
            onPress={handleOpenEdit}
            activeOpacity={0.8}
          >
            <Edit3 size={14} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={styles.editProfileText}>Edit Informasi Profil</Text>
          </TouchableOpacity>
        </View>

        {/* Portofolio Finansial Ringkas */}
        <View style={[styles.statsCard, shadows.card]}>
          <Text style={styles.sectionHeaderTitle}>Ringkasan Tabungan Impian</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Target size={22} color={colors.primary} />
              <Text style={styles.statNumber}>{activeGoals}</Text>
              <Text style={styles.statDesc}>Target Berjalan</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statBox}>
              <CheckCircle2 size={22} color={colors.primary} />
              <Text style={styles.statNumber}>{completedGoals}</Text>
              <Text style={styles.statDesc}>Target Selesai</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statBox}>
              <Wallet size={22} color="#0284C7" />
              <Text style={styles.statNumber}>
                {hideBalance ? '••••••' : formatRupiah(totalSaved).replace('Rp ', '')}
              </Text>
              <Text style={styles.statDesc}>Dana Terkumpul</Text>
            </View>
          </View>
        </View>

        {/* Lencana Pencapaian (Milestone Badges) */}
        <View style={[styles.badgesCard, shadows.card]}>
          <View style={styles.badgesCardHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Award size={20} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={styles.sectionHeaderTitle}>Lencana Prestasi Finansial</Text>
            </View>
          </View>

          <View style={styles.badgesGrid}>
            {/* Badge 1 */}
            <View
              style={[
                styles.badgeItem,
                hasFirstGoal ? styles.badgeUnlocked : styles.badgeLocked,
              ]}
            >
              <View
                style={[
                  styles.badgeIconCircle,
                  hasFirstGoal ? styles.badgeIconUnlocked : styles.badgeIconLocked,
                ]}
              >
                <Target size={20} color={hasFirstGoal ? '#FFFFFF' : '#94A3B8'} />
              </View>
              <Text style={styles.badgeName}>Langkah Pertama</Text>
              <Text style={styles.badgeStatusText}>
                {hasFirstGoal ? 'Terbuka 🎯' : 'Terkunci 🔒'}
              </Text>
              <Text style={styles.badgeDesc}>Buat target tabungan pertama</Text>
            </View>

            {/* Badge 2 */}
            <View
              style={[
                styles.badgeItem,
                hasCompletedGoal ? styles.badgeUnlocked : styles.badgeLocked,
              ]}
            >
              <View
                style={[
                  styles.badgeIconCircle,
                  hasCompletedGoal ? styles.badgeIconUnlocked : styles.badgeIconLocked,
                ]}
              >
                <Award size={20} color={hasCompletedGoal ? '#FFFFFF' : '#94A3B8'} />
              </View>
              <Text style={styles.badgeName}>Mimpi Terwujud</Text>
              <Text style={styles.badgeStatusText}>
                {hasCompletedGoal ? 'Terbuka 🏆' : 'Terkunci 🔒'}
              </Text>
              <Text style={styles.badgeDesc}>Selesaikan minimal 1 target</Text>
            </View>

            {/* Badge 3 */}
            <View
              style={[
                styles.badgeItem,
                hasEmergencyFund ? styles.badgeUnlocked : styles.badgeLocked,
              ]}
            >
              <View
                style={[
                  styles.badgeIconCircle,
                  hasEmergencyFund ? styles.badgeIconUnlocked : styles.badgeIconLocked,
                ]}
              >
                <Shield size={20} color={hasEmergencyFund ? '#FFFFFF' : '#94A3B8'} />
              </View>
              <Text style={styles.badgeName}>Pondasi Kuat</Text>
              <Text style={styles.badgeStatusText}>
                {hasEmergencyFund ? 'Terbuka 🛡️' : 'Terkunci 🔒'}
              </Text>
              <Text style={styles.badgeDesc}>Target Dana Darurat siap</Text>
            </View>

            {/* Badge 4 */}
            <View
              style={[
                styles.badgeItem,
                hasSubstantialSavings ? styles.badgeUnlocked : styles.badgeLocked,
              ]}
            >
              <View
                style={[
                  styles.badgeIconCircle,
                  hasSubstantialSavings ? styles.badgeIconUnlocked : styles.badgeIconLocked,
                ]}
              >
                <Sparkles size={20} color={hasSubstantialSavings ? '#FFFFFF' : '#94A3B8'} />
              </View>
              <Text style={styles.badgeName}>Klub Jutawan</Text>
              <Text style={styles.badgeStatusText}>
                {hasSubstantialSavings ? 'Terbuka ✨' : 'Terkunci 🔒'}
              </Text>
              <Text style={styles.badgeDesc}>Terkumpul ≥ Rp 1 Juta</Text>
            </View>
          </View>
        </View>

        {/* Preferensi & Tampilan */}
        <View style={[styles.settingsCard, shadows.card]}>
          <Text style={styles.sectionHeaderTitle}>Preferensi Aplikasi</Text>

          {/* Toggle Mode Gelap */}
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              {darkMode ? (
                <Moon size={18} color={colors.primary} style={{ marginRight: 12 }} />
              ) : (
                <Sun size={18} color={colors.primary} style={{ marginRight: 12 }} />
              )}
              <View>
                <Text style={styles.settingLabel}>Mode Gelap (Dark Mode)</Text>
                <Text style={styles.settingSub}>Tampilan gelap yang nyaman di mata</Text>
              </View>
            </View>
            <Switch
              testID="switch-dark-mode"
              value={darkMode}
              onValueChange={setDarkMode}
              trackColor={{ false: colors.cardBorder, true: colors.primaryTint }}
              thumbColor={darkMode ? colors.primary : '#FFFFFF'}
            />
          </View>

          <View style={styles.settingDivider} />

          {/* Toggle Sembunyikan Nominal Saldo */}
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              {hideBalance ? (
                <EyeOff size={18} color={colors.primary} style={{ marginRight: 12 }} />
              ) : (
                <Eye size={18} color={colors.primary} style={{ marginRight: 12 }} />
              )}
              <View>
                <Text style={styles.settingLabel}>Sembunyikan Saldo Tabungan</Text>
                <Text style={styles.settingSub}>Samarkan nominal uang untuk privasi</Text>
              </View>
            </View>
            <Switch
              testID="switch-hide-balance"
              value={hideBalance}
              onValueChange={setHideBalance}
              trackColor={{ false: colors.cardBorder, true: colors.primaryTint }}
              thumbColor={hideBalance ? colors.primary : '#FFFFFF'}
            />
          </View>

          <View style={styles.settingDivider} />

          {/* Toggle Notifikasi Pengingat */}
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Bell size={18} color={colors.primary} style={{ marginRight: 12 }} />
              <View>
                <Text style={styles.settingLabel}>Pengingat Menabung Rutin</Text>
                <Text style={styles.settingSub}>
                  {reminderEnabled
                    ? `Aktif setiap hari pukul ${formatReminderTime(reminderHour, reminderMinute)}`
                    : 'Notifikasi HP terjadwal setiap hari'}
                </Text>
              </View>
            </View>
            <Switch
              testID="switch-reminder"
              value={reminderEnabled}
              onValueChange={handleToggleReminder}
              disabled={isScheduling}
              trackColor={{ false: colors.cardBorder, true: colors.primaryTint }}
              thumbColor={reminderEnabled ? colors.primary : '#FFFFFF'}
            />
          </View>

          {reminderEnabled && (
            <View style={styles.reminderPanel}>
              <View style={styles.reminderScheduleRow}>
                <View style={styles.reminderScheduleLeft}>
                  <Clock size={16} color={colors.primaryDark} style={{ marginRight: 8 }} />
                  <View>
                    <Text style={styles.reminderScheduleLabel}>Jam Pengingat Harian</Text>
                    <Text style={styles.reminderScheduleTime}>
                      {formatReminderTime(reminderHour, reminderMinute)}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  testID="btn-change-reminder-time"
                  style={styles.changeTimeBtn}
                  onPress={handleOpenTimePicker}
                  activeOpacity={0.8}
                >
                  <Text style={styles.changeTimeBtnText}>Ubah Jam</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.reminderActionsRow}>
                <TouchableOpacity
                  testID="btn-test-notification"
                  style={styles.testNotifBtn}
                  onPress={handleTestNotification}
                  activeOpacity={0.8}
                >
                  <BellRing size={14} color={colors.primaryDark} style={{ marginRight: 6 }} />
                  <Text style={styles.testNotifText}>Tes Notifikasi</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.waReminderSmallBtn}
                  onPress={() => {
                    const activeList = goals.filter((g) => g.status === 'active');
                    const msg = buildReminderMessage(user?.name, activeList);
                    openWhatsAppMessage(msg, user?.phoneNumber);
                  }}
                  activeOpacity={0.8}
                >
                  <MessageCircle size={14} color={colors.primaryDark} style={{ marginRight: 6 }} />
                  <Text style={styles.waReminderText}>
                    {normalizeIndonesianPhone(user?.phoneNumber) ? 'Kirim WA' : 'Share WA'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Keamanan & Pusat Bantuan */}
        <View style={[styles.settingsCard, shadows.card]}>
          <Text style={styles.sectionHeaderTitle}>Bantuan & Keamanan</Text>

          <TouchableOpacity
            testID="btn-open-faq"
            style={styles.menuRow}
            onPress={() => setShowFaqModal(true)}
            activeOpacity={0.7}
          >
            <View style={styles.settingLeft}>
              <HelpCircle size={18} color={colors.primary} style={{ marginRight: 12 }} />
              <View>
                <Text style={styles.settingLabel}>Pusat Bantuan & FAQ</Text>
                <Text style={styles.settingSub}>Pertanyaan umum seputar fitur Kumpulke</Text>
              </View>
            </View>
            <Text style={styles.menuArrow}>›</Text>
          </TouchableOpacity>

          <View style={styles.settingDivider} />

          <View style={styles.menuRow}>
            <View style={styles.settingLeft}>
              <Lock size={18} color={colors.primary} style={{ marginRight: 12 }} />
              <View>
                <Text style={styles.settingLabel}>Keamanan Data Terenkripsi</Text>
                <Text style={styles.settingSub}>Supabase RLS & Cloud Storage Singapore</Text>
              </View>
            </View>
          </View>

          <View style={styles.settingDivider} />

          <View style={styles.menuRow}>
            <View style={styles.settingLeft}>
              <Info size={18} color={colors.textSecondary} style={{ marginRight: 12 }} />
              <View>
                <Text style={styles.settingLabel}>Versi Aplikasi</Text>
                <Text style={styles.settingSub}>Kumpulke v1.0.0 (Production Build)</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Tombol Logout */}
        <TouchableOpacity
          testID="btn-logout"
          style={styles.logoutBtn}
          onPress={() => setShowLogoutModal(true)}
          activeOpacity={0.8}
        >
          <LogOut size={18} color={colors.danger} style={{ marginRight: 8 }} />
          <Text style={styles.logoutText}>Keluar dari Akun</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal Edit Profil */}
      <Modal visible={showEditModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior="padding" style={styles.modalOverlay}>
          <View style={styles.editModalBox}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Edit Informasi Profil</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Nama Lengkap</Text>
            <TextInput
              testID="input-edit-name"
              style={styles.textInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Masukkan nama lengkap"
              placeholderTextColor={colors.textMuted}
            />

            <Text style={styles.inputLabel}>Nomor WhatsApp / HP</Text>
            <TextInput
              testID="input-edit-phone"
              style={styles.textInput}
              value={editPhone}
              onChangeText={setEditPhone}
              placeholder="Contoh: 081234567890"
              keyboardType="phone-pad"
              placeholderTextColor={colors.textMuted}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowEditModal(false)}
                disabled={isUpdating}
              >
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="btn-save-profile"
                style={styles.modalSaveBtn}
                onPress={handleSaveProfile}
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSaveText}>Simpan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal FAQ / Bantuan */}
      <Modal visible={showFaqModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.faqModalBox}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <HelpCircle size={20} color={colors.primary} style={{ marginRight: 8 }} />
                <Text style={styles.modalTitle}>Pusat Bantuan Kumpulke</Text>
              </View>
              <TouchableOpacity onPress={() => setShowFaqModal(false)}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 340 }}>
              <View style={styles.faqItem}>
                <Text style={styles.faqQ}>1. Apa itu Kumpulke?</Text>
                <Text style={styles.faqA}>
                  Kumpulke adalah aplikasi pencatat dan pelacak target tabungan impian Anda, membantu Anda disiplin menyisihkan dana hingga target tercapai.
                </Text>
              </View>

              <View style={styles.faqItem}>
                <Text style={styles.faqQ}>2. Bagaimana cara mencatat setor/tarik?</Text>
                <Text style={styles.faqA}>
                  Buka salah satu target impian Anda di beranda, lalu tekan tombol "+ Catat Tabungan" untuk setor atau "- Tarik Dana" jika ada kebutuhan mendesak.
                </Text>
              </View>

              <View style={styles.faqItem}>
                <Text style={styles.faqQ}>3. Apakah data saya aman?</Text>
                <Text style={styles.faqA}>
                  Sangat aman. Setiap data target, foto, dan mutasi terenkripsi dan terisolasi per akun pengguna melalui Supabase Row Level Security (RLS).
                </Text>
              </View>
            </ScrollView>

            <TouchableOpacity
              testID="btn-close-faq"
              style={styles.faqCloseBtn}
              onPress={() => setShowFaqModal(false)}
            >
              <Text style={styles.faqCloseText}>Mengerti</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Atur Jam Pengingat */}
      <Modal
        visible={showTimeModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTimeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.editModalBox}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Clock size={18} color={colors.primary} style={{ marginRight: 8 }} />
                <Text style={styles.modalTitle}>Atur Jam Pengingat</Text>
              </View>
              <TouchableOpacity onPress={() => setShowTimeModal(false)}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.timeModalSub}>
              Notifikasi akan muncul otomatis setiap hari pada jam yang Anda pilih.
            </Text>

            {/* Quick Presets */}
            <View style={styles.timePresetsRow}>
              {REMINDER_PRESETS.map((preset) => {
                const isSelected = draftHour === preset.hour && draftMinute === preset.minute;
                return (
                  <TouchableOpacity
                    key={preset.label}
                    style={[styles.timePresetChip, isSelected && styles.timePresetChipActive]}
                    onPress={() => {
                      setDraftHour(preset.hour);
                      setDraftMinute(preset.minute);
                    }}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.timePresetChipText,
                        isSelected && styles.timePresetChipTextActive,
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Stepper Jam & Menit */}
            <View style={styles.stepperContainer}>
              <View style={styles.stepperCol}>
                <Text style={styles.stepperLabel}>JAM</Text>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => setDraftHour((h) => (h + 1) % 24)}
                >
                  <ChevronUp size={22} color={colors.primary} />
                </TouchableOpacity>
                <Text style={styles.stepperValue}>{String(draftHour).padStart(2, '0')}</Text>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => setDraftHour((h) => (h + 23) % 24)}
                >
                  <ChevronDown size={22} color={colors.primary} />
                </TouchableOpacity>
              </View>

              <Text style={styles.stepperColon}>:</Text>

              <View style={styles.stepperCol}>
                <Text style={styles.stepperLabel}>MENIT</Text>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => setDraftMinute((m) => (m + 5) % 60)}
                >
                  <ChevronUp size={22} color={colors.primary} />
                </TouchableOpacity>
                <Text style={styles.stepperValue}>{String(draftMinute).padStart(2, '0')}</Text>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => setDraftMinute((m) => (m + 55) % 60)}
                >
                  <ChevronDown size={22} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowTimeModal(false)}
                disabled={isScheduling}
              >
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="btn-save-reminder-time"
                style={styles.modalSaveBtn}
                onPress={handleSaveReminderTime}
                disabled={isScheduling}
              >
                {isScheduling ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSaveText}>Simpan Jadwal</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Konfirmasi Logout */}
      <Modal visible={showLogoutModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.logoutIconCircle}>
              <LogOut size={24} color={colors.danger} />
            </View>
            <Text style={styles.modalTitle}>Keluar dari Akun?</Text>
            <Text style={styles.modalDesc}>
              Apakah Anda yakin ingin keluar? Sesi akun Anda akan diakhiri di perangkat ini.
            </Text>
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowLogoutModal(false)}
              >
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="btn-logout-confirm"
                style={styles.modalConfirmBtn}
                onPress={handleConfirmLogout}
              >
                <Text style={styles.modalConfirmText}>Ya, Keluar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: COLORS.background,
    },
    scrollContent: {
      padding: 20,
      paddingTop: 54,
      paddingBottom: 115,
    },
    pageTitle: {
      fontSize: 22,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginBottom: 16,
    },
    userCard: {
      backgroundColor: COLORS.card,
      borderRadius: 20,
      padding: 24,
      alignItems: 'center',
      marginBottom: 16,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    avatarBig: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: COLORS.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    avatarBigText: {
      fontSize: 28,
      fontWeight: '800',
      color: COLORS.primary,
    },
    userName: {
      fontSize: 18,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    userEmail: {
      fontSize: 12,
      color: COLORS.textSecondary,
      marginTop: 2,
    },
    userPhone: {
      fontSize: 12,
      color: COLORS.textSecondary,
      marginTop: 2,
    },
    verifiedBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      marginTop: 8,
      borderWidth: 1,
      borderColor: COLORS.primaryTint,
    },
    verifiedText: {
      fontSize: 11,
      fontWeight: '700',
      color: COLORS.primaryDark,
    },
    editProfileBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 14,
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 10,
      backgroundColor: COLORS.chipBg,
    },
    editProfileText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.primary,
    },
    sectionHeaderTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginBottom: 12,
    },
    statsCard: {
      backgroundColor: COLORS.card,
      borderRadius: 18,
      padding: 18,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    statsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    statBox: {
      flex: 1,
      alignItems: 'center',
    },
    divider: {
      width: 1,
      height: 40,
      backgroundColor: COLORS.cardBorder,
    },
    statNumber: {
      fontSize: 16,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginTop: 6,
    },
    statDesc: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 2,
      textAlign: 'center',
    },
    badgesCard: {
      backgroundColor: COLORS.card,
      borderRadius: 18,
      padding: 18,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    badgesCardHeader: {
      marginBottom: 6,
    },
    badgesGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    badgeItem: {
      width: '48%',
      borderRadius: 14,
      padding: 12,
      alignItems: 'center',
      borderWidth: 1,
    },
    badgeUnlocked: {
      backgroundColor: COLORS.primarySoft,
      borderColor: COLORS.primaryTint,
    },
    badgeLocked: {
      backgroundColor: COLORS.cardSecondary,
      borderColor: COLORS.cardBorder,
      opacity: 0.75,
    },
    badgeIconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 6,
    },
    badgeIconUnlocked: {
      backgroundColor: COLORS.primaryBtn,
    },
    badgeIconLocked: {
      backgroundColor: COLORS.progressTrack,
    },
    badgeName: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.textPrimary,
      textAlign: 'center',
    },
    badgeStatusText: {
      fontSize: 10,
      fontWeight: '700',
      marginTop: 2,
      color: COLORS.primary,
    },
    badgeDesc: {
      fontSize: 10,
      color: COLORS.textSecondary,
      textAlign: 'center',
      marginTop: 2,
    },
    settingsCard: {
      backgroundColor: COLORS.card,
      borderRadius: 18,
      padding: 18,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    settingRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 4,
    },
    settingLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      marginRight: 10,
    },
    settingLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    settingSub: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 2,
    },
    settingDivider: {
      height: 1,
      backgroundColor: COLORS.divider,
      marginVertical: 12,
    },
    waReminderBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.primarySoft,
      borderWidth: 1,
      borderColor: COLORS.primaryTint,
      borderRadius: 12,
      paddingVertical: 10,
      marginTop: 12,
    },
    waReminderText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.primaryDark,
    },
    reminderPanel: {
      marginTop: 12,
      backgroundColor: COLORS.cardSecondary,
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    reminderScheduleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    reminderScheduleLeft: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    reminderScheduleLabel: {
      fontSize: 11,
      color: COLORS.textSecondary,
      fontWeight: '600',
    },
    reminderScheduleTime: {
      fontSize: 16,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginTop: 1,
    },
    changeTimeBtn: {
      backgroundColor: COLORS.primaryBtn,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
    },
    changeTimeBtnText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },
    reminderActionsRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 10,
    },
    testNotifBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.primarySoft,
      borderWidth: 1,
      borderColor: COLORS.primaryTint,
      borderRadius: 10,
      paddingVertical: 9,
    },
    testNotifText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.primaryDark,
    },
    waReminderSmallBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.primarySoft,
      borderWidth: 1,
      borderColor: COLORS.primaryTint,
      borderRadius: 10,
      paddingVertical: 9,
    },
    timeModalSub: {
      fontSize: 12,
      color: COLORS.textSecondary,
      lineHeight: 18,
      marginBottom: 14,
    },
    timePresetsRow: {
      flexDirection: 'row',
      gap: 6,
      marginBottom: 16,
    },
    timePresetChip: {
      flex: 1,
      paddingVertical: 7,
      borderRadius: 10,
      backgroundColor: COLORS.chipBg,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    timePresetChipActive: {
      backgroundColor: COLORS.primarySoft,
      borderColor: COLORS.primary,
    },
    timePresetChipText: {
      fontSize: 11,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    timePresetChipTextActive: {
      color: COLORS.primaryDark,
    },
    stepperContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.cardSecondary,
      borderRadius: 16,
      paddingVertical: 14,
      paddingHorizontal: 20,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginBottom: 16,
    },
    stepperCol: {
      alignItems: 'center',
      width: 84,
    },
    stepperLabel: {
      fontSize: 10,
      fontWeight: '800',
      color: COLORS.textSecondary,
      letterSpacing: 0.6,
      marginBottom: 6,
    },
    stepperBtn: {
      width: 44,
      height: 36,
      borderRadius: 10,
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepperValue: {
      fontSize: 32,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginVertical: 8,
    },
    stepperColon: {
      fontSize: 28,
      fontWeight: '800',
      color: COLORS.textSecondary,
      marginHorizontal: 12,
      marginTop: 18,
    },
    menuRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 4,
    },
    menuArrow: {
      fontSize: 20,
      color: COLORS.textMuted,
      fontWeight: '600',
    },
    logoutBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.dangerBg,
      paddingVertical: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: COLORS.dangerBorder,
      marginTop: 4,
    },
    logoutText: {
      color: COLORS.danger,
      fontSize: 14,
      fontWeight: '700',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: COLORS.overlayBg,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    modalBox: {
      width: '100%',
      backgroundColor: COLORS.card,
      borderRadius: 20,
      padding: 22,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    logoutIconCircle: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: COLORS.dangerBg,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    modalTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    modalDesc: {
      fontSize: 13,
      color: COLORS.textSecondary,
      textAlign: 'center',
      marginTop: 8,
      marginBottom: 18,
      lineHeight: 18,
    },
    modalBtnRow: {
      flexDirection: 'row',
      width: '100%',
      gap: 10,
      marginTop: 8,
    },
    modalCancelBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 12,
      backgroundColor: COLORS.chipBg,
      alignItems: 'center',
    },
    modalCancelText: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    modalConfirmBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 12,
      backgroundColor: COLORS.dangerBtn,
      alignItems: 'center',
    },
    modalConfirmText: {
      fontSize: 13,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    editModalBox: {
      width: '100%',
      backgroundColor: COLORS.card,
      borderRadius: 20,
      padding: 22,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    modalHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
    },
    inputLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginBottom: 6,
    },
    textInput: {
      borderWidth: 1,
      borderColor: COLORS.inputBorder,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 13,
      backgroundColor: COLORS.inputBg,
      marginBottom: 14,
      color: COLORS.textPrimary,
    },
    modalSaveBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 12,
      backgroundColor: COLORS.primaryBtn,
      alignItems: 'center',
    },
    modalSaveText: {
      fontSize: 13,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    faqModalBox: {
      width: '100%',
      backgroundColor: COLORS.card,
      borderRadius: 20,
      padding: 22,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    faqItem: {
      marginBottom: 14,
    },
    faqQ: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginBottom: 4,
    },
    faqA: {
      fontSize: 12,
      color: COLORS.textSecondary,
      lineHeight: 18,
    },
    faqCloseBtn: {
      backgroundColor: COLORS.primaryBtn,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: 'center',
      marginTop: 14,
    },
    faqCloseText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
  });
