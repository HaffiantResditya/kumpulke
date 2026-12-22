import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Image as RNImage } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { Gamepad2, Car, Plane, ShieldAlert, Laptop, Sparkles, ChevronRight } from 'lucide-react-native';
import { Goal } from '../types/goal';
import { ThemeColors, useAppTheme } from '../constants/theme';
import { formatRupiah } from '../utils/formatRupiah';
import { calculateSavingEstimate } from '../utils/savingEstimator';
import { usePreferenceStore } from '../store/usePreferenceStore';
import { ProgressBar } from './ProgressBar';

interface GoalCardProps {
  goal: Goal;
  index: number;
}

const CategoryIconMap: Record<string, any> = {
  Gadget: Gamepad2,
  Otomotif: Car,
  Liburan: Plane,
  'Dana Darurat': ShieldAlert,
  Elektronik: Laptop,
  Lainnya: Sparkles,
};

export const GoalCard: React.FC<GoalCardProps> = ({ goal, index }) => {
  const router = useRouter();
  const [imageError, setImageError] = useState(false);
  const { hideBalance } = usePreferenceStore();
  const { colors, shadows } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    setImageError(false);
  }, [goal.imageUrl]);

  const IconComponent = CategoryIconMap[goal.category] || Sparkles;
  const estimate = calculateSavingEstimate(
    goal.targetAmount,
    goal.currentAmount,
    goal.targetDate,
    goal.status
  );

  const showImage = Boolean(goal.imageUrl && !imageError);

  return (
    <TouchableOpacity
      testID={`card-goal-${index}`}
      style={[styles.card, shadows.card]}
      onPress={() => router.push(`/goals/${goal.id}`)}
      activeOpacity={0.85}
    >
      <View style={styles.header}>
        <View style={styles.iconAndTitle}>
          {showImage ? (
            Platform.OS === 'web' ? (
              <RNImage
                source={{ uri: goal.imageUrl! }}
                style={styles.thumbnail}
                resizeMode="cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <ExpoImage
                source={{ uri: goal.imageUrl! }}
                style={styles.thumbnail}
                contentFit="cover"
                transition={200}
                onError={() => setImageError(true)}
              />
            )
          ) : (
            <View style={styles.iconWrapper}>
              <IconComponent size={22} color={colors.primary} />
            </View>
          )}
          <View style={styles.titleWrapper}>
            <Text style={styles.title} numberOfLines={1}>{goal.title}</Text>
            <Text style={styles.categoryBadge}>{goal.category}</Text>
          </View>
        </View>
        <View style={styles.percentageWrapper}>
          <Text style={styles.percentageText}>{estimate.percentage}%</Text>
          {goal.status === 'completed' ? (
            <Text style={styles.badgeSuccess}>TERCAPAI</Text>
          ) : goal.status === 'cancelled' ? (
            <Text style={styles.badgeCancelled}>DIBATALKAN</Text>
          ) : estimate.isOverdue ? (
            <Text style={styles.badgeWarning}>MELEWATI TENGGAT</Text>
          ) : (
            <Text style={styles.badgeActive}>BERJALAN</Text>
          )}
        </View>
      </View>

      <View style={styles.amountsRow}>
        <Text style={styles.currentAmount}>
          {hideBalance ? 'Rp ••••••' : formatRupiah(goal.currentAmount)}
        </Text>
        <Text style={styles.targetAmount}> / {formatRupiah(goal.targetAmount)}</Text>
      </View>

      <ProgressBar percentage={estimate.percentage} height={7} />

      <View style={styles.footerRow}>
        {goal.status === 'completed' ? (
          <Text style={styles.footerSuccess}>
            {goal.completedAt
              ? `Tercapai • ${new Date(goal.completedAt).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}`
              : 'Target telah tercapai 🎉'}
          </Text>
        ) : goal.status === 'cancelled' ? (
          <Text style={styles.footerInfo}>Target dibatalkan</Text>
        ) : estimate.isOverdue ? (
          <Text style={styles.footerWarning}>Target telah melewati tenggat</Text>
        ) : estimate.daysRemaining === 0 ? (
          <Text style={styles.footerWarning}>Tenggat hari ini</Text>
        ) : estimate.daysRemaining !== null && estimate.daysRemaining > 0 ? (
          <Text style={styles.footerInfo}>Sisa {estimate.daysRemaining} hari lagi</Text>
        ) : (
          <Text style={styles.footerInfo}>Fleksibel tanpa tenggat</Text>
        )}
        <View style={styles.detailLink}>
          <Text style={styles.detailText}>Lihat Detail</Text>
          <ChevronRight size={14} color={colors.primary} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: COLORS.card,
      borderRadius: 16,
      padding: 16,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 12,
    },
    iconAndTitle: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      marginRight: 8,
    },
    thumbnail: {
      width: 52,
      height: 52,
      borderRadius: 14,
      marginRight: 12,
      backgroundColor: COLORS.divider,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    iconWrapper: {
      width: 52,
      height: 52,
      borderRadius: 14,
      backgroundColor: COLORS.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    titleWrapper: {
      flex: 1,
    },
    title: {
      fontSize: 15,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    categoryBadge: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 2,
    },
    percentageWrapper: {
      alignItems: 'flex-end',
    },
    percentageText: {
      fontSize: 15,
      fontWeight: '800',
      color: COLORS.primary,
    },
    badgeSuccess: {
      fontSize: 10,
      fontWeight: '800',
      color: COLORS.primary,
      backgroundColor: COLORS.successBg,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
      marginTop: 2,
    },
    badgeWarning: {
      fontSize: 9,
      fontWeight: '800',
      color: COLORS.warning,
      backgroundColor: COLORS.warningBg,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
      marginTop: 2,
    },
    badgeActive: {
      fontSize: 10,
      fontWeight: '700',
      color: COLORS.textSecondary,
      marginTop: 2,
    },
    badgeCancelled: {
      fontSize: 9,
      fontWeight: '800',
      color: COLORS.textSecondary,
      backgroundColor: COLORS.chipBg,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
      marginTop: 2,
    },
    amountsRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      marginBottom: 8,
    },
    currentAmount: {
      fontSize: 16,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    targetAmount: {
      fontSize: 13,
      color: COLORS.textSecondary,
      fontWeight: '500',
    },
    footerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 10,
    },
    footerInfo: {
      fontSize: 11,
      color: COLORS.textSecondary,
    },
    footerWarning: {
      fontSize: 11,
      color: COLORS.warning,
      fontWeight: '600',
    },
    footerSuccess: {
      fontSize: 11,
      color: COLORS.primary,
      fontWeight: '700',
    },
    detailLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    detailText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.primary,
    },
  });

