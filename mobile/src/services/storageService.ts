import { decode } from 'base64-arraybuffer';
import { supabase } from '../lib/supabase';

const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'] as const;

function normalizeAllowedExtension(rawExt?: string | null): string | null {
  if (!rawExt) return null;
  let cleaned = rawExt.split('?')[0].split('#')[0].split(';')[0].trim().toLowerCase();
  if (cleaned.startsWith('image/')) {
    cleaned = cleaned.slice('image/'.length);
  }
  cleaned = cleaned.replace(/^\./, '');
  return (ALLOWED_IMAGE_EXTENSIONS as readonly string[]).includes(cleaned) ? cleaned : null;
}

/**
 * Ekstrak ekstensi file gambar yang valid dari data URI, file path, URL, MIME type, atau raw base64.
 */
export function resolveImageExtension(
  imageUriOrData?: string | null,
  explicitOrBase64?: string | null,
  mimeType?: string | null,
  fileName?: string | null
): string {
  const fromExplicit = normalizeAllowedExtension(explicitOrBase64) || normalizeAllowedExtension(mimeType);
  if (fromExplicit) return fromExplicit;

  for (const candidate of [fileName, imageUriOrData, explicitOrBase64]) {
    if (!candidate) continue;

    if (candidate.startsWith('data:image/')) {
      const mimeSubtype = candidate.slice('data:image/'.length).split(/[;,]/)[0];
      const normalized = normalizeAllowedExtension(mimeSubtype === 'svg+xml' ? null : mimeSubtype);
      if (normalized) return normalized;
    }

    if (!candidate.startsWith('data:')) {
      const lastDotPart = candidate.split('?')[0].split('#')[0].split('.').pop();
      const normalized = normalizeAllowedExtension(lastDotPart);
      if (normalized) return normalized;
    }
  }

  const base64Sample = (explicitOrBase64 || imageUriOrData || '').trim();
  if (base64Sample.startsWith('iVBORw0KGgo')) return 'png';
  if (base64Sample.startsWith('UklGR')) return 'webp';
  return 'jpg';
}

export const storageService = {
  /**
   * Upload target image to Supabase Storage bucket 'goal-images'
   * Menerima base64 data gambar atau URI
   */
  async uploadGoalImage(imageData: string, fileExtension: string = 'jpg'): Promise<string> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Pengguna belum login.');

    const cleanExt = resolveImageExtension(imageData, fileExtension);
    const fileName = `${user.id}/${Date.now()}_${Math.random().toString(36).substring(7)}.${cleanExt}`;
    const mimeType = cleanExt === 'jpg' || cleanExt === 'jpeg' ? 'image/jpeg' : `image/${cleanExt}`;

    let arrayBuffer: ArrayBuffer;

    // Jika berupa base64 string langsung dari ImagePicker
    if (
      imageData.startsWith('data:') ||
      (!imageData.startsWith('file:') &&
        !imageData.startsWith('http') &&
        !imageData.startsWith('content:') &&
        !imageData.startsWith('blob:'))
    ) {
      const base64Str = imageData.includes('base64,') ? imageData.split('base64,')[1] : imageData;
      arrayBuffer = decode(base64Str);
    } else {
      // Fallback pembacaan URI dengan FileReader
      const response = await fetch(imageData);
      const blob = await response.blob();
      arrayBuffer = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result instanceof ArrayBuffer) {
            resolve(reader.result);
          } else {
            reject(new Error('Gagal membaca data gambar'));
          }
        };
        reader.onerror = reject;
        reader.readAsArrayBuffer(blob);
      });
    }

    const { error } = await supabase.storage
      .from('goal-images')
      .upload(fileName, arrayBuffer, {
        contentType: mimeType,
        upsert: true,
      });

    if (error) {
      console.error('Supabase storage upload error:', error);
      throw error;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('goal-images')
      .getPublicUrl(fileName);

    return publicUrl;
  },

  /**
   * Hapus file gambar target dari bucket 'goal-images' berdasarkan public URL-nya.
   */
  async deleteGoalImageByUrl(publicUrl?: string | null): Promise<void> {
    const objectPath = extractGoalImageStoragePath(publicUrl);
    if (!objectPath) return;

    const { error } = await supabase.storage.from('goal-images').remove([objectPath]);
    if (error) {
      console.error('Supabase storage delete error:', error);
      throw error;
    }
  },
};

export function extractGoalImageStoragePath(publicUrl?: string | null): string | null {
  if (!publicUrl) return null;
  const marker = '/storage/v1/object/public/goal-images/';
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;

  const rawPath = publicUrl.slice(idx + marker.length).split('?')[0].split('#')[0];
  if (!rawPath) return null;
  try {
    return decodeURIComponent(rawPath);
  } catch {
    return rawPath;
  }
}


