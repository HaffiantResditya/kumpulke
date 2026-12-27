import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
} from 'react-native';
import { X } from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../constants/theme';
import { TransactionType } from '../types/transaction';
import { formatRupiah, cleanCurrencyInput } from '../utils/formatRupiah';
import { QuickChips } from './QuickChips';

interface SavingModalProps {
  visible: boolean;
  type: TransactionType;
  goalTitle: string;
  currentAmount: number;
  onClose: () => void;
  onSubmit: (amount: number, note?: string) => Promise<void>;
}

export const SavingModal: React.FC<SavingModalProps> = ({
  visible,
  type,
  goalTitle,
  currentAmount,
  onClose,
  onSubmit,
}) => {
  const [nominalStr, setNominalStr] = useState<string>('500000');
  const [note, setNote] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const isDeposit = type === 'deposit';

  const handleQuickAdd = (chipAmount: number) => {
    const currentVal = cleanCurrencyInput(nominalStr);
    const newVal = currentVal + chipAmount;
    setNominalStr(newVal.toString());
  };

  const handleSave = async () => {
    const amount = cleanCurrencyInput(nominalStr);
    if (amount <= 0) {
      Alert.alert('Perhatian', 'Nominal harus lebih besar dari Rp 0.');
      return;
    }

    if (!isDeposit && amount > currentAmount) {
      Alert.alert(
        'Saldo Tidak Cukup',
        `Saldo saat ini hanya ${formatRupiah(currentAmount)}. Anda tidak dapat menarik melebihi saldo.`
      );
      return;
    }

    try {
      setIsLoading(true);
      await onSubmit(amount, note.trim() || undefined);
      setNote('');
      onClose();
    } catch (err: any) {
      Alert.alert('Gagal Menyimpan', err.message || 'Terjadi kesalahan.');
    } finally {
      setIsLoading(false);
    }
  };

  const parsedAmount = cleanCurrencyInput(nominalStr);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
        <View style={styles.sheetContainer}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>
                {isDeposit ? 'Catat Tabungan' : 'Tarik Tabungan'}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>{goalTitle}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={styles.inputLabel}>
            {isDeposit ? 'Nominal Setoran' : 'Nominal Penarikan'}
          </Text>
          <View style={styles.amountInputWrapper}>
            <Text style={styles.currencyPrefix}>Rp</Text>
            <TextInput
              testID="input-saving-amount"
              style={styles.amountInput}
              keyboardType="numeric"
              value={nominalStr ? formatRupiah(parsedAmount).replace('Rp ', '') : ''}
              onChangeText={(text) => setNominalStr(text)}
              placeholder="0"
              placeholderTextColor={colors.textMuted}
            />
          </View>

          {isDeposit && <QuickChips onSelect={handleQuickAdd} />}

          <Text style={styles.inputLabel}>Catatan (Opsional)</Text>
          <TextInput
            testID="input-saving-note"
            style={styles.noteInput}
            value={note}
            onChangeText={setNote}
            placeholder={isDeposit ? "Contoh: Sisihkan gaji bulanan" : "Contoh: Keperluan mendadak"}
            placeholderTextColor={colors.textMuted}
          />

          <TouchableOpacity
            testID="btn-submit-saving"
            style={[
              styles.submitBtn,
              { backgroundColor: isDeposit ? colors.primaryBtn : colors.dangerBtn },
            ]}
            onPress={handleSave}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitBtnText}>
                {isDeposit ? 'Simpan Tabungan' : 'Konfirmasi Tarik Dana'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: COLORS.overlayBg,
      justifyContent: 'flex-end',
    },
    sheetContainer: {
      backgroundColor: COLORS.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 24,
      paddingBottom: 36,
      borderTopWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
    },
    title: {
      fontSize: 18,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    subtitle: {
      fontSize: 13,
      color: COLORS.textSecondary,
      marginTop: 2,
    },
    closeBtn: {
      padding: 6,
      borderRadius: 999,
      backgroundColor: COLORS.chipBg,
    },
    inputLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: COLORS.textPrimary,
      marginBottom: 8,
    },
    amountInputWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1.5,
      borderColor: COLORS.inputBorder,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: COLORS.inputBg,
      marginBottom: 8,
    },
    currencyPrefix: {
      fontSize: 20,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginRight: 6,
    },
    amountInput: {
      flex: 1,
      fontSize: 22,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    noteInput: {
      borderWidth: 1,
      borderColor: COLORS.inputBorder,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 14,
      color: COLORS.textPrimary,
      backgroundColor: COLORS.inputBg,
      marginBottom: 20,
    },
    submitBtn: {
      paddingVertical: 14,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    submitBtnText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '700',
    },
  });

