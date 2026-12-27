import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { User, Mail, Phone, Lock, Eye, EyeOff, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../../src/constants/theme';
import { authService } from '../../src/services/authService';
import { useAuthStore } from '../../src/store/useAuthStore';
import { formatAuthError, isEmailAlreadyRegisteredError } from '../../src/utils/authErrorHelper';

export default function RegisterScreen() {
  const router = useRouter();
  const { setUser } = useAuthStore();
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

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
  const [isAlreadyRegistered, setIsAlreadyRegistered] = useState(false);
  const [showAlreadyRegisteredModal, setShowAlreadyRegisteredModal] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const formCardYRef = useRef<number>(0);
  const fieldYRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const scrollToField = (fieldKey: string) => {
    setTimeout(() => {
      const fieldY = fieldYRef.current[fieldKey] ?? 0;
      const targetY = Math.max(0, formCardYRef.current + fieldY - 72);
      scrollViewRef.current?.scrollTo({ y: targetY, animated: true });
    }, 120);
  };

  const MIN_PASSWORD_LENGTH = 8;
  const hasPasswordInput = password.length > 0;
  const hasConfirmInput = confirmPassword.length > 0;
  const passwordsMatch = hasConfirmInput && password === confirmPassword;
  const isPasswordValidLength = password.length >= MIN_PASSWORD_LENGTH;

  const handleRegister = async () => {
    setErrorMessage(null);
    setIsAlreadyRegistered(false);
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
      const alreadyExists = isEmailAlreadyRegisteredError(err?.message);
      const msg = formatAuthError(err?.message, 'register');
      setIsAlreadyRegistered(alreadyExists);
      setErrorMessage(msg);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      if (alreadyExists) {
        setShowAlreadyRegisteredModal(true);
      } else if (Platform.OS !== 'web') {
        Alert.alert('Pendaftaran Gagal', msg);
      }
    } finally {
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
        ref={scrollViewRef}
        contentContainerStyle={[
          styles.scrollContent,
          keyboardOpen && styles.scrollContentKeyboard,
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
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
        <View
          style={styles.formCard}
          onLayout={(e) => {
            formCardYRef.current = e.nativeEvent.layout.y;
          }}
        >
          <Text style={styles.formTitle}>Daftar Akun Baru</Text>
          <Text style={styles.formSubtitle}>Catat target tabungan, kelola impian, dan capai tujuan finansialmu</Text>

          {errorMessage ? (
            <View
              testID="register-error-banner"
              style={[
                styles.errorBanner,
                isAlreadyRegistered && {
                  backgroundColor: '#FFFBEB',
                  borderColor: '#FCD34D',
                },
              ]}
            >
              <Text
                style={[
                  styles.errorBannerText,
                  { fontWeight: '700', marginBottom: 2 },
                  isAlreadyRegistered && { color: '#B45309' },
                ]}
              >
                {isAlreadyRegistered ? '⚠️ Akun Sudah Terdaftar' : 'Pendaftaran Gagal'}
              </Text>
              <Text
                style={[
                  styles.errorBannerText,
                  isAlreadyRegistered && { color: '#92400E', fontWeight: '500' },
                ]}
              >
                {errorMessage}
              </Text>
              {isAlreadyRegistered ? (
                <TouchableOpacity
                  testID="btn-go-login-from-error"
                  onPress={() => router.replace('/(auth)/login')}
                  style={{
                    marginTop: 8,
                    alignSelf: 'flex-start',
                    backgroundColor: '#059669',
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 8,
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
                    Masuk ke Akun Sekarang
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          <Text
            style={styles.fieldLabel}
            onLayout={(e) => {
              fieldYRef.current.name = e.nativeEvent.layout.y;
            }}
          >
            Nama Lengkap
          </Text>
          <View style={styles.inputWrapper}>
            <User size={18} color={colors.textSecondary} style={styles.inputIcon} />
            <TextInput
              testID="input-name"
              style={styles.input}
              placeholder="Budi Santoso"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
              onFocus={() => scrollToField('name')}
            />
          </View>

          <Text
            style={styles.fieldLabel}
            onLayout={(e) => {
              fieldYRef.current.email = e.nativeEvent.layout.y;
            }}
          >
            Email
          </Text>
          <View style={styles.inputWrapper}>
            <Mail size={18} color={colors.textSecondary} style={styles.inputIcon} />
            <TextInput
              testID="input-email"
              style={styles.input}
              placeholder="budi.santoso@gmail.com"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              onFocus={() => scrollToField('email')}
            />
          </View>

          <Text
            style={styles.fieldLabel}
            onLayout={(e) => {
              fieldYRef.current.phone = e.nativeEvent.layout.y;
            }}
          >
            Nomor WhatsApp / HP
          </Text>
          <View style={styles.inputWrapper}>
            <Phone size={18} color={colors.textSecondary} style={styles.inputIcon} />
            <TextInput
              testID="input-phone"
              style={styles.input}
              placeholder="+62 812 3456 7890"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              onFocus={() => scrollToField('phone')}
            />
          </View>

          <Text
            style={styles.fieldLabel}
            onLayout={(e) => {
              fieldYRef.current.password = e.nativeEvent.layout.y;
            }}
          >
            Kata Sandi (Min {MIN_PASSWORD_LENGTH} Karakter)
          </Text>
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
              testID="input-password"
              style={styles.input}
              placeholder="Minimal 8 karakter"
              placeholderTextColor={colors.textMuted}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              onFocus={() => scrollToField('password')}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              {showPassword ? (
                <EyeOff size={18} color={colors.textSecondary} />
              ) : (
                <Eye size={18} color={colors.textSecondary} />
              )}
            </TouchableOpacity>
          </View>

          {hasPasswordInput && !isPasswordValidLength && (
            <View testID="password-length-status" style={styles.matchStatusRow}>
              <AlertCircle size={14} color={colors.warning} style={{ marginRight: 6 }} />
              <Text style={styles.matchStatusWarning}>
                Minimal {MIN_PASSWORD_LENGTH} karakter ({password.length}/{MIN_PASSWORD_LENGTH})
              </Text>
            </View>
          )}

          <Text
            style={styles.fieldLabel}
            onLayout={(e) => {
              fieldYRef.current.confirmPassword = e.nativeEvent.layout.y;
            }}
          >
            Konfirmasi Kata Sandi
          </Text>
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
              testID="input-confirm-password"
              style={styles.input}
              placeholder="Ulangi kata sandi Anda"
              placeholderTextColor={colors.textMuted}
              secureTextEntry={!showConfirmPassword}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              onFocus={() => scrollToField('confirmPassword')}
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
            <View testID="password-match-status" style={styles.matchStatusRow}>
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
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={styles.registerBtnText}>Daftar Sekarang</Text>
                <ArrowRight size={17} color="#FFFFFF" />
              </View>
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

      {/* Modal Alert: Akun Sudah Terdaftar (Tampil di Android, iOS & Web) */}
      <Modal
        visible={showAlreadyRegisteredModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAlreadyRegisteredModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View testID="modal-account-exists" style={styles.modalCard}>
            <View style={styles.modalIconCircle}>
              <AlertCircle size={28} color={colors.warning} />
            </View>
            <Text style={styles.modalTitle}>Akun Sudah Terdaftar</Text>
            <Text style={styles.modalDesc}>
              Email <Text style={styles.modalEmailText}>{email.trim()}</Text> sudah terdaftar di Kumpulke. Silakan masuk ke akun Anda atau atur ulang kata sandi.
            </Text>

            <TouchableOpacity
              testID="btn-modal-go-login"
              style={styles.modalPrimaryBtn}
              onPress={() => {
                setShowAlreadyRegisteredModal(false);
                router.replace('/(auth)/login');
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.modalPrimaryBtnText}>Masuk Sekarang</Text>
            </TouchableOpacity>

            <View style={styles.modalSecondaryRow}>
              <TouchableOpacity
                testID="btn-modal-forgot-password"
                style={styles.modalGhostBtn}
                onPress={() => {
                  setShowAlreadyRegisteredModal(false);
                  router.push('/(auth)/forgot-password');
                }}
                activeOpacity={0.75}
              >
                <Text style={styles.modalForgotText}>Lupa Kata Sandi?</Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="btn-modal-close"
                style={styles.modalGhostBtn}
                onPress={() => setShowAlreadyRegisteredModal(false)}
                activeOpacity={0.75}
              >
                <Text style={styles.modalCloseText}>Tutup</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
      paddingBottom: 40,
    },
    scrollContentKeyboard: {
      justifyContent: 'flex-start',
      paddingBottom: 96,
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
      backgroundColor: COLORS.card,
      borderRadius: 20,
      padding: 24,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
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
      borderColor: COLORS.textMuted,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 8,
      marginTop: 2,
    },
    checkboxActive: {
      backgroundColor: COLORS.primaryBtn,
      borderColor: COLORS.primaryBtn,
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
      backgroundColor: COLORS.primaryBtn,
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
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.55)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    },
    modalCard: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: COLORS.card,
      borderRadius: 20,
      padding: 24,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    modalIconCircle: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: COLORS.warningBg,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '800',
      color: COLORS.textPrimary,
      textAlign: 'center',
    },
    modalDesc: {
      fontSize: 13,
      color: COLORS.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
      marginTop: 8,
      marginBottom: 20,
    },
    modalEmailText: {
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    modalPrimaryBtn: {
      width: '100%',
      backgroundColor: COLORS.primary,
      height: 46,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalPrimaryBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
    modalSecondaryRow: {
      flexDirection: 'row',
      width: '100%',
      justifyContent: 'space-between',
      marginTop: 12,
      gap: 10,
    },
    modalGhostBtn: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: COLORS.inputBg,
      alignItems: 'center',
    },
    modalForgotText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.primary,
    },
    modalCloseText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
  });

