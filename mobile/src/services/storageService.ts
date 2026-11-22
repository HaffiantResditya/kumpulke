import { decode } from 'base64-arraybuffer';
import { supabase } from '../lib/supabase';

export const storageService = {
  /**
   * Upload target image to Supabase Storage bucket 'goal-images'
   * Menerima base64 data gambar atau URI
   */
  async uploadGoalImage(imageData: string, fileExtension: string = 'jpg'): Promise<string> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Pengguna belum login.');

    const cleanExt = fileExtension.replace('.', '').toLowerCase();
    const fileName = `${user.id}/${Date.now()}_${Math.random().toString(36).substring(7)}.${cleanExt}`;
    const mimeType = cleanExt === 'jpg' || cleanExt === 'jpeg' ? 'image/jpeg' : `image/${cleanExt}`;

    let arrayBuffer: ArrayBuffer;

    // Jika berupa base64 string langsung dari ImagePicker
    if (imageData.startsWith('data:') || (!imageData.startsWith('file:') && !imageData.startsWith('http') && !imageData.startsWith('content:'))) {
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
};


