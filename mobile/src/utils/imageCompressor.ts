export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface ImageValidationResult {
  isValid: boolean;
  errorMessage?: string;
}

/**
 * Validate image file size and extension for Supabase Storage
 */
export function validateImageFile(fileSize: number | undefined, fileUri: string): ImageValidationResult {
  if (fileSize && fileSize > MAX_FILE_SIZE_BYTES) {
    return {
      isValid: false,
      errorMessage: 'Ukuran foto melebihi batas 5 MB. Silakan pilih foto lain yang lebih kecil.',
    };
  }

  const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];
  const lowerUri = fileUri.toLowerCase();
  const hasValidExtension = validExtensions.some((ext) => lowerUri.endsWith(ext));

  if (!hasValidExtension && !lowerUri.startsWith('data:image')) {
    return {
      isValid: false,
      errorMessage: 'Format foto tidak didukung. Format yang diizinkan: JPG, PNG, WebP, dan HEIC.',
    };
  }

  return { isValid: true };
}

