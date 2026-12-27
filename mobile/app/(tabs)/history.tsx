import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Search, ArrowDownLeft, ArrowUpRight } from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../../src/constants/theme';
import { formatRupiah } from '../../src/utils/formatRupiah';
import { transactionService } from '../../src/services/transactionService';
import { usePreferenceStore } from '../../src/store/usePreferenceStore';
import { SavingLog } from '../../src/types/transaction';

export default function HistoryScreen() {
  const [logs, setLogs] = useState<SavingLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { hideBalance } = usePreferenceStore();
  const { colors, shadows } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const fetchHistory = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await transactionService.getAllTransactions();
      setLogs(data);
    } catch {
      // Empty or error state handled gracefully
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchHistory();
    }, [fetchHistory])
  );

  const totalTransacted = logs
    .filter((l) => l.type === 'deposit')
    .reduce((acc, l) => acc + l.amount, 0);

  const filteredLogs = logs.filter((l) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (l.goalTitle && l.goalTitle.toLowerCase().includes(q)) ||
      (l.note && l.note.toLowerCase().includes(q))
    );
  });

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={fetchHistory} colors={[colors.primary]} />
        }
      >
        <Text style={styles.pageTitle}>Riwayat Tabungan</Text>
        <Text style={styles.pageSubtitle}>Catatan seluruh aktivitas mutasi setor dan penarikan</Text>

        {/* Search Bar */}
        <View style={styles.searchWrapper}>
          <Search size={18} color={colors.textSecondary} style={{ marginRight: 8 }} />
          <TextInput
            testID="input-history-search"
            style={styles.searchInput}
            placeholder="Cari catatan tabungan atau topik..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Summary Banner */}
        <View style={[styles.banner, shadows.card]}>
          <Text style={styles.bannerLabel}>TOTAL TRANSAKSI MENABUNG</Text>
          <Text style={styles.bannerAmount}>
            {hideBalance ? 'Rp ••••••' : formatRupiah(totalTransacted)}
          </Text>
          <Text style={styles.bannerCount}>{logs.length} Total Catatan Transaksi</Text>
        </View>

        {/* Transaction List */}
        <View style={styles.listSection}>
          <Text style={styles.listHeader}>Aktivitas Transaksi</Text>

          {isLoading && logs.length === 0 ? (
            <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 24 }} />
          ) : filteredLogs.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>Belum ada riwayat transaksi ditemukan.</Text>
            </View>
          ) : (
            filteredLogs.map((log) => {
              const isDeposit = log.type === 'deposit';
              return (
                <View key={log.id} style={[styles.transactionCard, shadows.card]}>
                  <View style={[styles.iconCircle, isDeposit ? styles.circleDeposit : styles.circleWithdraw]}>
                    {isDeposit ? (
                      <ArrowDownLeft size={18} color={colors.primary} />
                    ) : (
                      <ArrowUpRight size={18} color={colors.danger} />
                    )}
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.goalTitle}>{log.goalTitle || 'Target Tabungan'}</Text>
                    <Text style={styles.noteText}>{log.note || (isDeposit ? 'Setoran Tabungan' : 'Penarikan Dana')}</Text>
                    <Text style={styles.dateText}>
                      {new Date(log.createdAt).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                  <Text style={[styles.amountText, isDeposit ? styles.depositText : styles.withdrawText]}>
                    {isDeposit ? '+' : '-'} {hideBalance ? 'Rp ••••••' : formatRupiah(log.amount)}
                  </Text>
                </View>
              );
            })
          )}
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
    searchWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      borderRadius: 14,
      paddingHorizontal: 14,
      height: 46,
      marginBottom: 16,
    },
    searchInput: {
      flex: 1,
      fontSize: 13,
      color: COLORS.textPrimary,
    },
    banner: {
      backgroundColor: COLORS.primarySoft,
      borderWidth: 1,
      borderColor: COLORS.primaryTint,
      borderRadius: 16,
      padding: 16,
      marginBottom: 20,
    },
    bannerLabel: {
      fontSize: 10,
      fontWeight: '800',
      color: COLORS.primaryDark,
      letterSpacing: 0.5,
    },
    bannerAmount: {
      fontSize: 22,
      fontWeight: '800',
      color: COLORS.primaryDark,
      marginVertical: 4,
    },
    bannerCount: {
      fontSize: 11,
      color: COLORS.textSecondary,
      fontWeight: '500',
    },
    listSection: {
      marginTop: 4,
    },
    listHeader: {
      fontSize: 15,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginBottom: 12,
    },
    transactionCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.card,
      borderRadius: 14,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    iconCircle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    circleDeposit: {
      backgroundColor: COLORS.primarySoft,
    },
    circleWithdraw: {
      backgroundColor: COLORS.dangerBg,
    },
    cardInfo: {
      flex: 1,
    },
    goalTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    noteText: {
      fontSize: 12,
      color: COLORS.textSecondary,
      marginTop: 1,
    },
    dateText: {
      fontSize: 10,
      color: COLORS.textMuted,
      marginTop: 3,
    },
    amountText: {
      fontSize: 14,
      fontWeight: '800',
    },
    depositText: {
      color: COLORS.primary,
    },
    withdrawText: {
      color: COLORS.danger,
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: 36,
    },
    emptyText: {
      fontSize: 13,
      color: COLORS.textSecondary,
    },
  });

