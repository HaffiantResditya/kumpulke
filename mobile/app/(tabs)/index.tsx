import React, { useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Sparkles, Eye, EyeOff, Moon, Sun } from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../../src/constants/theme';
import { formatRupiah } from '../../src/utils/formatRupiah';
import { useGoalStore, FilterTab } from '../../src/store/useGoalStore';
import { useAuthStore } from '../../src/store/useAuthStore';
import { usePreferenceStore } from '../../src/store/usePreferenceStore';
import { GoalCard } from '../../src/components/GoalCard';
import { ProgressBar } from '../../src/components/ProgressBar';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, initialize } = useAuthStore();
  const { goals, isLoading, activeFilter, setActiveFilter, fetchGoals } = useGoalStore();
  const { hideBalance, toggleHideBalance, darkMode, toggleDarkMode } = usePreferenceStore();
  const { colors, shadows } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    if (!user) {
      initialize();
    }
    fetchGoals().catch(() => {});
  }, [user]);

  const displayName = user?.name || 'Pengguna';

  // Filter calculations
  const totalSaved = goals.reduce((acc, g) => acc + g.currentAmount, 0);
  const totalTarget = goals.reduce((acc, g) => acc + g.targetAmount, 0);
  const totalProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  const activeGoalsCount = goals.filter((g) => g.status === 'active').length;
  const completedGoalsCount = goals.filter((g) => g.status === 'completed').length;

  const filteredGoals = goals.filter((g) => {
    if (activeFilter === 'all') return true;
    return g.status === activeFilter;
  });

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={fetchGoals} colors={[colors.primary]} />
        }
      >
        {/* Header Sapaan */}
        <View style={styles.topBar}>
          <View style={styles.greetingContainer}>
            <Text style={styles.greeting}>
              Halo, {displayName} 👋
            </Text>
            <Text style={styles.subGreeting}>Wujudkan target tabungan impianmu</Text>
          </View>
          <View style={styles.topActions}>
            <TouchableOpacity
              testID="btn-toggle-dark-mode"
              style={[styles.themeBtn, shadows.card]}
              onPress={toggleDarkMode}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={darkMode ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
            >
              {darkMode ? (
                <Sun size={18} color="#FBBF24" />
              ) : (
                <Moon size={18} color={colors.textSecondary} />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.avatarBtn, shadows.card]}
              onPress={() => router.push('/(tabs)/profile')}
              activeOpacity={0.8}
            >
              <Text style={styles.avatarText}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Kartu Ringkasan Utama (Emerald Banner) */}
        <View style={[styles.summaryCard, shadows.cardHover]}>
          <View style={styles.summaryTopRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.summaryLabel}>TOTAL DANA TERKUMPUL</Text>
              <TouchableOpacity
                onPress={toggleHideBalance}
                style={{ marginLeft: 8 }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                {hideBalance ? (
                  <EyeOff size={16} color="#A7F3D0" />
                ) : (
                  <Eye size={16} color="#A7F3D0" />
                )}
              </TouchableOpacity>
            </View>
            <Image
              source={require('../../assets/images/logo.png')}
              style={styles.bannerLogo}
              resizeMode="contain"
            />
          </View>
          <View style={styles.summaryAmountRow}>
            <Text style={styles.summaryCurrent}>
              {hideBalance ? 'Rp ••••••' : formatRupiah(totalSaved)}
            </Text>
            <Text style={styles.summaryTarget}> / {formatRupiah(totalTarget)}</Text>
          </View>

          <View style={styles.progressBarWrapper}>
            <ProgressBar
              percentage={totalProgress}
              height={9}
              fillColor="#FBBF24"
              trackColor="rgba(255, 255, 255, 0.28)"
            />
          </View>

          <View style={styles.statsBadgesRow}>
            <View style={styles.statBadge}>
              <Text style={styles.statBadgeText}>{activeGoalsCount} Target Aktif</Text>
            </View>
            <View style={styles.statBadge}>
              <Text style={styles.statBadgeText}>{completedGoalsCount} Target Selesai</Text>
            </View>
          </View>
        </View>

        {/* Filter Chips */}
        <View style={styles.filterSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            {(['all', 'active', 'completed', 'cancelled'] as FilterTab[]).map((tab) => {
              const labelMap: Record<FilterTab, string> = {
                all: 'Semua',
                active: 'Berjalan',
                completed: 'Tercapai',
                cancelled: 'Batal',
              };
              const isActive = activeFilter === tab;

              return (
                <TouchableOpacity
                  key={tab}
                  testID={`tab-${tab}`}
                  style={[styles.filterChip, isActive && styles.filterChipActive]}
                  onPress={() => setActiveFilter(tab)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                    {labelMap[tab]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Daftar Target */}
        <View style={styles.listSection}>
          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>Daftar Target Impian</Text>
            <Text style={styles.listCount}>{filteredGoals.length} Target</Text>
          </View>

          {isLoading && goals.length === 0 ? (
            <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 24 }} />
          ) : filteredGoals.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Sparkles size={36} color={colors.textSecondary} />
              <Text style={styles.emptyTitle}>Belum Ada Target</Text>
              <Text style={styles.emptySubtitle}>
                Mulai menabung dengan menekan tombol (+) di pojok kanan bawah.
              </Text>
            </View>
          ) : (
            filteredGoals.map((goal, index) => (
              <GoalCard key={goal.id} goal={goal} index={index} />
            ))
          )}
        </View>
      </ScrollView>

      {/* Floating Action Button (+) */}
      <TouchableOpacity
        testID="fab-tambah-target"
        style={[
          styles.fab,
          shadows.cardHover,
          { bottom: Math.max(insets.bottom, 12) + 106 },
        ]}
        onPress={() => router.push('/goals/create')}
        activeOpacity={0.85}
      >
        <Plus size={28} color="#FFFFFF" />
      </TouchableOpacity>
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
      paddingBottom: 190,
    },
    topBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
      gap: 12,
    },
    greetingContainer: {
      flex: 1,
      minWidth: 0,
    },
    greeting: {
      fontSize: 18,
      fontWeight: '800',
      color: COLORS.textPrimary,
      lineHeight: 24,
    },
    subGreeting: {
      fontSize: 12,
      color: COLORS.textSecondary,
      marginTop: 2,
    },
    topActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flexShrink: 0,
    },
    themeBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: COLORS.card,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    avatarBtn: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: COLORS.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: COLORS.primary,
      flexShrink: 0,
    },
    avatarText: {
      fontSize: 16,
      fontWeight: '800',
      color: COLORS.primaryDark,
    },
    summaryCard: {
      backgroundColor: COLORS.heroBannerBg,
      borderRadius: 20,
      padding: 20,
      marginBottom: 20,
    },
    summaryTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    bannerLogo: {
      width: 34,
      height: 34,
      borderRadius: 8,
    },
    summaryLabel: {
      color: '#A7F3D0',
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 0.5,
    },
    summaryAmountRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      marginVertical: 8,
    },
    summaryCurrent: {
      color: '#FFFFFF',
      fontSize: 24,
      fontWeight: '800',
    },
    summaryTarget: {
      color: '#D1FAE5',
      fontSize: 14,
      fontWeight: '600',
    },
    progressBarWrapper: {
      marginVertical: 8,
    },
    statsBadgesRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 6,
    },
    statBadge: {
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
    },
    statBadgeText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '700',
    },
    filterSection: {
      marginBottom: 16,
    },
    filterScroll: {
      gap: 8,
    },
    filterChip: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    filterChipActive: {
      backgroundColor: COLORS.primaryBtn,
      borderColor: COLORS.primaryBtn,
    },
    filterChipText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    filterChipTextActive: {
      color: '#FFFFFF',
    },
    listSection: {
      marginTop: 8,
    },
    listHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    listTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    listCount: {
      fontSize: 12,
      color: COLORS.textSecondary,
      fontWeight: '600',
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 48,
    },
    emptyTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginTop: 12,
    },
    emptySubtitle: {
      fontSize: 12,
      color: COLORS.textSecondary,
      textAlign: 'center',
      marginTop: 4,
      paddingHorizontal: 32,
    },
    fab: {
      position: 'absolute',
      bottom: 118,
      right: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: COLORS.primaryBtn,
      alignItems: 'center',
      justifyContent: 'center',
      elevation: 8,
    },
  });
