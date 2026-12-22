import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ThemeColors, useAppTheme } from '../constants/theme';

interface QuickChipsProps {
  onSelect: (amount: number) => void;
}

const CHIP_VALUES = [
  { label: '+50rb', value: 50000, testID: 'chip-quick-50k' },
  { label: '+100rb', value: 100000, testID: 'chip-quick-100k' },
  { label: '+500rb', value: 500000, testID: 'chip-quick-500k' },
  { label: '+1jt', value: 1000000, testID: 'chip-quick-1m' },
];

export const QuickChips: React.FC<QuickChipsProps> = ({ onSelect }) => {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      {CHIP_VALUES.map((chip) => (
        <TouchableOpacity
          key={chip.value}
          testID={chip.testID}
          style={styles.chip}
          onPress={() => onSelect(chip.value)}
          activeOpacity={0.7}
        >
          <Text style={styles.chipText}>{chip.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginVertical: 12,
      gap: 8,
    },
    chip: {
      flex: 1,
      paddingVertical: 10,
      backgroundColor: COLORS.primarySoft,
      borderWidth: 1,
      borderColor: COLORS.primaryTint,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipText: {
      color: COLORS.primaryDark,
      fontSize: 13,
      fontWeight: '700',
    },
  });

