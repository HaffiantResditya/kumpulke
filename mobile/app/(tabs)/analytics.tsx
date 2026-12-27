import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
  TrendingUp,
  Award,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Sparkles,
  Calendar,
  CheckCircle2,
  PieChart,
  FileText,
} from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../../src/constants/theme';
import { formatRupiah } from '../../src/utils/formatRupiah';
import { useGoalStore } from '../../src/store/useGoalStore';
import { useAuthStore } from '../../src/store/useAuthStore';
import { usePreferenceStore } from '../../src/store/usePreferenceStore';
import { transactionService } from '../../src/services/transactionService';
import { SavingLog } from '../../src/types/transaction';

type PeriodFilter = '1 Bulan' | '3 Bulan' | '6 Bulan' | 'Semua';
const PERIOD_CHIPS: PeriodFilter[] = ['1 Bulan', '3 Bulan', '6 Bulan', 'Semua'];

const CATEGORY_COLORS: Record<string, string> = {
  Gadget: '#10B981',       // Emerald
  Otomotif: '#F59E0B',     // Amber
  Liburan: '#3B82F6',      // Blue
  'Dana Darurat': '#8B5CF6', // Purple
  Elektronik: '#6366F1',   // Indigo
  Lainnya: '#EC4899',      // Pink
};

export default function AnalyticsScreen() {
  const { goals, fetchGoals } = useGoalStore();
  const { user } = useAuthStore();
  const { hideBalance } = usePreferenceStore();
  const { colors, shadows } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodFilter>('6 Bulan');
  const [categoryViewMode, setCategoryViewMode] = useState<'progress' | 'allocation'>('progress');
  const [logs, setLogs] = useState<SavingLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [allLogs] = await Promise.all([
        transactionService.getAllTransactions(),
        fetchGoals(),
      ]);
      setLogs(allLogs);
    } catch {
      // Handled gracefully
    } finally {
      setIsLoading(false);
    }
  }, [fetchGoals]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // Filter logs berdasarkan periode terpilih
  const filteredLogs = useMemo(() => {
    if (selectedPeriod === 'Semua') return logs;

    const now = new Date();
    const daysMap: Record<Exclude<PeriodFilter, 'Semua'>, number> = {
      '1 Bulan': 30,
      '3 Bulan': 90,
      '6 Bulan': 180,
    };
    const days = daysMap[selectedPeriod];
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    return logs.filter((log) => new Date(log.createdAt) >= cutoff);
  }, [logs, selectedPeriod]);

  // Perhitungan metrik utama
  const totalDeposit = useMemo(
    () =>
      filteredLogs
        .filter((l) => l.type === 'deposit')
        .reduce((sum, l) => sum + l.amount, 0),
    [filteredLogs]
  );

  const totalWithdraw = useMemo(
    () =>
      filteredLogs
        .filter((l) => l.type === 'withdraw')
        .reduce((sum, l) => sum + l.amount, 0),
    [filteredLogs]
  );

  const depositCount = useMemo(
    () => filteredLogs.filter((l) => l.type === 'deposit').length,
    [filteredLogs]
  );

  const withdrawCount = useMemo(
    () => filteredLogs.filter((l) => l.type === 'withdraw').length,
    [filteredLogs]
  );

  const avgDeposit = depositCount > 0 ? Math.round(totalDeposit / depositCount) : 0;
  const netCashflow = totalDeposit - totalWithdraw;
  const totalFlow = totalDeposit + totalWithdraw;
  const inflowSharePct = totalFlow > 0 ? Math.round((totalDeposit / totalFlow) * 100) : 0;
  const outflowSharePct = totalFlow > 0 ? 100 - inflowSharePct : 0;

  // Tren 6 Bulan Terakhir berdasarkan logs aktual
  const monthlyData = useMemo(() => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const now = new Date();
    const result: { month: string; amount: number; year: number; monthIdx: number }[] = [];

    // Siapkan 6 bulan terakhir mundur dari sekarang
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      result.push({
        month: monthNames[d.getMonth()],
        year: d.getFullYear(),
        monthIdx: d.getMonth(),
        amount: 0,
      });
    }

    // Agregasi setoran aktual ke dalam masing-masing bulan
    logs.forEach((log) => {
      if (log.type === 'deposit') {
        const logDate = new Date(log.createdAt);
        const match = result.find(
          (r) => r.monthIdx === logDate.getMonth() && r.year === logDate.getFullYear()
        );
        if (match) {
          match.amount += log.amount;
        }
      }
    });

    return result;
  }, [logs]);

  const maxMonthAmount = useMemo(
    () => Math.max(...monthlyData.map((m) => m.amount), 1),
    [monthlyData]
  );

  // Distribusi Alokasi Kategori
  const categoryTotals = useMemo(() => {
    const totals: Record<
      string,
      { current: number; target: number; count: number }
    > = {};
    goals.forEach((g) => {
      if (!totals[g.category]) {
        totals[g.category] = { current: 0, target: 0, count: 0 };
      }
      totals[g.category].current += g.currentAmount;
      totals[g.category].target += g.targetAmount;
      totals[g.category].count += 1;
    });
    return Object.entries(totals).sort((a, b) => b[1].current - a[1].current);
  }, [goals]);

  const totalAllCurrent = goals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalAllTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
  const remainingAllTarget = Math.max(totalAllTarget - totalAllCurrent, 0);
  const overallPct =
    totalAllTarget > 0 ? ((totalAllCurrent / totalAllTarget) * 100).toFixed(1) : '0';
  const completedGoalsCount = goals.filter((g) => g.status === 'completed').length;
  const activeGoalsCount = goals.filter((g) => g.status === 'active').length;
  const cancelledGoalsCount = goals.filter((g) => g.status === 'cancelled').length;
  const maskableAmount = (amount: number) =>
    hideBalance ? 'Rp ••••••' : formatRupiah(amount);
  const statusSummary = [
    `${activeGoalsCount} Aktif`,
    `${completedGoalsCount} Tercapai`,
    ...(cancelledGoalsCount > 0 ? [`${cancelledGoalsCount} Batal`] : []),
  ].join(' • ');

  const recapRows: {
    label: string;
    value: string;
    subValue?: string;
    valueColor: string;
  }[] = [
    {
      label: `Dana Masuk (${depositCount}x transaksi)`,
      value: `+ ${maskableAmount(totalDeposit)}`,
      valueColor: colors.primary,
    },
    {
      label: `Dana Keluar (${withdrawCount}x transaksi)`,
      value: `- ${maskableAmount(totalWithdraw)}`,
      valueColor: colors.danger,
    },
    {
      label: 'Total Dana Terkumpul',
      value: maskableAmount(totalAllCurrent),
      subValue: `dari ${maskableAmount(totalAllTarget)} (${overallPct}%)`,
      valueColor: colors.textPrimary,
    },
    {
      label: 'Sisa Kekurangan Target',
      value: maskableAmount(remainingAllTarget),
      valueColor: colors.textPrimary,
    },
    {
      label: 'Status Target',
      value: statusSummary,
      valueColor: colors.textPrimary,
    },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadData} colors={[colors.primary]} />
        }
      >
        <Text style={styles.pageTitle}>Analisis Finansial</Text>
        <Text style={styles.pageSubtitle}>
          Pantau tren, konsistensi menabung, dan alokasi kategori impianmu
        </Text>

        {/* Filter Periode */}
        <View style={styles.periodRow}>
          {PERIOD_CHIPS.map((period) => (
            <TouchableOpacity
              key={period}
              style={[styles.periodChip, selectedPeriod === period && styles.periodChipActive]}
              onPress={() => setSelectedPeriod(period)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.periodChipText,
                  selectedPeriod === period && styles.periodChipTextActive,
                ]}
              >
                {period}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Highlight Card Konsistensi */}
        <View style={[styles.milestoneCard, shadows.card]}>
          <View style={styles.awardCircle}>
            <Award size={26} color={colors.primary} />
          </View>
          <View style={styles.milestoneInfo}>
            <Text style={styles.milestoneBadge}>
              {completedGoalsCount > 0
                ? `${completedGoalsCount} TARGET TELAH TERCAPAI! 🎉`
                : depositCount >= 3
                ? 'PENABUNG KONSISTEN TOP 10% 🌟'
                : 'LANGKAH AWAL MENABUNG 🚀'}
            </Text>
            <Text style={styles.milestoneDesc}>
              {completedGoalsCount > 0
                ? `Selamat! Anda berhasil mewujudkan impian finansial. Terus pertahankan momentum!`
                : depositCount >= 3
                ? `Hebat! Anda telah melakukan ${depositCount} kali setoran. Kebiasaan finansial Anda semakin matang.`
                : `Mulai rutin menabung untuk mempercepat impian Anda tercapai.`}
            </Text>
          </View>
        </View>

        {/* Ringkasan Finansial Periode Terpilih */}
        <View style={styles.metricsGrid}>
          <View style={[styles.metricCard, shadows.card]}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>TOTAL SETORAN</Text>
              <ArrowDownLeft size={16} color={colors.primary} />
            </View>
            <Text style={styles.metricValuePrimary}>
              {hideBalance ? 'Rp ••••••' : formatRupiah(totalDeposit)}
            </Text>
            <Text style={styles.metricSub}>{depositCount}x Transaksi</Text>
          </View>

          <View style={[styles.metricCard, shadows.card]}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>TOTAL PENARIKAN</Text>
              <ArrowUpRight size={16} color={colors.danger} />
            </View>
            <Text style={styles.metricValueDanger}>
              {hideBalance ? 'Rp ••••••' : formatRupiah(totalWithdraw)}
            </Text>
            <Text style={styles.metricSub}>Penarikan darurat</Text>
          </View>
        </View>

        <View style={styles.metricsGrid}>
          <View style={[styles.metricCard, shadows.card]}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>RATA-RATA SETORAN</Text>
              <Wallet size={16} color="#0284C7" />
            </View>
            <Text style={styles.metricValue}>
              {hideBalance ? 'Rp ••••••' : formatRupiah(avgDeposit)}
            </Text>
            <Text style={styles.metricSub}>Per satu kali nabung</Text>
          </View>

          <View style={[styles.metricCard, shadows.card]}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>TINGKAT KEBERHASILAN</Text>
              <CheckCircle2 size={16} color={colors.primary} />
            </View>
            <Text style={styles.metricValue}>
              {goals.length > 0
                ? `${Math.round((completedGoalsCount / goals.length) * 100)}%`
                : '0%'}
            </Text>
            <Text style={styles.metricSub}>
              {completedGoalsCount} dari {goals.length} target
            </Text>
          </View>
        </View>

        {/* Visual Bar Chart Tren 6 Bulan Terakhir */}
        <View style={[styles.chartCard, shadows.card]}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.chartTitle}>Tren Setoran Tabungan</Text>
              <Text style={styles.chartSubtitle}>Aktivitas 6 bulan terakhir</Text>
            </View>
            <TrendingUp size={20} color={colors.primary} />
          </View>

          {selectedMonthIndex !== null && (
            <View style={styles.tooltipBox}>
              <Text style={styles.tooltipMonth}>
                Bulan {monthlyData[selectedMonthIndex].month} {monthlyData[selectedMonthIndex].year}
              </Text>
              <Text style={styles.tooltipAmount}>
                {formatRupiah(monthlyData[selectedMonthIndex].amount)}
              </Text>
            </View>
          )}

          <View style={styles.barsContainer}>
            {monthlyData.map((item, index) => {
              const isCurrent = index === monthlyData.length - 1;
              const isSelected = selectedMonthIndex === index;
              const heightPercent =
                item.amount > 0 ? Math.max((item.amount / maxMonthAmount) * 100, 12) : 6;

              return (
                <TouchableOpacity
                  key={`${item.month}-${item.year}`}
                  testID={`bar-month-${index}`}
                  style={styles.barColumn}
                  onPress={() => setSelectedMonthIndex(isSelected ? null : index)}
                  activeOpacity={0.7}
                >
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        { height: `${heightPercent}%` },
                        isCurrent && styles.barFillCurrent,
                        isSelected && styles.barFillSelected,
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.barLabel,
                      isCurrent && styles.barLabelCurrent,
                      isSelected && styles.barLabelSelected,
                    ]}
                  >
                    {item.month}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.chartHint}>* Ketuk batang bulan untuk melihat detail nominal</Text>
        </View>

        {/* Distribusi Kategori Tabungan */}
        <View style={[styles.categoryCard, shadows.card]}>
          <View style={styles.categoryCardHeader}>
            <View>
              <Text style={styles.categoryTitle}>Distribusi & Progres Kategori</Text>
              <Text style={styles.categorySubtitle}>
                {categoryViewMode === 'progress'
                  ? 'Persentase capaian terhadap target nominal'
                  : 'Porsi alokasi dana dari total tabungan'}
              </Text>
            </View>
            <PieChart size={18} color={colors.textSecondary} />
          </View>

          {/* Toggle View Mode Pills */}
          <View style={styles.categoryToggleRow}>
            <TouchableOpacity
              testID="btn-category-progress"
              style={[
                styles.categoryToggleBtn,
                categoryViewMode === 'progress' && [styles.categoryToggleBtnActive, shadows.card],
              ]}
              onPress={() => setCategoryViewMode('progress')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.categoryToggleText,
                  categoryViewMode === 'progress' && styles.categoryToggleTextActive,
                ]}
              >
                Progres Target
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="btn-category-allocation"
              style={[
                styles.categoryToggleBtn,
                categoryViewMode === 'allocation' && [styles.categoryToggleBtnActive, shadows.card],
              ]}
              onPress={() => setCategoryViewMode('allocation')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.categoryToggleText,
                  categoryViewMode === 'allocation' && styles.categoryToggleTextActive,
                ]}
              >
                Porsi Tabungan
              </Text>
            </TouchableOpacity>
          </View>

          {categoryTotals.length === 0 ? (
            <View style={styles.emptyCategoryWrapper}>
              <Sparkles size={24} color={colors.textSecondary} />
              <Text style={styles.emptyCategoryText}>
                Belum ada data tabungan per kategori. Buat target dan mulai menabung!
              </Text>
            </View>
          ) : (
            categoryTotals.map(([cat, data]) => {
              // Progres capaian terhadap total target nominal kategori (misal 590rb / 20jt = 2.95%)
              const progressPct =
                data.target > 0 ? (data.current / data.target) * 100 : 0;
              const formattedProgress =
                progressPct >= 10 || progressPct === 0
                  ? `${Math.round(progressPct)}%`
                  : `${progressPct.toFixed(1)}%`;

              // Porsi tabungan dibanding total seluruh tabungan yang terkumpul
              const allocationPct =
                totalAllCurrent > 0
                  ? Math.round((data.current / totalAllCurrent) * 100)
                  : 0;

              const isProgressMode = categoryViewMode === 'progress';
              const displayBarWidth = isProgressMode
                ? Math.min(progressPct, 100)
                : Math.min(allocationPct, 100);

              const catColor = CATEGORY_COLORS[cat] || colors.primary;

              return (
                <View key={cat} style={styles.categoryItem}>
                  <View style={styles.categoryRow}>
                    <View style={styles.categoryLeft}>
                      <View style={[styles.categoryColorDot, { backgroundColor: catColor }]} />
                      <Text style={styles.categoryName}>{cat}</Text>
                      <Text style={styles.categoryCount}>({data.count} target)</Text>
                    </View>
                    <View style={styles.categoryRightAmounts}>
                      <Text style={styles.categoryAmount}>
                        {hideBalance ? 'Rp ••••••' : formatRupiah(data.current)}
                        <Text style={styles.categoryTargetSub}> / {formatRupiah(data.target)}</Text>
                      </Text>
                    </View>
                  </View>

                  <View style={styles.categoryProgressTrack}>
                    <View
                      style={[
                        styles.categoryProgressFill,
                        {
                          width: `${Math.max(displayBarWidth, 2)}%`,
                          backgroundColor: catColor,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.categoryFooterRow}>
                    <Text style={styles.categoryFooterProgress}>
                      Capaian Target: <Text style={{ fontWeight: '800', color: catColor }}>{formattedProgress}</Text>
                    </Text>
                    <Text style={styles.categoryFooterAllocation}>
                      Porsi Tabungan: {allocationPct}%
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Tips Finansial Pintar */}
        <View style={[styles.insightCard, shadows.card]}>
          <View style={styles.insightHeader}>
            <Sparkles size={18} color={colors.primary} style={{ marginRight: 8 }} />
            <Text style={styles.insightTitle}>Rekomendasi Tabungan Rutin</Text>
          </View>
          <Text style={styles.insightText}>
            {activeGoalsCount > 0
              ? `Saat ini Anda memiliki ${activeGoalsCount} target aktif dengan kekurangan dana ${maskableAmount(
                  remainingAllTarget
                )}. Menabung rutin secara bertahap setiap minggu akan membantu mencapai target sebelum tenggat waktu.`
              : 'Semua target impian Anda telah selesai atau belum dibuat. Rencanakan target impian baru Anda sekarang!'}
          </Text>
        </View>

        {/* Ringkasan Keuangan Langsung di Halaman (Gaya DANA / OVO) */}
        <View testID="card-financial-recap" style={[styles.recapCard, shadows.card]}>
          <View style={styles.recapHeader}>
            <View style={styles.recapTitleGroup}>
              <View style={styles.recapIconBox}>
                <FileText size={18} color={colors.primary} />
              </View>
              <View style={styles.recapTitleTextWrap}>
                <Text style={styles.recapTitle} numberOfLines={1}>
                  Ringkasan Keuangan
                </Text>
                <Text style={styles.recapSubtitle} numberOfLines={1} ellipsizeMode="tail">
                  {user?.name || 'Pengguna'} • Periode {selectedPeriod}
                </Text>
              </View>
            </View>
            <View style={styles.recapPeriodBadge}>
              <Text style={styles.recapPeriodBadgeText}>{selectedPeriod}</Text>
            </View>
          </View>

          <View style={styles.netCashflowBox}>
            <Text style={styles.netCashflowLabel}>
              Selisih Arus Tabungan ({selectedPeriod})
            </Text>
            <Text
              style={[
                styles.netCashflowValue,
                netCashflow < 0 && { color: colors.danger },
              ]}
            >
              {netCashflow >= 0 ? '+' : '-'} {maskableAmount(Math.abs(netCashflow))}
            </Text>

            <View style={styles.cashflowBarTrack}>
              {totalFlow > 0 ? (
                <>
                  {inflowSharePct > 0 && (
                    <View
                      style={[
                        styles.cashflowBarInflow,
                        { width: `${inflowSharePct}%` },
                      ]}
                    />
                  )}
                  {outflowSharePct > 0 && (
                    <View
                      style={[
                        styles.cashflowBarOutflow,
                        { width: `${outflowSharePct}%` },
                      ]}
                    />
                  )}
                </>
              ) : null}
            </View>

            <View style={styles.cashflowLegendRow}>
              <View style={styles.cashflowLegendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
                <Text style={styles.cashflowLegendText}>
                  Masuk {inflowSharePct}%
                </Text>
              </View>
              <View style={styles.cashflowLegendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
                <Text style={styles.cashflowLegendText}>
                  Keluar {outflowSharePct}%
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.recapRowsContainer}>
            {recapRows.map((row, idx) => (
              <View
                key={row.label}
                style={[
                  styles.recapRow,
                  idx === recapRows.length - 1 && { borderBottomWidth: 0, paddingBottom: 0 },
                ]}
              >
                <Text style={styles.recapRowLabel}>{row.label}</Text>
                <View style={styles.recapRowValueWrap}>
                  <Text style={[styles.recapRowValue, { color: row.valueColor }]}>
                    {row.value}
                  </Text>
                  {row.subValue ? (
                    <Text style={styles.recapRowSubValue}>{row.subValue}</Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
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
    },
    pageSubtitle: {
      fontSize: 12,
      color: COLORS.textSecondary,
      marginTop: 2,
      marginBottom: 16,
    },
    periodRow: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 16,
    },
    periodChip: {
      flex: 1,
      paddingVertical: 9,
      borderRadius: 12,
      backgroundColor: COLORS.chipBg,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    periodChipActive: {
      backgroundColor: COLORS.primaryBtn,
      borderColor: COLORS.primaryBtn,
    },
    periodChipText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    periodChipTextActive: {
      color: '#FFFFFF',
    },
    milestoneCard: {
      backgroundColor: COLORS.card,
      borderRadius: 16,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    awardCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: COLORS.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 14,
    },
    milestoneInfo: {
      flex: 1,
    },
    milestoneBadge: {
      fontSize: 12,
      fontWeight: '800',
      color: COLORS.primary,
      marginBottom: 2,
    },
    milestoneDesc: {
      fontSize: 12,
      color: COLORS.textSecondary,
      lineHeight: 16,
    },
    metricsGrid: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 12,
    },
    metricCard: {
      flex: 1,
      backgroundColor: COLORS.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    metricHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 6,
    },
    metricLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    metricValue: {
      fontSize: 15,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    metricValuePrimary: {
      fontSize: 15,
      fontWeight: '800',
      color: COLORS.primary,
    },
    metricValueDanger: {
      fontSize: 15,
      fontWeight: '800',
      color: COLORS.danger,
    },
    metricSub: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 4,
    },
    chartCard: {
      backgroundColor: COLORS.card,
      borderRadius: 18,
      padding: 18,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    chartHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
    },
    chartTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    chartSubtitle: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 2,
    },
    tooltipBox: {
      backgroundColor: COLORS.isDark ? COLORS.cardSecondary : '#0F172A',
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
      alignItems: 'center',
      marginBottom: 12,
    },
    tooltipMonth: {
      color: '#94A3B8',
      fontSize: 11,
      fontWeight: '600',
    },
    tooltipAmount: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '800',
      marginTop: 2,
    },
    barsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
      height: 140,
      paddingBottom: 4,
    },
    barColumn: {
      flex: 1,
      alignItems: 'center',
      height: '100%',
      justifyContent: 'flex-end',
    },
    barTrack: {
      width: 22,
      height: 110,
      backgroundColor: COLORS.divider,
      borderRadius: 8,
      justifyContent: 'flex-end',
      overflow: 'hidden',
    },
    barFill: {
      width: '100%',
      backgroundColor: COLORS.barMuted,
      borderRadius: 8,
    },
    barFillCurrent: {
      backgroundColor: COLORS.primary,
    },
    barFillSelected: {
      backgroundColor: COLORS.primaryDark,
    },
    barLabel: {
      fontSize: 11,
      color: COLORS.textSecondary,
      fontWeight: '600',
      marginTop: 8,
    },
    barLabelCurrent: {
      color: COLORS.primary,
      fontWeight: '800',
    },
    barLabelSelected: {
      color: COLORS.primaryDark,
      fontWeight: '800',
    },
    chartHint: {
      fontSize: 10,
      color: COLORS.textMuted,
      textAlign: 'center',
      marginTop: 10,
    },
    categoryCard: {
      backgroundColor: COLORS.card,
      borderRadius: 18,
      padding: 18,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    categoryCardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
    },
    categoryTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    categorySubtitle: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 2,
    },
    categoryToggleRow: {
      flexDirection: 'row',
      backgroundColor: COLORS.divider,
      borderRadius: 10,
      padding: 3,
      marginBottom: 14,
    },
    categoryToggleBtn: {
      flex: 1,
      paddingVertical: 6,
      borderRadius: 8,
      alignItems: 'center',
    },
    categoryToggleBtnActive: {
      backgroundColor: COLORS.card,
    },
    categoryToggleText: {
      fontSize: 11,
      fontWeight: '600',
      color: COLORS.textSecondary,
    },
    categoryToggleTextActive: {
      fontWeight: '700',
      color: COLORS.primary,
    },
    emptyCategoryWrapper: {
      alignItems: 'center',
      paddingVertical: 20,
    },
    emptyCategoryText: {
      fontSize: 12,
      color: COLORS.textSecondary,
      textAlign: 'center',
      marginTop: 8,
    },
    categoryItem: {
      marginBottom: 16,
    },
    categoryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 6,
    },
    categoryLeft: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    categoryColorDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginRight: 8,
    },
    categoryName: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginRight: 6,
    },
    categoryCount: {
      fontSize: 11,
      color: COLORS.textSecondary,
    },
    categoryRightAmounts: {
      alignItems: 'flex-end',
    },
    categoryAmount: {
      fontSize: 13,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    categoryTargetSub: {
      fontSize: 11,
      color: COLORS.textSecondary,
      fontWeight: '500',
    },
    categoryProgressTrack: {
      height: 7,
      backgroundColor: COLORS.progressTrack,
      borderRadius: 4,
      overflow: 'hidden',
    },
    categoryProgressFill: {
      height: '100%',
      borderRadius: 4,
    },
    categoryFooterRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 4,
    },
    categoryFooterProgress: {
      fontSize: 11,
      color: COLORS.textSecondary,
    },
    categoryFooterAllocation: {
      fontSize: 11,
      color: COLORS.textSecondary,
      fontWeight: '600',
    },
    insightCard: {
      backgroundColor: COLORS.primarySoft,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: COLORS.primaryTint,
    },
    insightHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 6,
    },
    insightTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.primary,
    },
    insightText: {
      fontSize: 12,
      color: COLORS.primaryDark,
      lineHeight: 18,
    },
    recapCard: {
      backgroundColor: COLORS.card,
      borderRadius: 18,
      padding: 18,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginTop: 14,
    },
    recapHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
      marginBottom: 14,
    },
    recapTitleGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      minWidth: 0,
    },
    recapTitleTextWrap: {
      flex: 1,
      minWidth: 0,
    },
    recapIconBox: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: COLORS.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
      flexShrink: 0,
    },
    recapTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    recapSubtitle: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 1,
    },
    recapPeriodBadge: {
      backgroundColor: COLORS.primarySoft,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderWidth: 1,
      borderColor: COLORS.primaryTint,
      flexShrink: 0,
    },
    recapPeriodBadgeText: {
      fontSize: 11,
      fontWeight: '700',
      color: COLORS.primaryDark,
    },
    netCashflowBox: {
      backgroundColor: COLORS.cardSecondary,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginBottom: 14,
    },
    netCashflowLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: COLORS.textSecondary,
    },
    netCashflowValue: {
      fontSize: 20,
      fontWeight: '800',
      color: COLORS.primary,
      marginTop: 4,
      marginBottom: 10,
    },
    cashflowBarTrack: {
      height: 8,
      borderRadius: 4,
      backgroundColor: COLORS.progressTrack,
      flexDirection: 'row',
      overflow: 'hidden',
    },
    cashflowBarInflow: {
      height: '100%',
      backgroundColor: '#10B981',
    },
    cashflowBarOutflow: {
      height: '100%',
      backgroundColor: '#EF4444',
    },
    cashflowLegendRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 8,
    },
    cashflowLegendItem: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    legendDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginRight: 6,
    },
    cashflowLegendText: {
      fontSize: 11,
      fontWeight: '600',
      color: COLORS.textSecondary,
    },
    recapRowsContainer: {
      gap: 2,
    },
    recapRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.divider,
      gap: 12,
    },
    recapRowLabel: {
      fontSize: 12,
      color: COLORS.textSecondary,
      flex: 1,
    },
    recapRowValueWrap: {
      alignItems: 'flex-end',
      flexShrink: 0,
    },
    recapRowValue: {
      fontSize: 12,
      fontWeight: '700',
      textAlign: 'right',
    },
    recapRowSubValue: {
      fontSize: 11,
      color: COLORS.textSecondary,
      fontWeight: '500',
      textAlign: 'right',
      marginTop: 2,
    },
  });
