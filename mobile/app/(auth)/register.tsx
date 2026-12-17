import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { User, Mail, Phone, Lock, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react-native';
import { COLORS } from '../../src/constants/theme';
import { authService } from '../../src/services/authService';
import { useAuthStore } from '../../src/store/useAuthStore';

export default function RegisterScreen() {
  const router = useRouter();
  const { setUser } = useAuthStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const MIN_PASSWORD_LENGTH = 8;
  const hasPasswordInput = password.length > 0;
  const hasConfirmInput = confirmPassword.length > 0;
  const passwordsMatch = hasConfirmInput && password === confirmPassword;
  const isPasswordValidLength = password.length >= MIN_PASSWORD_LENGTH;

  const handleRegister = async () => {
    setErrorMessage(null);
    if (!name.trim() || !email.trim() || !password) {
      const msg = 'Nama, email, dan kata sandi wajib diisi.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Perhatian', msg);
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      const msg = `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`;
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Perhatian', msg);
      return;
    }

    if (!confirmPassword) {
      const msg = 'Harap isi konfirmasi kata sandi Anda.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Perhatian', msg);
      return;
    }

    if (password !== confirmPassword) {
      const msg = 'Kata sandi dan konfirmasi kata sandi tidak cocok.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Perhatian', msg);
      return;
    }

    if (!agreeTerms) {
      const msg = 'Harap menyetujui syarat & ketentuan aplikasi.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Persetujuan', msg);
      return;
    }

    try {
      setIsLoading(true);
      const data = await authService.register(email.trim(), password, name.trim(), phoneNumber.trim());
      
      // Jika sesi belum aktif, otomatis lakukan login instan
      if (!data.session) {
        await authService.login(email.trim(), password);
      }

      const user = await authService.getCurrentUser();
      if (user) {
        user.name = name.trim();
        setUser(user);
      } else {
        setUser({
          id: data.user?.id || '',
          email: email.trim(),
          name: name.trim(),
          phoneNumber: phoneNumber.trim(),
          createdAt: new Date().toISOString(),
        });
      }
      if (Platform.OS === 'web') {
        router.replace('/(tabs)');
      } else {
        Alert.alert('Pendaftaran Berhasil', 'Akun Kumpulke Anda berhasil dibuat!', [
          { text: 'Mulai Menabung', onPress: () => router.replace('/(tabs)') },
        ]);
      }
    } catch (err: any) {
      const rawMsg = err?.message || 'Terjadi kesalahan saat pendaftaran.';
      const msg =
        rawMsg.toLowerCase().includes('failed to fetch') ||
        rawMsg.toLowerCase().includes('network request failed')
          ? 'Tidak dapat terhubung ke server Supabase. Pastikan proyek Supabase aktif (tidak di-pause) dan koneksi internet normal.'
          : rawMsg;
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Gagal Mendaftar', msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Brand Header */}
        <View style={styles.brandHeader}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
          <Text style={styles.appName}>Kumpulke</Text>
          <Text style={styles.appTagline}>Mulai Wujudkan Impianmu</Text>
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Daftar Akun Baru</Text>
          <Text style={styles.formSubtitle}>Catat target tabungan, kelola impian, dan capai tujuan finansialmu</Text>

          {errorMessage ? (
            <View style={{ backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 14 }}>
              <Text style={{ color: '#DC2626', fontSize: 12, fontWeight: '600', lineHeight: 18 }}>{errorMessage}</Text>
            </View>
          ) : null}

          <Text style={styles.fieldLabel}>Nama Lengkap</Text>
          <View style={styles.inputWrapper}>
            <User size={18} color={COLORS.textSecondary} style={styles.inputIcon} />
            <TextInput
              testID="input-name"
              style={styles.input}
              placeholder="Budi Santoso"
              placeholderTextColor="#94A3B8"
              value={name}
              onChangeText={setName}
            />
          </View>

          <Text style={styles.fieldLabel}>Email</Text>
          <View style={styles.inputWrapper}>
            <Mail size={18} color={COLORS.textSecondary} style={styles.inputIcon} />
            <TextInput
              testID="input-email"
              style={styles.input}
              placeholder="budi.santoso@gmail.com"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <Text style={styles.fieldLabel}>Nomor WhatsApp / HP</Text>
          <View style={styles.inputWrapper}>
            <Phone size={18} color={COLORS.textSecondary} style={styles.inputIcon} />
            <TextInput
              testID="input-phone"
              style={styles.input}
              placeholder="+62 812 3456 7890"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
            />
          </View>

          <Text style={styles.fieldLabel}>Kata Sandi (Min {MIN_PASSWORD_LENGTH} Karakter)</Text>
          <View
            style={[
              styles.inputWrapper,
              hasPasswordInput && !isPasswordValidLength && { marginBottom: 6 },
              hasPasswordInput &&
                (isPasswordValidLength ? styles.inputWrapperSuccess : styles.inputWrapperWarning),
            ]}
          >
            <Lock
              size={18}
              color={
                !hasPasswordInput
                  ? COLORS.textSecondary
                  : isPasswordValidLength
                  ? COLORS.primary
                  : COLORS.warning
              }
              style={styles.inputIcon}
            />
            <TextInput
              testID="input-password"
              style={styles.input}
              placeholder="Minimal 8 karakter"
              placeholderTextColor="#94A3B8"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              {showPassword ? (
                <EyeOff size={18} color={COLORS.textSecondary} />
              ) : (
                <Eye size={18} color={COLORS.textSecondary} />
              )}
            </TouchableOpacity>
          </View>

          {hasPasswordInput && !isPasswordValidLength && (
            <View testID="password-length-status" style={styles.matchStatusRow}>
              <AlertCircle size={14} color={COLORS.warning} style={{ marginRight: 6 }} />
              <Text style={styles.matchStatusWarning}>
                Minimal {MIN_PASSWORD_LENGTH} karakter ({password.length}/{MIN_PASSWORD_LENGTH})
              </Text>
            </View>
          )}

          <Text style={styles.fieldLabel}>Konfirmasi Kata Sandi</Text>
          <View
            style={[
              styles.inputWrapper,
              hasConfirmInput && { marginBottom: 6 },
              hasConfirmInput &&
                (passwordsMatch
                  ? isPasswordValidLength
                    ? styles.inputWrapperSuccess
                    : styles.inputWrapperWarning
                  : styles.inputWrapperError),
            ]}
          >
            <Lock
              size={18}
              color={
                !hasConfirmInput
                  ? COLORS.textSecondary
                  : passwordsMatch
                  ? isPasswordValidLength
                    ? COLORS.primary
                    : COLORS.warning
                  : COLORS.danger
              }
              style={styles.inputIcon}
            />
            <TextInput
              testID="input-confirm-password"
              style={styles.input}
              placeholder="Ulangi kata sandi Anda"
              placeholderTextColor="#94A3B8"
              secureTextEntry={!showConfirmPassword}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
            <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
              {showConfirmPassword ? (
                <EyeOff size={18} color={COLORS.textSecondary} />
              ) : (
                <Eye size={18} color={COLORS.textSecondary} />
              )}
            </TouchableOpacity>
          </View>

          {hasConfirmInput && (
            <View testID="password-match-status" style={styles.matchStatusRow}>
              {passwordsMatch && isPasswordValidLength ? (
                <>
                  <CheckCircle2 size={14} color={COLORS.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.matchStatusSuccess}>Kata sandi cocok</Text>
                </>
              ) : passwordsMatch ? (
                <>
                  <AlertCircle size={14} color={COLORS.warning} style={{ marginRight: 6 }} />
                  <Text style={styles.matchStatusWarning}>
                    Kata sandi cocok, tetapi minimal {MIN_PASSWORD_LENGTH} karakter
                  </Text>
                </>
              ) : (
                <>
                  <AlertCircle size={14} color={COLORS.danger} style={{ marginRight: 6 }} />
                  <Text style={styles.matchStatusError}>Kata sandi tidak cocok</Text>
                </>
              )}
            </View>
          )}

          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setAgreeTerms(!agreeTerms)}
            activeOpacity={0.8}
          >
            <View style={[styles.checkbox, agreeTerms && styles.checkboxActive]}>
              {agreeTerms && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.checkboxLabel}>
              Saya menyetujui Syarat & Ketentuan serta Kebijakan Privasi Kumpulke
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            testID="btn-register"
            style={styles.registerBtn}
            onPress={handleRegister}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.registerBtnText}>Daftar Sekarang →</Text>
            )}
          </TouchableOpacity>

          <View style={styles.loginPrompt}>
            <Text style={styles.loginPromptText}>Sudah punya akun? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={styles.loginLink}>Masuk di sini</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoImage: {
    width: 60,
    height: 60,
    marginBottom: 8,
  },
  appName: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  appTagline: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  formSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 18,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
    marginBottom: 14,
    height: 48,
  },
  inputWrapperSuccess: {
    borderColor: COLORS.primary,
    backgroundColor: '#F0FDF4',
  },
  inputWrapperWarning: {
    borderColor: COLORS.warning,
    backgroundColor: '#FFFBEB',
  },
  inputWrapperError: {
    borderColor: COLORS.danger,
    backgroundColor: '#FEF2F2',
  },
  matchStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  matchStatusSuccess: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  matchStatusWarning: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.warning,
  },
  matchStatusError: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.danger,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 14,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginTop: 2,
  },
  checkboxActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  registerBtn: {
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  registerBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  loginPrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  loginPromptText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  loginLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
});

