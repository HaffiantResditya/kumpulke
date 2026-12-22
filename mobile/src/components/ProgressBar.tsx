import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ThemeColors, useAppTheme } from '../constants/theme';

interface ProgressBarProps {
  percentage: number;
  height?: number;
  showLabel?: boolean;
  fillColor?: string;
  trackColor?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percentage,
  height = 8,
  showLabel = false,
  fillColor = '#F59E0B',
  trackColor,
}) => {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const clamped = Math.min(100, Math.max(0, percentage));
  const visualWidth = clamped > 0 ? Math.max(clamped, 3) : 0;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.track,
          { height, backgroundColor: trackColor ?? colors.progressTrack },
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${visualWidth}%`,
              backgroundColor: clamped >= 100 ? colors.primaryLight : fillColor,
            },
          ]}
        />
      </View>
      {showLabel && (
        <Text style={styles.label}>{clamped.toFixed(0)}%</Text>
      )}
    </View>
  );
};

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    container: {
      width: '100%',
    },
    track: {
      width: '100%',
      backgroundColor: COLORS.progressTrack,
      borderRadius: 999,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      borderRadius: 999,
    },
    label: {
      fontSize: 12,
      fontWeight: '600',
      color: COLORS.textSecondary,
      marginTop: 4,
      textAlign: 'right',
    },
  });

