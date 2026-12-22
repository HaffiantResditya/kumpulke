import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Trash2, Image as ImageIcon } from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../constants/theme';
import { validateImageFile } from '../utils/imageCompressor';

interface ImagePickerFieldProps {
  imageUrl: string | null;
  onImageSelected: (
    uri: string | null,
    base64?: string | null,
    mimeType?: string | null,
    fileName?: string | null
  ) => void;
}

export const ImagePickerField: React.FC<ImagePickerFieldProps> = ({
  imageUrl,
  onImageSelected,
}) => {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const reportError = (title: string, msg: string) => {
    setErrorMessage(msg);
    if (Platform.OS !== 'web') {
      Alert.alert(title, msg);
    }
  };

  const pickImage = async () => {
    setErrorMessage(null);
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        reportError(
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
        const validation = validateImageFile(
          asset.fileSize,
          asset.uri,
          asset.mimeType,
          asset.fileName
        );

        if (!validation.isValid) {
          reportError(
            'Foto Tidak Sesuai',
            validation.errorMessage || 'File gambar tidak valid.'
          );
          return;
        }

        onImageSelected(
          asset.uri,
          asset.base64 || null,
          asset.mimeType || null,
          asset.fileName || null
        );
      }
    } catch (err: any) {
      const rawMsg = err?.message || '';
      const msg = rawMsg.includes('Unsupported file type')
        ? 'Format file tidak didukung. Gunakan foto berformat JPG, PNG, atau WebP.'
        : 'Terjadi kesalahan saat membuka galeri foto.';
      reportError('Gagal', msg);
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
              onPress={() => {
                setErrorMessage(null);
                onImageSelected(null, null, null, null);
              }}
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
            <ImageIcon size={24} color={colors.primary} />
          </View>
          <Text style={styles.uploadTitle}>Pilih Foto Barang Impian dari Galeri</Text>
          <Text style={styles.uploadSub}>Mendukung JPEG, PNG, WebP, HEIC (Maks 5 MB)</Text>
        </TouchableOpacity>
      )}
      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}
    </View>
  );
};

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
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
      backgroundColor: COLORS.divider,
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
      backgroundColor: 'rgba(15, 23, 42, 0.78)',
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
      borderColor: COLORS.inputBorder,
      borderStyle: 'dashed',
      borderRadius: 16,
      paddingVertical: 24,
      paddingHorizontal: 16,
      alignItems: 'center',
      backgroundColor: COLORS.inputBg,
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
    errorText: {
      marginTop: 8,
      fontSize: 12,
      fontWeight: '600',
      color: COLORS.danger,
    },
  });

