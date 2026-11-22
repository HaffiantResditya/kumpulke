import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { COLORS } from '../../src/constants/theme';
import { CATEGORIES } from '../../src/constants/categories';
import { GoalCategory } from '../../src/types/goal';
import { goalService } from '../../src/services/goalService';
import { useGoalStore } from '../../src/store/useGoalStore';
import { formatRupiah, cleanCurrencyInput } from '../../src/utils/formatRupiah';
import { DatePickerField } from '../../src/components/DatePickerField';
import { ImagePickerField } from '../../src/components/ImagePickerField';
import { storageService } from '../../src/services/storageService';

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
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);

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
    if (!title.trim() || parsedAmount <= 0) {
      Alert.alert('Perhatian', 'Nama dan nominal target harus valid.');
      return;
    }

    try {
      setIsLoading(true);
      let finalImageUrl = selectedImageUri;

      if (selectedImageBase64) {
        const ext = selectedImageUri ? (selectedImageUri.split('.').pop() || 'jpg') : 'jpg';
        finalImageUrl = await storageService.uploadGoalImage(selectedImageBase64, ext);
      }

      const updated = await goalService.updateGoal(id as string, {
        title: title.trim(),
        targetAmount: parsedAmount,
        category,
        targetDate: targetDate || null,
        imageUrl: finalImageUrl,
      });

      updateGoalInState(updated);
      Alert.alert('Sukses', 'Target berhasil diperbarui!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert('Gagal Mengubah', err.message || 'Terjadi kesalahan.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Upload/Ganti Foto Target Impian */}
        <ImagePickerField
          imageUrl={selectedImageUri}
          onImageSelected={(uri, base64) => {
            setSelectedImageUri(uri);
            setSelectedImageBase64(base64 || null);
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    backgroundColor: '#F8FAFC',
    marginBottom: 16,
  },
  amountInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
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
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  categoryChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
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
    backgroundColor: COLORS.primary,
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

