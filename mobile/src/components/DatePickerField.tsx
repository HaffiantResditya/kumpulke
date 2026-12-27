import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
} from 'react-native';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../constants/theme';

interface DatePickerFieldProps {
  label?: string;
  value: string; // YYYY-MM-DD
  onChange: (date: string) => void;
}

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const DatePickerField: React.FC<DatePickerFieldProps> = ({
  label = 'Tanggal Target (Deadline)',
  value,
  onChange,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // Initialize view month & year based on current value or today
  const initialDate = value ? new Date(value) : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth()); // 0-11

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Quick preset buttons (+1 Bln, +3 Bln, +6 Bln, +1 Thn)
  const handleQuickPreset = (monthsToAdd: number) => {
    const target = new Date();
    target.setMonth(target.getMonth() + monthsToAdd);
    const y = target.getFullYear();
    const m = String(target.getMonth() + 1).padStart(2, '0');
    const d = String(target.getDate()).padStart(2, '0');
    onChange(`${y}-${m}-${d}`);
    setViewYear(target.getFullYear());
    setViewMonth(target.getMonth());
    setModalVisible(false);
  };

  const handleSelectDay = (day: number) => {
    const m = String(viewMonth + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    onChange(`${viewYear}-${m}-${d}`);
    setModalVisible(false);
  };

  // Build calendar matrix
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay(); // 0 is Sunday

  const displayFormattedDate = () => {
    if (!value) return '';
    try {
      const [y, m, d] = value.split('-').map(Number);
      if (!y || !m || !d) return value;
      return `${d} ${MONTH_NAMES[m - 1]} ${y}`;
    } catch {
      return value;
    }
  };

  return (
    <View style={styles.container}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}

      <TouchableOpacity
        testID="btn-pick-target-date"
        style={styles.fieldWrapper}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.7}
      >
        <CalendarIcon size={18} color={colors.primary} style={{ marginRight: 10 }} />
        <Text style={[styles.fieldValue, !value && styles.fieldPlaceholder]}>
          {value ? displayFormattedDate() : 'Pilih tanggal target pencapaian...'}
        </Text>
      </TouchableOpacity>

      {/* Modal Kalender */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.calendarCard}>
            {/* Header Modal */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pilih Tanggal Target</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                <X size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Quick Presets */}
            <View style={styles.presetsRow}>
              {[
                { label: '+1 Bln', months: 1 },
                { label: '+3 Bln', months: 3 },
                { label: '+6 Bln', months: 6 },
                { label: '+1 Thn', months: 12 },
              ].map((preset) => (
                <TouchableOpacity
                  key={preset.label}
                  style={styles.presetChip}
                  onPress={() => handleQuickPreset(preset.months)}
                >
                  <Text style={styles.presetChipText}>{preset.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Month / Year Navigator */}
            <View style={styles.monthNavRow}>
              <TouchableOpacity onPress={handlePrevMonth} style={styles.navArrowBtn}>
                <ChevronLeft size={20} color={colors.textPrimary} />
              </TouchableOpacity>
              <Text style={styles.monthNavTitle}>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </Text>
              <TouchableOpacity onPress={handleNextMonth} style={styles.navArrowBtn}>
                <ChevronRight size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* Day of Week Headers */}
            <View style={styles.daysHeaderRow}>
              {DAY_NAMES.map((d) => (
                <Text key={d} style={styles.dayHeaderCell}>{d}</Text>
              ))}
            </View>

            {/* Calendar Grid */}
            <View style={styles.gridContainer}>
              {/* Empty leading cells */}
              {Array.from({ length: firstDayIndex }).map((_, i) => (
                <View key={`empty-${i}`} style={styles.dayCell} />
              ))}

              {/* Month Days */}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const dayNum = i + 1;
                const cellDate = new Date(viewYear, viewMonth, dayNum);
                cellDate.setHours(0, 0, 0, 0);

                const isPast = cellDate < today;
                const formattedCell = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                const isSelected = value === formattedCell;

                return (
                  <TouchableOpacity
                    key={`day-${dayNum}`}
                    disabled={isPast}
                    style={[
                      styles.dayCell,
                      isSelected && styles.dayCellSelected,
                    ]}
                    onPress={() => handleSelectDay(dayNum)}
                  >
                    <Text
                      style={[
                        styles.dayCellText,
                        isPast && styles.dayCellPastText,
                        isSelected && styles.dayCellSelectedText,
                      ]}
                    >
                      {dayNum}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Footer Clear Date Action */}
            <View style={styles.footerRow}>
              <TouchableOpacity
                style={styles.clearBtn}
                onPress={() => {
                  onChange('');
                  setModalVisible(false);
                }}
              >
                <Text style={styles.clearBtnText}>Hapus Tenggat (Fleksibel)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    container: {
      marginBottom: 16,
    },
    fieldLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginBottom: 8,
    },
    fieldWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.inputBorder,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 13,
      backgroundColor: COLORS.inputBg,
    },
    fieldValue: {
      fontSize: 14,
      color: COLORS.textPrimary,
      fontWeight: '600',
    },
    fieldPlaceholder: {
      color: COLORS.textMuted,
      fontWeight: '400',
    },
    overlay: {
      flex: 1,
      backgroundColor: COLORS.overlayBg,
      justifyContent: 'flex-end',
    },
    calendarCard: {
      backgroundColor: COLORS.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 20,
      paddingBottom: 36,
      borderTopWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    modalTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    closeBtn: {
      padding: 6,
      backgroundColor: COLORS.chipBg,
      borderRadius: 999,
    },
    presetsRow: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 16,
    },
    presetChip: {
      flex: 1,
      paddingVertical: 8,
      backgroundColor: COLORS.primarySoft,
      borderRadius: 10,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.primaryTint,
    },
    presetChipText: {
      color: COLORS.primaryDark,
      fontSize: 12,
      fontWeight: '700',
    },
    monthNavRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
      paddingHorizontal: 6,
    },
    navArrowBtn: {
      padding: 6,
      backgroundColor: COLORS.chipBg,
      borderRadius: 8,
    },
    monthNavTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    daysHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginBottom: 8,
    },
    dayHeaderCell: {
      width: 38,
      textAlign: 'center',
      fontSize: 11,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    gridContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    dayCell: {
      width: '14.28%',
      height: 42,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 21,
      marginVertical: 2,
    },
    dayCellSelected: {
      backgroundColor: COLORS.primaryBtn,
    },
    dayCellText: {
      fontSize: 13,
      fontWeight: '600',
      color: COLORS.textPrimary,
    },
    dayCellPastText: {
      color: COLORS.isDark ? '#475569' : '#CBD5E1',
    },
    dayCellSelectedText: {
      color: '#FFFFFF',
      fontWeight: '800',
    },
    footerRow: {
      marginTop: 16,
      alignItems: 'center',
    },
    clearBtn: {
      paddingVertical: 8,
      paddingHorizontal: 16,
    },
    clearBtnText: {
      fontSize: 12,
      color: COLORS.textMuted,
      fontWeight: '600',
    },
  });

