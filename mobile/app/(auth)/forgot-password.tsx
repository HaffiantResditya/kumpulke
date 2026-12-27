import React, { useState, useEffect, useMemo } from 'react';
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
import {
  Mail,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
} from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../../src/constants/theme';
import { authService } from '../../src/services/authService';
import { useAuthStore } from '../../src/store/useAuthStore';

type ResetStep = 'email' | 'verify' | 'success';

const MIN_PASSWORD_LENGTH = 8;
const RESEND_COOLDOWN_SECONDS = 60;

function formatResetError(rawMsg: string): string {
  const lower = rawMsg.toLowerCase();
  if (lower.includes('failed to fetch') || lower.includes('network request failed')) {
    return 'Tidak dapat terhubung ke server Supabase. Pastikan proyek Supabase aktif dan koneksi internet normal.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('for security purposes')) {
    return 'Terlalu banyak permintaan. Harap tunggu beberapa saat sebelum mengirim kode OTP lagi.';
  }
  if (lower.includes('expired') || lower.includes('invalid') || lower.includes('token')) {
    return 'Kode OTP tidak valid atau sudah kedaluwarsa. Periksa kembali email Anda atau kirim ulang kode baru.';
  }
  if (lower.includes('different from the old password') || lower.includes('same password')) {
    return 'Kata sandi baru harus berbeda dari kata sandi sebelumnya.';
  }
  return rawMsg;
}

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { setPasswordRecovery } = useAuthStore();
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [step, setStep] = useState<ResetStep>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const hasPasswordInput = newPassword.length > 0;
  const hasConfirmInput = confirmPassword.length > 0;
  const isPasswordValidLength = newPassword.length >= MIN_PASSWORD_LENGTH;
  const passwordsMatch = hasConfirmInput && newPassword === confirmPassword;

  // Hitung mundur tombol kirim ulang OTP
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Pastikan flag recovery dibersihkan saat keluar layar
  useEffect(() => {
    return () => {
      setPasswordRecovery(false);
    };
  }, [setPasswordRecovery]);

  const handleSendOtp = async () => {
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      const msg = 'Harap masukkan alamat email yang valid.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Perhatian', msg);
      return;
    }

    try {
      setIsLoading(true);
      await authService.sendPasswordResetOtp(trimmedEmail);
      setStep('verify');
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setInfoMessage(`Kode verifikasi OTP telah dikirim ke ${trimmedEmail}. Periksa kotak masuk atau folder Spam.`);
    } catch (err: any) {
      const msg = formatResetError(err?.message || 'Gagal mengirim kode OTP.');
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Gagal Mengirim Kode', msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isLoading) return;
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      setIsLoading(true);
      await authService.sendPasswordResetOtp(email.trim());
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setInfoMessage('Kode OTP baru telah dikirim ulang ke email Anda.');
    } catch (err: any) {
      const msg = formatResetError(err?.message || 'Gagal mengirim ulang kode OTP.');
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Gagal', msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmReset = async () => {
    setErrorMessage(null);
    setInfoMessage(null);

    const cleanOtp = otp.replace(/\s/g, '');
    if (cleanOtp.length < 6) {
      const msg = 'Masukkan kode OTP 6 digit yang dikirim ke email Anda.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Perhatian', msg);
      return;
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      const msg = `Kata sandi baru minimal ${MIN_PASSWORD_LENGTH} karakter.`;
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Perhatian', msg);
      return;
    }

    if (!confirmPassword) {
      const msg = 'Harap isi konfirmasi kata sandi baru Anda.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Perhatian', msg);
      return;
    }

    if (newPassword !== confirmPassword) {
      const msg = 'Kata sandi baru dan konfirmasi kata sandi tidak cocok.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Perhatian', msg);
      return;
    }

    try {
      setIsLoading(true);
      setPasswordRecovery(true);
      await authService.verifyResetOtpAndUpdatePassword(email.trim(), cleanOtp, newPassword);
      setStep('success');
    } catch (err: any) {
      const msg = formatResetError(err?.message || 'Gagal memperbarui kata sandi.');
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Reset Sandi Gagal', msg);
    } finally {
      setPasswordRecovery(false);
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={Platform.OS === 'ios' ? 24 : 0}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Tombol Kembali */}
        {step !== 'success' && (
          <TouchableOpacity
            style={styles.backRow}
            onPress={() => {
              if (step === 'verify') {
                setStep('email');
                setErrorMessage(null);
                setInfoMessage(null);
              } else {
                router.back();
              }
            }}
            activeOpacity={0.7}
          >
            <ArrowLeft size={18} color={colors.textPrimary} style={{ marginRight: 6 }} />
            <Text style={styles.backText}>
              {step === 'verify' ? 'Ganti Email' : 'Kembali ke Masuk'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Brand Header */}
        <View style={styles.brandHeader}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
          <Text style={styles.appName}>Kumpulke</Text>
          <Text style={styles.appTagline}>Pemulihan Akses Akun Anda</Text>
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          {step === 'email' && (
            <>
              <Text style={styles.formTitle}>Lupa Kata Sandi?</Text>
              <Text style={styles.formSubtitle}>
                Masukkan email yang terdaftar di Kumpulke. Kami akan mengirimkan kode OTP ke Gmail/email Anda untuk mengatur ulang kata sandi.
              </Text>

              {errorMessage ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorBannerText}>{errorMessage}</Text>
                </View>
              ) : null}

              <Text style={styles.fieldLabel}>Email Terdaftar</Text>
              <View style={styles.inputWrapper}>
                <Mail size={18} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  testID="input-reset-email"
                  style={styles.input}
                  placeholder="budi.santoso@gmail.com"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>

              <TouchableOpacity
                testID="btn-send-otp"
                style={styles.primaryBtn}
                onPress={handleSendOtp}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Kirim Kode OTP ke Email</Text>
                )}
              </TouchableOpacity>
            </>
          )}

          {step === 'verify' && (
            <>
              <Text style={styles.formTitle}>Verifikasi OTP & Sandi Baru</Text>
              <Text style={styles.formSubtitle}>
                Masukkan kode OTP dari email <Text style={styles.emailHighlight}>{email.trim()}</Text> lalu buat kata sandi baru Anda.
              </Text>

              {infoMessage ? (
                <View style={styles.infoBanner}>
                  <Text style={styles.infoBannerText}>{infoMessage}</Text>
                </View>
              ) : null}

              {errorMessage ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorBannerText}>{errorMessage}</Text>
                </View>
              ) : null}

              <Text style={styles.fieldLabel}>Kode OTP dari Email</Text>
              <View style={styles.inputWrapper}>
                <KeyRound size={18} color={colors.primary} style={styles.inputIcon} />
                <TextInput
                  testID="input-reset-otp"
                  style={[styles.input, styles.otpInput]}
                  placeholder="Masukkan kode 6 digit"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  maxLength={8}
                  value={otp}
                  onChangeText={(text) => setOtp(text.replace(/[^0-9]/g, ''))}
                />
              </View>

              {/* Kirim Ulang OTP */}
              <View style={styles.resendRow}>
                <Text style={styles.resendHint}>Belum menerima kode?</Text>
                <TouchableOpacity
                  disabled={resendCooldown > 0 || isLoading}
                  onPress={handleResendOtp}
                  style={styles.resendBtn}
                >
                  <RefreshCw
                    size={13}
                    color={resendCooldown > 0 ? colors.textMuted : colors.primary}
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={[
                      styles.resendLink,
                      resendCooldown > 0 && styles.resendLinkDisabled,
                    ]}
                  >
                    {resendCooldown > 0 ? `Kirim Ulang (${resendCooldown}d)` : 'Kirim Ulang Kode'}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>Kata Sandi Baru (Min {MIN_PASSWORD_LENGTH} Karakter)</Text>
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
                      ? colors.textSecondary
                      : isPasswordValidLength
                      ? colors.primary
                      : colors.warning
                  }
                  style={styles.inputIcon}
                />
                <TextInput
                  testID="input-new-password"
                  style={styles.input}
                  placeholder="Minimal 8 karakter"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showNewPassword}
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
                <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)}>
                  {showNewPassword ? (
                    <EyeOff size={18} color={colors.textSecondary} />
                  ) : (
                    <Eye size={18} color={colors.textSecondary} />
                  )}
                </TouchableOpacity>
              </View>

              {hasPasswordInput && !isPasswordValidLength && (
                <View style={styles.matchStatusRow}>
                  <AlertCircle size={14} color={colors.warning} style={{ marginRight: 6 }} />
                  <Text style={styles.matchStatusWarning}>
                    Minimal {MIN_PASSWORD_LENGTH} karakter ({newPassword.length}/{MIN_PASSWORD_LENGTH})
                  </Text>
                </View>
              )}

              <Text style={styles.fieldLabel}>Konfirmasi Kata Sandi Baru</Text>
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
                      ? colors.textSecondary
                      : passwordsMatch
                      ? isPasswordValidLength
                        ? colors.primary
                        : colors.warning
                      : colors.danger
                  }
                  style={styles.inputIcon}
                />
                <TextInput
                  testID="input-confirm-new-password"
                  style={styles.input}
                  placeholder="Ulangi kata sandi baru Anda"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                  {showConfirmPassword ? (
                    <EyeOff size={18} color={colors.textSecondary} />
                  ) : (
                    <Eye size={18} color={colors.textSecondary} />
                  )}
                </TouchableOpacity>
              </View>

              {hasConfirmInput && (
                <View style={styles.matchStatusRow}>
                  {passwordsMatch && isPasswordValidLength ? (
                    <>
                      <CheckCircle2 size={14} color={colors.primary} style={{ marginRight: 6 }} />
                      <Text style={styles.matchStatusSuccess}>Kata sandi cocok</Text>
                    </>
                  ) : passwordsMatch ? (
                    <>
                      <AlertCircle size={14} color={colors.warning} style={{ marginRight: 6 }} />
                      <Text style={styles.matchStatusWarning}>
                        Kata sandi cocok, tetapi minimal {MIN_PASSWORD_LENGTH} karakter
                      </Text>
                    </>
                  ) : (
                    <>
                      <AlertCircle size={14} color={colors.danger} style={{ marginRight: 6 }} />
                      <Text style={styles.matchStatusError}>Kata sandi tidak cocok</Text>
                    </>
                  )}
                </View>
              )}

              <TouchableOpacity
                testID="btn-confirm-reset"
                style={[styles.primaryBtn, { marginTop: 6 }]}
                onPress={handleConfirmReset}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Simpan Kata Sandi Baru</Text>
                )}
              </TouchableOpacity>
            </>
          )}

          {step === 'success' && (
            <View style={styles.successBox}>
              <View style={styles.successIconCircle}>
                <CheckCircle2 size={36} color={colors.primary} />
              </View>
              <Text style={styles.successTitle}>Kata Sandi Berhasil Diperbarui!</Text>
              <Text style={styles.successDesc}>
                Kata sandi akun Kumpulke Anda telah diubah. Silakan masuk kembali menggunakan kata sandi baru Anda.
              </Text>
              <TouchableOpacity
                testID="btn-back-to-login"
                style={[styles.primaryBtn, { width: '100%' }]}
                onPress={() => router.replace('/(auth)/login')}
                activeOpacity={0.85}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={styles.primaryBtnText}>Masuk ke Akun</Text>
                  <ArrowRight size={17} color="#FFFFFF" />
                </View>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: COLORS.background,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
      padding: 24,
      paddingBottom: 48,
    },
    backRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
      alignSelf: 'flex-start',
      paddingVertical: 4,
    },
    backText: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    brandHeader: {
      alignItems: 'center',
      marginBottom: 24,
    },
    logoImage: {
      width: 60,
      height: 60,
      marginBottom: 10,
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
      backgroundColor: COLORS.card,
      borderRadius: 20,
      padding: 24,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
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
      lineHeight: 18,
    },
    emailHighlight: {
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    errorBanner: {
      backgroundColor: COLORS.dangerBg,
      borderColor: COLORS.dangerBorder,
      borderWidth: 1,
      borderRadius: 10,
      padding: 12,
      marginBottom: 14,
    },
    errorBannerText: {
      color: COLORS.danger,
      fontSize: 12,
      fontWeight: '600',
      lineHeight: 18,
    },
    infoBanner: {
      backgroundColor: COLORS.primarySoft,
      borderColor: COLORS.primaryTint,
      borderWidth: 1,
      borderRadius: 10,
      padding: 12,
      marginBottom: 14,
    },
    infoBannerText: {
      color: COLORS.primaryDark,
      fontSize: 12,
      fontWeight: '600',
      lineHeight: 18,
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
      borderColor: COLORS.inputBorder,
      borderRadius: 12,
      paddingHorizontal: 12,
      backgroundColor: COLORS.inputBg,
      marginBottom: 14,
      height: 48,
    },
    inputWrapperSuccess: {
      borderColor: COLORS.primary,
      backgroundColor: COLORS.primarySoft,
    },
    inputWrapperWarning: {
      borderColor: COLORS.warning,
      backgroundColor: COLORS.warningBg,
    },
    inputWrapperError: {
      borderColor: COLORS.danger,
      backgroundColor: COLORS.dangerBg,
    },
    inputIcon: {
      marginRight: 10,
    },
    input: {
      flex: 1,
      fontSize: 14,
      color: COLORS.textPrimary,
    },
    otpInput: {
      letterSpacing: 4,
      fontWeight: '700',
      fontSize: 16,
    },
    resendRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: -6,
      marginBottom: 16,
    },
    resendHint: {
      fontSize: 12,
      color: COLORS.textSecondary,
    },
    resendBtn: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    resendLink: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.primary,
    },
    resendLinkDisabled: {
      color: COLORS.textMuted,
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
    primaryBtn: {
      backgroundColor: COLORS.primaryBtn,
      height: 48,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryBtnText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '700',
    },
    successBox: {
      alignItems: 'center',
      paddingVertical: 10,
    },
    successIconCircle: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: COLORS.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    successTitle: {
      fontSize: 18,
      fontWeight: '800',
      color: COLORS.textPrimary,
      textAlign: 'center',
    },
    successDesc: {
      fontSize: 13,
      color: COLORS.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
      marginTop: 8,
      marginBottom: 22,
    },
  });

