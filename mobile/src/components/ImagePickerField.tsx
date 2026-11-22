import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Trash2, Image as ImageIcon } from 'lucide-react-native';
import { COLORS } from '../constants/theme';
import { validateImageFile } from '../utils/imageCompressor';

interface ImagePickerFieldProps {
  imageUrl: string | null;
  onImageSelected: (uri: string | null, base64?: string | null) => void;
}

export const ImagePickerField: React.FC<ImagePickerFieldProps> = ({
  imageUrl,
  onImageSelected,
}) => {
  const pickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert(
          'Izin Diperlukan',
          'Aplikasi membutuhkan izin galeri untuk memilih foto target impian Anda.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const validation = validateImageFile(asset.fileSize, asset.uri);

        if (!validation.isValid) {
          Alert.alert('Foto Tidak Sesuai', validation.errorMessage);
          return;
        }

        onImageSelected(asset.uri, asset.base64 || null);
      }
    } catch {
      Alert.alert('Gagal', 'Terjadi kesalahan saat membuka galeri foto.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Foto Target Impian (Opsional - Maks 5 MB)</Text>
      {imageUrl ? (
        <View style={styles.previewContainer}>
          <Image
            testID="img-goal-preview"
            source={{ uri: imageUrl }}
            style={styles.imagePreview}
            resizeMode="cover"
          />
          <View style={styles.overlayAction}>
            <TouchableOpacity
              testID="btn-pick-image"
              style={styles.changeBtn}
              onPress={pickImage}
              activeOpacity={0.8}
            >
              <Camera size={16} color="#FFFFFF" />
              <Text style={styles.changeBtnText}>Ganti</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={() => onImageSelected(null, null)}
              activeOpacity={0.8}
            >
              <Trash2 size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          testID="btn-pick-image"
          style={styles.uploadPlaceholder}
          onPress={pickImage}
          activeOpacity={0.7}
        >
          <View style={styles.iconCircle}>
            <ImageIcon size={24} color={COLORS.primary} />
          </View>
          <Text style={styles.uploadTitle}>Pilih Foto Barang Impian dari Galeri</Text>
          <Text style={styles.uploadSub}>Mendukung JPEG, PNG, WebP, HEIC (Maks 5 MB)</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  previewContainer: {
    height: 180,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F1F5F9',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  overlayAction: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
  },
  changeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  changeBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  removeBtn: {
    backgroundColor: 'rgba(220, 38, 38, 0.85)',
    padding: 8,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadPlaceholder: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  uploadTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  uploadSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
});

