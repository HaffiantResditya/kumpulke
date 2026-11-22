import React, { useState } from 'react';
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
import { useRouter } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { COLORS } from '../../src/constants/theme';
import { CATEGORIES } from '../../src/constants/categories';
import { GoalCategory } from '../../src/types/goal';
import { goalService } from '../../src/services/goalService';
import { storageService } from '../../src/services/storageService';
import { useGoalStore } from '../../src/store/useGoalStore';
import { formatRupiah, cleanCurrencyInput } from '../../src/utils/formatRupiah';
import { ImagePickerField } from '../../src/components/ImagePickerField';
import { DatePickerField } from '../../src/components/DatePickerField';

export default function CreateGoalScreen() {
  const router = useRouter();
  const { addGoal } = useGoalStore();

  const [title, setTitle] = useState('');
  const [nominalStr, setNominalStr] = useState('20000000');
  const [category, setCategory] = useState<GoalCategory>('Gadget');
  const [targetDate, setTargetDate] = useState('2026-11-23');
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [selectedImageBase64, setSelectedImageBase64] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const parsedAmount = cleanCurrencyInput(nominalStr);

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Perhatian', 'Nama target wajib diisi (contoh: PlayStation 5).');
      return;
    }

    if (parsedAmount <= 0) {
      Alert.alert('Perhatian', 'Nominal target harus lebih besar dari Rp 0.');
      return;
    }

    try {
      setIsLoading(true);
      let uploadedImageUrl: string | null = null;

      if (selectedImageBase64 || selectedImageUri) {
        const ext = selectedImageUri ? (selectedImageUri.split('.').pop() || 'jpg') : 'jpg';
        uploadedImageUrl = await storageService.uploadGoalImage(
          selectedImageBase64 || selectedImageUri!,
          ext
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
      Alert.alert('Sukses', 'Target tabungan impian Anda berhasil dibuat!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert('Gagal Menyimpan', err.message || 'Terjadi kesalahan.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Upload Foto Target Impian */}
        <ImagePickerField
          imageUrl={selectedImageUri}
          onImageSelected={(uri, base64) => {
            setSelectedImageUri(uri);
            setSelectedImageBase64(base64 || null);
          }}
        />

        {/* Nama Target */}
        <Text style={styles.fieldLabel}>Nama Target</Text>
        <TextInput
          testID="input-goal-title"
          style={styles.textInput}
          placeholder="Contoh: PlayStation 5 Disc Edition"
          placeholderTextColor="#94A3B8"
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
            placeholder="0"
            placeholderTextColor="#94A3B8"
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
          <Sparkles size={20} color={COLORS.primary} style={{ marginRight: 10 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.recTitle}>Rekomendasi Tabungan Rutin</Text>
            <Text style={styles.recSubtitle}>
              Dengan menyisihkan sekitar {formatRupiah(Math.ceil(parsedAmount / 10))}/bulan, target ini akan tercapai tepat waktu!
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
    color: COLORS.textPrimary,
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

