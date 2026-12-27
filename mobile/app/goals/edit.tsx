import React, { useState, useEffect, useMemo } from 'react';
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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ThemeColors, useAppTheme } from '../../src/constants/theme';
import { CATEGORIES } from '../../src/constants/categories';
import { GoalCategory } from '../../src/types/goal';
import { goalService } from '../../src/services/goalService';
import { useGoalStore } from '../../src/store/useGoalStore';
import { formatRupiah, cleanCurrencyInput } from '../../src/utils/formatRupiah';
import { DatePickerField } from '../../src/components/DatePickerField';
import { ImagePickerField } from '../../src/components/ImagePickerField';
import { storageService, resolveImageExtension } from '../../src/services/storageService';
import { safeGoBack } from '../../src/utils/navigation';

export default function EditGoalScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { updateGoalInState } = useGoalStore();

  const [title, setTitle] = useState('');
  const [nominalStr, setNominalStr] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Gadget');
  const [targetDate, setTargetDate] = useState('');
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [selectedImageBase64, setSelectedImageBase64] = useState<string | null>(null);
  const [selectedImageExt, setSelectedImageExt] = useState<string>('jpg');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    if (id) {
      goalService.getGoalById(id).then((goal) => {
        if (goal) {
          setTitle(goal.title);
          setNominalStr(goal.targetAmount.toString());
          setCategory(goal.category);
          setTargetDate(goal.targetDate || '');
          if (goal.imageUrl) {
            setSelectedImageUri(goal.imageUrl);
          }
        }
        setIsFetching(false);
      }).catch(() => setIsFetching(false));
    }
  }, [id]);

  const parsedAmount = cleanCurrencyInput(nominalStr);

  const handleUpdate = async () => {
    setErrorMessage(null);
    if (!title.trim() || parsedAmount <= 0) {
      const msg = 'Nama dan nominal target harus valid.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Perhatian', msg);
      return;
    }

    try {
      setIsLoading(true);
      let finalImageUrl = selectedImageUri;

      if (selectedImageBase64 || (selectedImageUri && !selectedImageUri.startsWith('http'))) {
        finalImageUrl = await storageService.uploadGoalImage(
          selectedImageBase64 || selectedImageUri!,
          selectedImageExt
        );
      }

      const updated = await goalService.updateGoal(id as string, {
        title: title.trim(),
        targetAmount: parsedAmount,
        category,
        targetDate: targetDate || null,
        imageUrl: finalImageUrl,
      });

      updateGoalInState(updated);
      const fallbackRoute = id ? `/goals/${id}` : '/(tabs)';
      if (Platform.OS === 'web') {
        safeGoBack(router, fallbackRoute);
      } else {
        Alert.alert('Sukses', 'Target berhasil diperbarui!', [
          { text: 'OK', onPress: () => safeGoBack(router, fallbackRoute) },
        ]);
      }
    } catch (err: any) {
      const msg = err?.message || 'Terjadi kesalahan saat memperbarui target.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Gagal Mengubah', msg);
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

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

        {/* Upload/Ganti Foto Target Impian */}
        <ImagePickerField
          imageUrl={selectedImageUri}
          onImageSelected={(uri, base64, mimeType, fileName) => {
            setSelectedImageUri(uri);
            setSelectedImageBase64(base64 || null);
            setSelectedImageExt(resolveImageExtension(uri, base64, mimeType, fileName));
          }}
        />

        <Text style={styles.fieldLabel}>Nama Target</Text>
        <TextInput
          style={styles.textInput}
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.fieldLabel}>Nominal Target</Text>
        <View style={styles.amountInputWrapper}>
          <Text style={styles.currencyPrefix}>Rp</Text>
          <TextInput
            style={styles.amountInput}
            keyboardType="numeric"
            value={nominalStr ? formatRupiah(parsedAmount).replace('Rp ', '') : ''}
            onChangeText={setNominalStr}
          />
        </View>

        <Text style={styles.fieldLabel}>Pilihan Kategori</Text>
        <View style={styles.categoryChipsGrid}>
          {CATEGORIES.map((cat) => {
            const isSelected = category === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.categoryChip, isSelected && styles.categoryChipSelected]}
                onPress={() => setCategory(cat.id)}
              >
                <Text style={[styles.categoryChipText, isSelected && styles.categoryChipTextSelected]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <DatePickerField
          label="Tanggal Target Pencapaian"
          value={targetDate}
          onChange={setTargetDate}
        />

        <TouchableOpacity
          style={styles.saveBtn}
          onPress={handleUpdate}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveBtnText}>Simpan Perubahan</Text>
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

