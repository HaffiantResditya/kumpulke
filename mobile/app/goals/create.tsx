import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../../src/constants/theme';
import { CATEGORIES } from '../../src/constants/categories';
import { GoalCategory } from '../../src/types/goal';
import { goalService } from '../../src/services/goalService';
import { storageService, resolveImageExtension } from '../../src/services/storageService';
import { useGoalStore } from '../../src/store/useGoalStore';
import { formatRupiah, cleanCurrencyInput } from '../../src/utils/formatRupiah';
import { calculateSavingEstimate } from '../../src/utils/savingEstimator';
import { ImagePickerField } from '../../src/components/ImagePickerField';
import { DatePickerField } from '../../src/components/DatePickerField';
import { safeGoBack } from '../../src/utils/navigation';

function getDefaultTargetDate(): string {
  const date = new Date();
  date.setMonth(date.getMonth() + 3);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function CreateGoalScreen() {
  const router = useRouter();
  const { addGoal } = useGoalStore();

  const [title, setTitle] = useState('');
  const [nominalStr, setNominalStr] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Gadget');
  const [targetDate, setTargetDate] = useState(getDefaultTargetDate);
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [selectedImageBase64, setSelectedImageBase64] = useState<string | null>(null);
  const [selectedImageExt, setSelectedImageExt] = useState<string>('jpg');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const parsedAmount = cleanCurrencyInput(nominalStr);
  const savingEstimate = useMemo(
    () => calculateSavingEstimate(parsedAmount, 0, targetDate || null, 'active'),
    [parsedAmount, targetDate]
  );

  const handleSave = async () => {
    setErrorMessage(null);
    if (!title.trim()) {
      const msg = 'Nama target wajib diisi (contoh: PlayStation 5).';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Perhatian', msg);
      return;
    }

    if (parsedAmount <= 0) {
      const msg = 'Nominal target harus lebih besar dari Rp 0.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Perhatian', msg);
      return;
    }

    try {
      setIsLoading(true);
      let uploadedImageUrl: string | null = null;

      if (selectedImageBase64 || selectedImageUri) {
        uploadedImageUrl = await storageService.uploadGoalImage(
          selectedImageBase64 || selectedImageUri!,
          selectedImageExt
        );
      }

      const newGoal = await goalService.createGoal({
        title: title.trim(),
        targetAmount: parsedAmount,
        category,
        targetDate: targetDate ? targetDate : null,
        imageUrl: uploadedImageUrl,
      });

      addGoal(newGoal);
      if (Platform.OS === 'web') {
        safeGoBack(router);
      } else {
        Alert.alert('Sukses', 'Target tabungan impian Anda berhasil dibuat!', [
          { text: 'OK', onPress: () => safeGoBack(router) },
        ]);
      }
    } catch (err: any) {
      const msg = err?.message || 'Terjadi kesalahan saat menyimpan target.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Gagal Menyimpan', msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {errorMessage ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* Upload Foto Target Impian */}
        <ImagePickerField
          imageUrl={selectedImageUri}
          onImageSelected={(uri, base64, mimeType, fileName) => {
            setSelectedImageUri(uri);
            setSelectedImageBase64(base64 || null);
            setSelectedImageExt(resolveImageExtension(uri, base64, mimeType, fileName));
          }}
        />

        {/* Nama Target */}
        <Text style={styles.fieldLabel}>Nama Target</Text>
        <TextInput
          testID="input-goal-title"
          style={styles.textInput}
          placeholder="Contoh: PlayStation 5 Disc Edition"
          placeholderTextColor={colors.textMuted}
          value={title}
          onChangeText={setTitle}
        />

        {/* Nominal Target */}
        <Text style={styles.fieldLabel}>Nominal Target</Text>
        <View style={styles.amountInputWrapper}>
          <Text style={styles.currencyPrefix}>Rp</Text>
          <TextInput
            testID="input-goal-target"
            style={styles.amountInput}
            keyboardType="numeric"
            value={nominalStr ? formatRupiah(parsedAmount).replace('Rp ', '') : ''}
            onChangeText={setNominalStr}
            placeholder="Contoh: 5.000.000"
            placeholderTextColor={colors.textMuted}
          />
        </View>

        {/* Pilihan Kategori */}
        <Text style={styles.fieldLabel}>Pilihan Kategori</Text>
        <View style={styles.categoryChipsGrid}>
          {CATEGORIES.map((cat) => {
            const isSelected = category === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                testID={`chip-category-${cat.id.toLowerCase()}`}
                style={[
                  styles.categoryChip,
                  isSelected && styles.categoryChipSelected,
                ]}
                onPress={() => setCategory(cat.id)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    isSelected && styles.categoryChipTextSelected,
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Tanggal Target (Deadline) */}
        <DatePickerField
          label="Tanggal Target Pencapaian"
          value={targetDate}
          onChange={setTargetDate}
        />

        {/* Rekomendasi Rutin */}
        <View style={styles.recommendationCard}>
          <Sparkles size={20} color={colors.primary} style={{ marginRight: 10 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.recTitle}>Rekomendasi Tabungan Rutin</Text>
            <Text style={styles.recSubtitle}>
              {parsedAmount <= 0
                ? 'Masukkan nominal target untuk melihat saran tabungan rutin Anda.'
                : !targetDate
                ? 'Target fleksibel tanpa tenggat. Anda bisa menabung secara bertahap sesuai kemampuan!'
                : savingEstimate.monthlyRecommendation && savingEstimate.dailyRecommendation
                ? `Dengan menyisihkan sekitar ${formatRupiah(savingEstimate.monthlyRecommendation)}/bulan (${formatRupiah(savingEstimate.dailyRecommendation)}/hari), target ini akan tercapai tepat waktu!`
                : `Dengan menyisihkan sekitar ${formatRupiah(Math.ceil(parsedAmount / 10))}/bulan, target ini akan tercapai secara bertahap!`}
            </Text>
          </View>
        </View>

        {/* Tombol Simpan */}
        <TouchableOpacity
          testID="btn-save-goal"
          style={styles.saveBtn}
          onPress={handleSave}
          disabled={isLoading}
          activeOpacity={0.85}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveBtnText}>Simpan Target Tabungan</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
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
    errorBanner: {
      backgroundColor: COLORS.dangerBg,
      borderColor: COLORS.dangerBorder,
      borderWidth: 1,
      borderRadius: 12,
      padding: 12,
      marginBottom: 16,
    },
    errorBannerText: {
      color: COLORS.danger,
      fontSize: 12,
      fontWeight: '600',
      lineHeight: 18,
    },
    fieldLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginBottom: 8,
    },
    textInput: {
      borderWidth: 1,
      borderColor: COLORS.inputBorder,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 14,
      color: COLORS.textPrimary,
      backgroundColor: COLORS.inputBg,
      marginBottom: 16,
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
      marginBottom: 16,
    },
    currencyPrefix: {
      fontSize: 18,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginRight: 6,
    },
    amountInput: {
      flex: 1,
      fontSize: 18,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    categoryChipsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 16,
    },
    categoryChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 12,
      backgroundColor: COLORS.chipBg,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    categoryChipSelected: {
      backgroundColor: COLORS.primaryBtn,
      borderColor: COLORS.primaryBtn,
    },
    categoryChipText: {
      fontSize: 12,
      fontWeight: '600',
      color: COLORS.textSecondary,
    },
    categoryChipTextSelected: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    recommendationCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.primarySoft,
      borderWidth: 1,
      borderColor: COLORS.primaryTint,
      borderRadius: 16,
      padding: 14,
      marginVertical: 12,
    },
    recTitle: {
      fontSize: 12,
      fontWeight: '800',
      color: COLORS.primaryDark,
    },
    recSubtitle: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 2,
      lineHeight: 16,
    },
    saveBtn: {
      backgroundColor: COLORS.primaryBtn,
      borderRadius: 14,
      paddingVertical: 14,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 14,
    },
    saveBtnText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '700',
    },
  });

