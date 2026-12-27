import { supabase } from '../lib/supabase';
import { UserProfile } from '../types/user';

export const authService = {
  async register(email: string, password: string, name: string, phoneNumber?: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: name.trim(),
          full_name: name.trim(),
          phone_number: phoneNumber || '',
        },
      },
    });

    if (error) throw error;

    // Supabase mengembalikan user.identities = [] (kosong) tanpa error jika email sudah terdaftar
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('User already registered');
    }

    return data;
  },

  async login(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return data;
  },

  async logout() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getCurrentSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },

  async getCurrentUser(): Promise<UserProfile | null> {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return null;

    const resolvedName =
      user.user_metadata?.name ||
      user.user_metadata?.full_name ||
      user.email?.split('@')[0] ||
      'Pengguna';

    return {
      id: user.id,
      email: user.email || '',
      name: resolvedName,
      phoneNumber: user.user_metadata?.phone_number || '',
      createdAt: user.created_at,
    };
  },

  async updateProfile(name: string, phoneNumber?: string): Promise<UserProfile> {
    const { data: { user }, error } = await supabase.auth.updateUser({
      data: {
        name: name.trim(),
        full_name: name.trim(),
        phone_number: phoneNumber?.trim() || '',
      },
    });

    if (error) throw error;
    if (!user) throw new Error('Pengguna tidak ditemukan');

    const resolvedName =
      user.user_metadata?.name ||
      user.user_metadata?.full_name ||
      name.trim();

    return {
      id: user.id,
      email: user.email || '',
      name: resolvedName,
      phoneNumber: user.user_metadata?.phone_number || '',
      createdAt: user.created_at,
    };
  },

  async sendPasswordResetOtp(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) throw error;
  },

  async verifyResetOtpAndUpdatePassword(
    email: string,
    token: string,
    newPassword: string
  ): Promise<void> {
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: token.trim(),
      type: 'recovery',
    });

    if (verifyError) throw verifyError;

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (updateError) {
      // Pastikan sesi recovery dibersihkan jika update gagal
      await supabase.auth.signOut().catch(() => {});
      throw updateError;
    }

    // Akhiri sesi recovery agar pengguna masuk ulang secara bersih dengan sandi baru
    await supabase.auth.signOut().catch(() => {});
  },
};

