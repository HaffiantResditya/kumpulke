export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const VALID_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];
const VALID_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

export interface ImageValidationResult {
  isValid: boolean;
  errorMessage?: string;
}

/**
 * Validate image file size and extension/MIME type for Supabase Storage
 */
export function validateImageFile(
  fileSize: number | undefined,
  fileUri: string,
  mimeType?: string | null,
  fileName?: string | null
): ImageValidationResult {
  if (fileSize && fileSize > MAX_FILE_SIZE_BYTES) {
    return {
      isValid: false,
      errorMessage: 'Ukuran foto melebihi batas 5 MB. Silakan pilih foto lain yang lebih kecil.',
    };
  }

  const cleanMime = mimeType ? mimeType.split(';')[0].trim().toLowerCase() : '';
  if (cleanMime) {
    if (VALID_MIME_TYPES.includes(cleanMime)) {
      return { isValid: true };
    }
    return {
      isValid: false,
      errorMessage: `Format foto (${cleanMime}) tidak didukung. Format yang diizinkan: JPG, PNG, WebP, dan HEIC.`,
    };
  }

  const checkExt = (target?: string | null) => {
    if (!target) return false;
    const cleanTarget = target.split('?')[0].split('#')[0].toLowerCase();
    return VALID_EXTENSIONS.some((ext) => cleanTarget.endsWith(ext));
  };

  const lowerUri = fileUri.toLowerCase();
  const isAllowedDataUri = VALID_MIME_TYPES.some((m) => lowerUri.startsWith(`data:${m}`));

  if (!checkExt(fileName) && !checkExt(fileUri) && !isAllowedDataUri && !lowerUri.startsWith('blob:')) {
    return {
      isValid: false,
      errorMessage: 'Format foto tidak didukung. Format yang diizinkan: JPG, PNG, WebP, dan HEIC.',
    };
  }

  return { isValid: true };
}

