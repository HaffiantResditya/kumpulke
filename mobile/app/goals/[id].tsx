import React, { useState, useCallback } from 'react';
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
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Plus, Minus, CheckCircle, Sparkles, AlertTriangle, Edit3, Share2 } from 'lucide-react-native';
import { COLORS, SHADOWS } from '../../src/constants/theme';
import { Goal } from '../../src/types/goal';
import { SavingLog, TransactionType } from '../../src/types/transaction';
import { goalService } from '../../src/services/goalService';
import { transactionService } from '../../src/services/transactionService';
import { useGoalStore } from '../../src/store/useGoalStore';
import { useAuthStore } from '../../src/store/useAuthStore';
import { formatRupiah } from '../../src/utils/formatRupiah';
import { calculateSavingEstimate } from '../../src/utils/savingEstimator';
import { usePreferenceStore } from '../../src/store/usePreferenceStore';
import { buildGoalRecapMessage, openWhatsAppMessage } from '../../src/utils/whatsappHelper';
import { ProgressBar } from '../../src/components/ProgressBar';
import { SavingModal } from '../../src/components/SavingModal';

export default function GoalDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { updateGoalInState, removeGoalFromState } = useGoalStore();
  const { user } = useAuthStore();
  const { hideBalance } = usePreferenceStore();

  const [goal, setGoal] = useState<Goal | null>(null);
  const [logs, setLogs] = useState<SavingLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<TransactionType>('deposit');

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

  const handleCancelGoal = () => {
    Alert.alert(
      'Batalkan Target',
      'Apakah Anda yakin ingin membatalkan target tabungan ini? Target akan dipindahkan ke arsip batal.',
      [
        { text: 'Kembali', style: 'cancel' },
        {
          text: 'Ya, Batalkan',
          style: 'destructive',
          onPress: async () => {
            if (goal) {
              const cancelled = await goalService.cancelGoal(goal.id);
              updateGoalInState(cancelled);
              router.back();
            }
          },
        },
      ]
    );
  };

  if (isLoading || !goal) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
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

        {/* Banner Overdue */}
        {estimate.isOverdue && goal.status === 'active' && (
          <View style={styles.overdueBanner}>
            <AlertTriangle size={20} color={COLORS.warningText} style={{ marginRight: 8 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.overdueTitle}>Target Melewati Tenggat Waktu</Text>
              <Text style={styles.overdueSub}>
                Tetap lanjutkan menabung atau ubah tenggat waktu target Anda.
              </Text>
            </View>
          </View>
        )}

        {/* Kartu Progres Utama */}
        <View style={[styles.progressCard, SHADOWS.card]}>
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
              <Sparkles size={16} color={COLORS.primary} style={{ marginRight: 6 }} />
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
              style={[styles.depositBtn, SHADOWS.card]}
              onPress={() => handleOpenModal('deposit')}
              activeOpacity={0.8}
            >
              <Plus size={22} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.depositBtnText}>Catat Tabungan</Text>
            </TouchableOpacity>

            <TouchableOpacity
              testID="btn-open-withdraw"
              style={[styles.withdrawBtn, SHADOWS.card]}
              onPress={() => handleOpenModal('withdraw')}
              activeOpacity={0.8}
            >
              <Minus size={22} color={COLORS.danger} style={{ marginRight: 8 }} />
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
                    {isDeposit ? '+' : '-'} {formatRupiah(log.amount)}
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
              <Share2 size={16} color="#15803D" style={{ marginRight: 8 }} />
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
              <Edit3 size={16} color={COLORS.primary} style={{ marginRight: 8 }} />
              <Text style={styles.editGoalText}>Edit Target & Foto</Text>
            </TouchableOpacity>
          </>
        )}

        {goal.status === 'active' && (
          <TouchableOpacity style={styles.cancelGoalBtn} onPress={handleCancelGoal}>
            <Text style={styles.cancelGoalText}>Batalkan Target Ini</Text>
          </TouchableOpacity>
        )}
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
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    backgroundColor: COLORS.primary,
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
  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    borderTopColor: '#F1F5F9',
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
    backgroundColor: COLORS.primary,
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
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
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
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  logNote: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  logDate: {
    fontSize: 10,
    color: '#94A3B8',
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
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 20,
  },
  waBtnText: {
    color: '#15803D',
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
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelGoalText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
});

