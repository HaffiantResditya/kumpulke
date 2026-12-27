import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
  Image as RNImage,
  Modal,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Plus, Minus, CheckCircle, Sparkles, AlertTriangle, Edit3, Share2, Trash2, RotateCcw } from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../../src/constants/theme';
import { Goal } from '../../src/types/goal';
import { SavingLog, TransactionType } from '../../src/types/transaction';
import { goalService } from '../../src/services/goalService';
import { storageService } from '../../src/services/storageService';
import { transactionService } from '../../src/services/transactionService';
import { useGoalStore } from '../../src/store/useGoalStore';
import { useAuthStore } from '../../src/store/useAuthStore';
import { formatRupiah } from '../../src/utils/formatRupiah';
import { calculateSavingEstimate } from '../../src/utils/savingEstimator';
import { usePreferenceStore } from '../../src/store/usePreferenceStore';
import { buildGoalRecapMessage, openWhatsAppMessage } from '../../src/utils/whatsappHelper';
import { ProgressBar } from '../../src/components/ProgressBar';
import { SavingModal } from '../../src/components/SavingModal';
import { safeGoBack } from '../../src/utils/navigation';

interface ConfirmActionModalProps {
  visible: boolean;
  icon: React.ReactNode;
  iconBgColor: string;
  title: string;
  description: string;
  errorMessage: string | null;
  confirmLabel: string;
  confirmColor: string;
  confirmTestID: string;
  isLoading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  styles: ReturnType<typeof createStyles>;
}

function ConfirmActionModal({
  visible,
  icon,
  iconBgColor,
  title,
  description,
  errorMessage,
  confirmLabel,
  confirmColor,
  confirmTestID,
  isLoading,
  onCancel,
  onConfirm,
  styles,
}: ConfirmActionModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isLoading) onCancel();
      }}
    >
      <View style={styles.actionModalOverlay}>
        <View style={styles.actionModalBox}>
          <View style={[styles.actionIconCircle, { backgroundColor: iconBgColor }]}>{icon}</View>
          <Text style={styles.actionModalTitle}>{title}</Text>
          <Text style={styles.actionModalDesc}>{description}</Text>
          {errorMessage ? (
            <View style={styles.actionErrorBanner}>
              <Text style={styles.actionErrorText}>{errorMessage}</Text>
            </View>
          ) : null}
          <View style={styles.actionModalBtnRow}>
            <TouchableOpacity
              style={styles.actionModalCancelBtn}
              onPress={onCancel}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <Text style={styles.actionModalCancelText}>Batal</Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID={confirmTestID}
              style={[
                styles.actionModalConfirmBtn,
                { backgroundColor: confirmColor },
                isLoading && { opacity: 0.7 },
              ]}
              onPress={onConfirm}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.actionModalConfirmText}>{confirmLabel}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function GoalDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { updateGoalInState, removeGoalFromState } = useGoalStore();
  const { user } = useAuthStore();
  const { hideBalance } = usePreferenceStore();
  const { colors, shadows } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [goal, setGoal] = useState<Goal | null>(null);
  const [logs, setLogs] = useState<SavingLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<TransactionType>('deposit');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const loadGoalData = async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      const [fetchedGoal, fetchedLogs] = await Promise.all([
        goalService.getGoalById(id),
        transactionService.getGoalTransactions(id),
      ]);
      setGoal(fetchedGoal);
      setLogs(fetchedLogs);
      setImageError(false);
    } catch {
      Alert.alert('Error', 'Gagal memuat detail target tabungan.');
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadGoalData();
    }, [id])
  );

  const handleOpenModal = (type: TransactionType) => {
    setModalType(type);
    setModalVisible(true);
  };

  const handleSaveTransaction = async (amount: number, note?: string) => {
    if (!goal) return;

    const result = await transactionService.recordTransaction({
      goalId: goal.id,
      type: modalType,
      amount,
      note,
    });

    // Update local state
    const updatedGoal: Goal = {
      ...goal,
      currentAmount: result.new_current_amount,
      status: result.status,
      completedAt: result.status === 'completed' ? new Date().toISOString() : null,
    };

    setGoal(updatedGoal);
    updateGoalInState(updatedGoal);

    // Refresh logs
    const refreshedLogs = await transactionService.getGoalTransactions(goal.id);
    setLogs(refreshedLogs);
  };

  const executeCancelGoal = async () => {
    if (!goal) return;
    const cancelled = await goalService.cancelGoal(goal.id);
    updateGoalInState(cancelled);
    safeGoBack(router);
  };

  const handleCancelGoal = () => {
    const confirmMsg =
      'Apakah Anda yakin ingin membatalkan target tabungan ini? Target akan dipindahkan ke arsip batal.';
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(confirmMsg)) {
        executeCancelGoal().catch(() => {});
      }
      return;
    }

    Alert.alert('Batalkan Target', confirmMsg, [
      { text: 'Kembali', style: 'cancel' },
      {
        text: 'Ya, Batalkan',
        style: 'destructive',
        onPress: () => {
          executeCancelGoal().catch(() => {});
        },
      },
    ]);
  };

  const handleConfirmDelete = async () => {
    if (!goal || isDeleting) return;
    try {
      setIsDeleting(true);
      setDeleteError(null);
      await goalService.deleteGoal(goal.id);
      if (goal.imageUrl) {
        await storageService.deleteGoalImageByUrl(goal.imageUrl).catch(() => {});
      }
      removeGoalFromState(goal.id);
      setShowDeleteModal(false);
      safeGoBack(router);
    } catch (err: any) {
      const msg = err?.message || 'Gagal menghapus target tabungan.';
      setDeleteError(msg);
      if (Platform.OS !== 'web') {
        Alert.alert('Gagal Menghapus', msg);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!goal || isRestoring) return;
    try {
      setIsRestoring(true);
      setRestoreError(null);
      const restored = await goalService.restoreGoal(goal);
      setGoal(restored);
      updateGoalInState(restored);
      setShowRestoreModal(false);
    } catch (err: any) {
      const msg = err?.message || 'Gagal mengembalikan target tabungan.';
      setRestoreError(msg);
      if (Platform.OS !== 'web') {
        Alert.alert('Gagal Mengembalikan', msg);
      }
    } finally {
      setIsRestoring(false);
    }
  };

  if (isLoading || !goal) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const estimate = calculateSavingEstimate(
    goal.targetAmount,
    goal.currentAmount,
    goal.targetDate,
    goal.status
  );

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Banner Foto Target Impian / Fallback Header */}
        {goal.imageUrl && !imageError ? (
          <View style={styles.imageHeroWrapper}>
            {Platform.OS === 'web' ? (
              <RNImage
                source={{ uri: goal.imageUrl }}
                style={styles.heroImage}
                resizeMode="cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <ExpoImage
                source={{ uri: goal.imageUrl }}
                style={styles.heroImage}
                contentFit="cover"
                transition={200}
                onError={() => setImageError(true)}
              />
            )}
            <View style={styles.heroOverlay}>
              <Text style={styles.heroCategory}>{goal.category}</Text>
              <Text style={styles.heroTitle}>{goal.title}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.textHeroWrapper}>
            <Text style={styles.textHeroCategory}>{goal.category}</Text>
            <Text style={styles.textHeroTitle}>{goal.title}</Text>
          </View>
        )}

        {/* Banner Status Selesai (Completed) */}
        {goal.status === 'completed' && (
          <View testID="badge-completed" style={styles.completedBanner}>
            <CheckCircle size={22} color="#FFFFFF" style={{ marginRight: 8 }} />
            <View>
              <Text style={styles.completedTitle}>🎉 SELAMAT! TARGET TERCAPAI</Text>
              <Text style={styles.completedSub}>Impian ini telah berhasil Anda wujudkan!</Text>
            </View>
          </View>
        )}

        {/* Banner Status Dibatalkan */}
        {goal.status === 'cancelled' && (
          <View testID="badge-cancelled" style={styles.cancelledBanner}>
            <AlertTriangle size={20} color={colors.danger} style={{ marginRight: 8 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cancelledTitle}>Target Ini Dibatalkan</Text>
              <Text style={styles.cancelledSub}>
                Kembalikan target jika Anda ingin melanjutkan menabung lagi.
              </Text>
            </View>
          </View>
        )}

        {/* Banner Overdue */}
        {estimate.isOverdue && goal.status === 'active' && (
          <View style={styles.overdueBanner}>
            <AlertTriangle size={20} color={colors.warningText} style={{ marginRight: 8 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.overdueTitle}>Target Melewati Tenggat Waktu</Text>
              <Text style={styles.overdueSub}>
                Tetap lanjutkan menabung atau ubah tenggat waktu target Anda.
              </Text>
            </View>
          </View>
        )}

        {/* Kartu Progres Utama */}
        <View style={[styles.progressCard, shadows.card]}>
          <View style={styles.amountRow}>
            <Text style={styles.currentAmount}>
              {hideBalance ? 'Rp ••••••' : formatRupiah(goal.currentAmount)}
            </Text>
            <Text style={styles.targetAmount}> / {formatRupiah(goal.targetAmount)}</Text>
          </View>

          <ProgressBar percentage={estimate.percentage} height={10} showLabel />

          <View style={styles.progressStatsRow}>
            <Text style={styles.statLabel}>Sisa Kekurangan:</Text>
            <Text style={styles.statVal}>
              {hideBalance ? 'Rp ••••••' : formatRupiah(estimate.remainingAmount)}
            </Text>
          </View>

          {estimate.dailyRecommendation && (
            <View style={styles.recBox}>
              <Sparkles size={16} color={colors.primary} style={{ marginRight: 6 }} />
              <Text style={styles.recText}>
                Saran Nabung: Sisihkan sekitar {formatRupiah(estimate.dailyRecommendation)}/hari agar tercapai tepat waktu.
              </Text>
            </View>
          )}
        </View>

        {/* 2 Tombol Aksi Sejajar: Setor & Tarik */}
        {goal.status !== 'cancelled' && (
          <View style={styles.actionBtnRow}>
            <TouchableOpacity
              testID="btn-open-deposit"
              style={[styles.depositBtn, shadows.card]}
              onPress={() => handleOpenModal('deposit')}
              activeOpacity={0.8}
            >
              <Plus size={22} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.depositBtnText}>Catat Tabungan</Text>
            </TouchableOpacity>

            <TouchableOpacity
              testID="btn-open-withdraw"
              style={[styles.withdrawBtn, shadows.card]}
              onPress={() => handleOpenModal('withdraw')}
              activeOpacity={0.8}
            >
              <Minus size={22} color={colors.danger} style={{ marginRight: 8 }} />
              <Text style={styles.withdrawBtnText}>Tarik</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Riwayat Mutasi Target */}
        <View style={styles.historySection}>
          <Text style={styles.historyTitle}>Riwayat Tabungan</Text>
          {logs.length === 0 ? (
            <Text style={styles.emptyLogsText}>Belum ada riwayat transaksi pada target ini.</Text>
          ) : (
            logs.map((log) => {
              const isDeposit = log.type === 'deposit';
              return (
                <View key={log.id} style={styles.logCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.logNote}>{log.note || (isDeposit ? 'Setoran Dana' : 'Penarikan Dana')}</Text>
                    <Text style={styles.logDate}>
                      {new Date(log.createdAt).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                  <Text style={[styles.logAmount, isDeposit ? styles.depositColor : styles.withdrawColor]}>
                    {isDeposit ? '+' : '-'} {hideBalance ? 'Rp ••••••' : formatRupiah(log.amount)}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        {/* Opsi Kirim ke WhatsApp, Edit & Batalkan Target */}
        {goal.status !== 'cancelled' && (
          <>
            <TouchableOpacity
              style={styles.waBtn}
              onPress={() => {
                const msg = buildGoalRecapMessage(goal, estimate, user?.name);
                // Jika tercapai 100%, buka pemilih kontak WA untuk dibagikan; jika berjalan, kirim ke WA sendiri
                const targetPhone = goal.status === 'completed' ? null : user?.phoneNumber;
                openWhatsAppMessage(msg, targetPhone);
              }}
              activeOpacity={0.8}
            >
              <Share2 size={16} color={colors.primaryDark} style={{ marginRight: 8 }} />
              <Text style={styles.waBtnText}>
                {goal.status === 'completed'
                  ? 'Bagikan Pencapaian ke WhatsApp'
                  : 'Kirim Rekap Progres ke WhatsApp'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.editGoalBtn}
              onPress={() => router.push({ pathname: '/goals/edit', params: { id: goal.id } })}
              activeOpacity={0.8}
            >
              <Edit3 size={16} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={styles.editGoalText}>Edit Target & Foto</Text>
            </TouchableOpacity>
          </>
        )}

        {goal.status === 'active' && (
          <TouchableOpacity
            testID="btn-cancel-goal"
            style={styles.cancelGoalBtn}
            onPress={handleCancelGoal}
            activeOpacity={0.8}
          >
            <AlertTriangle size={16} color={colors.warningText} style={{ marginRight: 8 }} />
            <Text style={styles.cancelGoalText}>Batalkan Target Ini</Text>
          </TouchableOpacity>
        )}

        {goal.status === 'cancelled' && (
          <TouchableOpacity
            testID="btn-restore-goal"
            style={[styles.restoreGoalBtn, shadows.card]}
            onPress={() => {
              setRestoreError(null);
              setShowRestoreModal(true);
            }}
            activeOpacity={0.85}
          >
            <RotateCcw size={16} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.restoreGoalText}>Kembalikan Target</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          testID="btn-delete-goal"
          style={styles.deleteGoalBtn}
          onPress={() => {
            setDeleteError(null);
            setShowDeleteModal(true);
          }}
          activeOpacity={0.8}
        >
          <Trash2 size={16} color={colors.danger} style={{ marginRight: 8 }} />
          <Text style={styles.deleteGoalText}>Hapus Target Permanen</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Bottom Sheet Modal Setor/Tarik */}
      <SavingModal
        visible={modalVisible}
        type={modalType}
        goalTitle={goal.title}
        currentAmount={goal.currentAmount}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSaveTransaction}
      />

      {/* Modal Konfirmasi Kembalikan Target */}
      <ConfirmActionModal
        visible={showRestoreModal}
        icon={<RotateCcw size={24} color={colors.primary} />}
        iconBgColor={colors.primarySoft}
        title="Kembalikan Target Ini?"
        description={`Target "${goal.title}" akan diaktifkan kembali sehingga Anda bisa melanjutkan mencatat tabungan.`}
        errorMessage={restoreError}
        confirmLabel="Ya, Kembalikan"
        confirmColor={colors.primaryBtn}
        confirmTestID="btn-confirm-restore-goal"
        isLoading={isRestoring}
        onCancel={() => setShowRestoreModal(false)}
        onConfirm={handleConfirmRestore}
        styles={styles}
      />

      {/* Modal Konfirmasi Hapus Target */}
      <ConfirmActionModal
        visible={showDeleteModal}
        icon={<Trash2 size={24} color={colors.danger} />}
        iconBgColor={colors.dangerBg}
        title="Hapus Target Permanen?"
        description={`Target "${goal.title}" beserta seluruh riwayat tabungannya akan dihapus permanen dan tidak dapat dikembalikan.`}
        errorMessage={deleteError}
        confirmLabel="Ya, Hapus"
        confirmColor={colors.dangerBtn}
        confirmTestID="btn-confirm-delete-goal"
        isLoading={isDeleting}
        onCancel={() => setShowDeleteModal(false)}
        onConfirm={handleConfirmDelete}
        styles={styles}
      />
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
      paddingBottom: 40,
    },
    imageHeroWrapper: {
      height: 180,
      borderRadius: 20,
      overflow: 'hidden',
      marginBottom: 16,
      position: 'relative',
      backgroundColor: '#0F172A',
    },
    heroImage: {
      width: '100%',
      height: '100%',
      opacity: 0.85,
    },
    heroOverlay: {
      position: 'absolute',
      bottom: 16,
      left: 16,
      right: 16,
    },
    heroCategory: {
      fontSize: 11,
      color: '#A7F3D0',
      fontWeight: '700',
      textTransform: 'uppercase',
    },
    heroTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: '#FFFFFF',
      marginTop: 2,
    },
    textHeroWrapper: {
      backgroundColor: COLORS.card,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    textHeroCategory: {
      fontSize: 11,
      color: COLORS.primary,
      fontWeight: '800',
      textTransform: 'uppercase',
    },
    textHeroTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginTop: 2,
    },
    completedBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.heroBannerBg,
      borderRadius: 16,
      padding: 14,
      marginBottom: 16,
    },
    completedTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    completedSub: {
      fontSize: 11,
      color: '#D1FAE5',
      marginTop: 1,
    },
    overdueBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.warningBg,
      borderRadius: 14,
      padding: 12,
      marginBottom: 16,
    },
    overdueTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.warningText,
    },
    overdueSub: {
      fontSize: 11,
      color: COLORS.warningText,
      marginTop: 1,
    },
    cancelledBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.dangerBg,
      borderWidth: 1,
      borderColor: COLORS.dangerBorder,
      borderRadius: 14,
      padding: 12,
      marginBottom: 16,
    },
    cancelledTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.danger,
    },
    cancelledSub: {
      fontSize: 11,
      color: COLORS.dangerText,
      marginTop: 1,
    },
    progressCard: {
      backgroundColor: COLORS.card,
      borderRadius: 18,
      padding: 18,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    amountRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      marginBottom: 12,
    },
    currentAmount: {
      fontSize: 22,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    targetAmount: {
      fontSize: 14,
      color: COLORS.textSecondary,
      fontWeight: '600',
    },
    progressStatsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: COLORS.divider,
    },
    statLabel: {
      fontSize: 12,
      color: COLORS.textSecondary,
    },
    statVal: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    recBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.primarySoft,
      borderRadius: 10,
      padding: 10,
      marginTop: 12,
    },
    recText: {
      flex: 1,
      fontSize: 11,
      color: COLORS.primaryDark,
      lineHeight: 16,
    },
    actionBtnRow: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 20,
    },
    depositBtn: {
      flex: 2,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.primaryBtn,
      paddingVertical: 14,
      borderRadius: 14,
    },
    depositBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
    withdrawBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.card,
      borderWidth: 1.5,
      borderColor: COLORS.dangerBorder,
      paddingVertical: 14,
      borderRadius: 14,
    },
    withdrawBtnText: {
      color: COLORS.danger,
      fontSize: 14,
      fontWeight: '700',
    },
    historySection: {
      marginTop: 4,
    },
    historyTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginBottom: 12,
    },
    emptyLogsText: {
      fontSize: 12,
      color: COLORS.textSecondary,
      textAlign: 'center',
      paddingVertical: 20,
    },
    logCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.card,
      padding: 14,
      borderRadius: 14,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    logNote: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    logDate: {
      fontSize: 10,
      color: COLORS.textMuted,
      marginTop: 2,
    },
    logAmount: {
      fontSize: 14,
      fontWeight: '800',
    },
    depositColor: {
      color: COLORS.primary,
    },
    withdrawColor: {
      color: COLORS.danger,
    },
    waBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.primarySoft,
      borderWidth: 1,
      borderColor: COLORS.primaryTint,
      borderRadius: 14,
      paddingVertical: 13,
      marginTop: 20,
    },
    waBtnText: {
      color: COLORS.primaryDark,
      fontSize: 13,
      fontWeight: '700',
    },
    editGoalBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.primarySoft,
      borderWidth: 1,
      borderColor: COLORS.primaryTint,
      borderRadius: 14,
      paddingVertical: 13,
      marginTop: 10,
    },
    editGoalText: {
      color: COLORS.primaryDark,
      fontSize: 13,
      fontWeight: '700',
    },
    cancelGoalBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.warningBg,
      borderWidth: 1,
      borderColor: COLORS.warning,
      borderRadius: 14,
      paddingVertical: 13,
      marginTop: 10,
    },
    cancelGoalText: {
      color: COLORS.warningText,
      fontSize: 13,
      fontWeight: '700',
    },
    restoreGoalBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.primaryBtn,
      borderRadius: 14,
      paddingVertical: 14,
      marginTop: 20,
    },
    restoreGoalText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
    deleteGoalBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.dangerBg,
      borderWidth: 1,
      borderColor: COLORS.dangerBorder,
      borderRadius: 14,
      paddingVertical: 13,
      marginTop: 10,
    },
    deleteGoalText: {
      color: COLORS.danger,
      fontSize: 13,
      fontWeight: '700',
    },
    actionModalOverlay: {
      flex: 1,
      backgroundColor: COLORS.overlayBg,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    },
    actionModalBox: {
      width: '100%',
      maxWidth: 380,
      backgroundColor: COLORS.card,
      borderRadius: 20,
      padding: 22,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    actionIconCircle: {
      width: 52,
      height: 52,
      borderRadius: 26,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 14,
    },
    actionModalTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginBottom: 6,
      textAlign: 'center',
    },
    actionModalDesc: {
      fontSize: 13,
      color: COLORS.textSecondary,
      textAlign: 'center',
      lineHeight: 19,
      marginBottom: 16,
    },
    actionErrorBanner: {
      width: '100%',
      backgroundColor: COLORS.dangerBg,
      borderWidth: 1,
      borderColor: COLORS.dangerBorder,
      borderRadius: 10,
      padding: 10,
      marginBottom: 12,
    },
    actionErrorText: {
      color: COLORS.danger,
      fontSize: 12,
      fontWeight: '600',
      textAlign: 'center',
    },
    actionModalBtnRow: {
      flexDirection: 'row',
      width: '100%',
      gap: 10,
      marginTop: 4,
    },
    actionModalCancelBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 12,
      backgroundColor: COLORS.chipBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionModalCancelText: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    actionModalConfirmBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionModalConfirmText: {
      fontSize: 13,
      fontWeight: '700',
      color: '#FFFFFF',
    },
  });

