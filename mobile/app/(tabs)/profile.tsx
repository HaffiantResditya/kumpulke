import React, { useState } from 'react';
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
} from 'lucide-react-native';
import { COLORS, SHADOWS } from '../../src/constants/theme';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useGoalStore } from '../../src/store/useGoalStore';
import { usePreferenceStore } from '../../src/store/usePreferenceStore';
import { formatRupiah } from '../../src/utils/formatRupiah';
import { buildReminderMessage, normalizeIndonesianPhone, openWhatsAppMessage } from '../../src/utils/whatsappHelper';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, updateProfile, logout } = useAuthStore();
  const { goals } = useGoalStore();
  const {
    hideBalance,
    setHideBalance,
    reminderEnabled,
    setReminderEnabled,
  } = usePreferenceStore();

  // Modal States
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showFaqModal, setShowFaqModal] = useState(false);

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

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.pageTitle}>Profil & Pengaturan</Text>

        {/* User Card Utama */}
        <View style={[styles.userCard, SHADOWS.card]}>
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
            style={styles.editProfileBtn}
            onPress={handleOpenEdit}
            activeOpacity={0.8}
          >
            <Edit3 size={14} color={COLORS.primary} style={{ marginRight: 6 }} />
            <Text style={styles.editProfileText}>Edit Informasi Profil</Text>
          </TouchableOpacity>
        </View>

        {/* Portofolio Finansial Ringkas */}
        <View style={[styles.statsCard, SHADOWS.card]}>
          <Text style={styles.sectionHeaderTitle}>Ringkasan Tabungan Impian</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Target size={22} color={COLORS.primary} />
              <Text style={styles.statNumber}>{activeGoals}</Text>
              <Text style={styles.statDesc}>Target Berjalan</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statBox}>
              <CheckCircle2 size={22} color="#059669" />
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
        <View style={[styles.badgesCard, SHADOWS.card]}>
          <View style={styles.badgesCardHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Award size={20} color={COLORS.primary} style={{ marginRight: 8 }} />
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
        <View style={[styles.settingsCard, SHADOWS.card]}>
          <Text style={styles.sectionHeaderTitle}>Preferensi Aplikasi</Text>

          {/* Toggle Sembunyikan Nominal Saldo */}
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              {hideBalance ? (
                <EyeOff size={18} color={COLORS.primary} style={{ marginRight: 12 }} />
              ) : (
                <Eye size={18} color={COLORS.primary} style={{ marginRight: 12 }} />
              )}
              <View>
                <Text style={styles.settingLabel}>Sembunyikan Saldo Tabungan</Text>
                <Text style={styles.settingSub}>Samarkan nominal uang untuk privasi</Text>
              </View>
            </View>
            <Switch
              value={hideBalance}
              onValueChange={setHideBalance}
              trackColor={{ false: '#E2E8F0', true: COLORS.primarySoft }}
              thumbColor={hideBalance ? COLORS.primary : '#FFFFFF'}
            />
          </View>

          <View style={styles.settingDivider} />

          {/* Toggle Notifikasi Pengingat */}
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Bell size={18} color={COLORS.primary} style={{ marginRight: 12 }} />
              <View>
                <Text style={styles.settingLabel}>Pengingat Menabung Rutin</Text>
                <Text style={styles.settingSub}>Notifikasi pengingat untuk target aktif</Text>
              </View>
            </View>
            <Switch
              value={reminderEnabled}
              onValueChange={setReminderEnabled}
              trackColor={{ false: '#E2E8F0', true: COLORS.primarySoft }}
              thumbColor={reminderEnabled ? COLORS.primary : '#FFFFFF'}
            />
          </View>

          {reminderEnabled && (
            <TouchableOpacity
              style={styles.waReminderBtn}
              onPress={() => {
                const activeList = goals.filter((g) => g.status === 'active');
                const msg = buildReminderMessage(user?.name, activeList);
                openWhatsAppMessage(msg, user?.phoneNumber);
              }}
              activeOpacity={0.8}
            >
              <MessageCircle size={15} color="#15803D" style={{ marginRight: 8 }} />
              <Text style={styles.waReminderText}>
                {normalizeIndonesianPhone(user?.phoneNumber)
                  ? 'Kirim Pengingat ke WhatsApp Saya'
                  : 'Kirim Pengingat via WhatsApp'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Keamanan & Pusat Bantuan */}
        <View style={[styles.settingsCard, SHADOWS.card]}>
          <Text style={styles.sectionHeaderTitle}>Bantuan & Keamanan</Text>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => setShowFaqModal(true)}
            activeOpacity={0.7}
          >
            <View style={styles.settingLeft}>
              <HelpCircle size={18} color={COLORS.primary} style={{ marginRight: 12 }} />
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
              <Lock size={18} color="#059669" style={{ marginRight: 12 }} />
              <View>
                <Text style={styles.settingLabel}>Keamanan Data Terenkripsi</Text>
                <Text style={styles.settingSub}>Supabase RLS & Cloud Storage Singapore</Text>
              </View>
            </View>
          </View>

          <View style={styles.settingDivider} />

          <View style={styles.menuRow}>
            <View style={styles.settingLeft}>
              <Info size={18} color={COLORS.textSecondary} style={{ marginRight: 12 }} />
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
          <LogOut size={18} color={COLORS.danger} style={{ marginRight: 8 }} />
          <Text style={styles.logoutText}>Keluar dari Akun</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal Edit Profil */}
      <Modal visible={showEditModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.editModalBox}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Edit Informasi Profil</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Nama Lengkap</Text>
            <TextInput
              style={styles.textInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Masukkan nama lengkap"
              placeholderTextColor="#94A3B8"
            />

            <Text style={styles.inputLabel}>Nomor WhatsApp / HP</Text>
            <TextInput
              style={styles.textInput}
              value={editPhone}
              onChangeText={setEditPhone}
              placeholder="Contoh: 081234567890"
              keyboardType="phone-pad"
              placeholderTextColor="#94A3B8"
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
        </View>
      </Modal>

      {/* Modal FAQ / Bantuan */}
      <Modal visible={showFaqModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.faqModalBox}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <HelpCircle size={20} color={COLORS.primary} style={{ marginRight: 8 }} />
                <Text style={styles.modalTitle}>Pusat Bantuan Kumpulke</Text>
              </View>
              <TouchableOpacity onPress={() => setShowFaqModal(false)}>
                <X size={20} color="#64748B" />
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
              style={styles.faqCloseBtn}
              onPress={() => setShowFaqModal(false)}
            >
              <Text style={styles.faqCloseText}>Mengerti</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Konfirmasi Logout */}
      <Modal visible={showLogoutModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.logoutIconCircle}>
              <LogOut size={24} color={COLORS.danger} />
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

const styles = StyleSheet.create({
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
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    backgroundColor: '#E2E8F0',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  badgeLocked: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    opacity: 0.7,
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
    backgroundColor: COLORS.primary,
  },
  badgeIconLocked: {
    backgroundColor: '#E2E8F0',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  waReminderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  waReminderText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
  },
  menuRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  menuArrow: {
    fontSize: 20,
    color: '#94A3B8',
    fontWeight: '600',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    marginTop: 4,
  },
  logoutText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
  },
  logoutIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FEE2E2',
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
    backgroundColor: '#F1F5F9',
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
    backgroundColor: COLORS.danger,
    alignItems: 'center',
  },
  modalConfirmText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  editModalBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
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
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    backgroundColor: '#F8FAFC',
    marginBottom: 14,
    color: COLORS.textPrimary,
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  modalSaveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  faqModalBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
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
    backgroundColor: COLORS.primary,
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
