import React, { useState, useMemo } from 'react';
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
import { Lock, Mail, Eye, EyeOff, ArrowRight } from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../../src/constants/theme';
import { authService } from '../../src/services/authService';
import { useAuthStore } from '../../src/store/useAuthStore';
import { formatAuthError } from '../../src/utils/authErrorHelper';

export default function LoginScreen() {
  const router = useRouter();
  const { setUser } = useAuthStore();
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async () => {
    setErrorMessage(null);
    if (!email.trim() || !password) {
      const msg = 'Harap isi email dan kata sandi Anda.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Perhatian', msg);
      return;
    }

    try {
      setIsLoading(true);
      await authService.login(email.trim(), password);
      const user = await authService.getCurrentUser();
      setUser(user);
      router.replace('/(tabs)');
    } catch (err: any) {
      const msg = formatAuthError(err?.message, 'login');
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Tidak Dapat Masuk', msg);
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
        contentContainerStyle={styles.scrollContent}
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
          <Text style={styles.appTagline}>Kumpulkan sedikit demi sedikit, wujudkan impianmu</Text>
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Masuk ke Akun Anda</Text>
          <Text style={styles.formSubtitle}>Masukkan email dan kata sandi yang terdaftar</Text>

          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          ) : null}

          <Text style={styles.fieldLabel}>Email</Text>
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
            />
          </View>

          <Text style={styles.fieldLabel}>Kata Sandi</Text>
          <View style={styles.inputWrapper}>
            <Lock size={18} color={colors.textSecondary} style={styles.inputIcon} />
            <TextInput
              testID="input-password"
              style={styles.input}
              placeholder="••••••••••••"
              placeholderTextColor={colors.textMuted}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              {showPassword ? (
                <EyeOff size={18} color={colors.textSecondary} />
              ) : (
                <Eye size={18} color={colors.textSecondary} />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.optionsRow}>
            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => setRememberMe(!rememberMe)}
              activeOpacity={0.8}
            >
              <View style={[styles.checkbox, rememberMe && styles.checkboxActive]}>
                {rememberMe && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.checkboxLabel}>Ingat Saya</Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="btn-forgot-password"
              onPress={() => router.push('/(auth)/forgot-password')}
              activeOpacity={0.7}
            >
              <Text style={styles.forgotPass}>Lupa Kata Sandi?</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            testID="btn-login"
            style={styles.loginBtn}
            onPress={handleLogin}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={styles.loginBtnText}>Masuk ke Akun</Text>
                <ArrowRight size={17} color="#FFFFFF" />
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.registerPrompt}>
            <Text style={styles.registerPromptText}>Belum punya akun? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
              <Text style={styles.registerLink}>Daftar Sekarang</Text>
            </TouchableOpacity>
          </View>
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
    brandHeader: {
      alignItems: 'center',
      marginBottom: 28,
    },
    logoImage: {
      width: 68,
      height: 68,
      marginBottom: 12,
    },
    appName: {
      fontSize: 26,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    appTagline: {
      fontSize: 13,
      color: COLORS.textSecondary,
      textAlign: 'center',
      marginTop: 4,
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
      marginBottom: 20,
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
      marginBottom: 16,
      height: 48,
    },
    inputIcon: {
      marginRight: 10,
    },
    input: {
      flex: 1,
      fontSize: 14,
      color: COLORS.textPrimary,
    },
    optionsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
    },
    checkboxRow: {
      flexDirection: 'row',
      alignItems: 'center',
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
      fontSize: 12,
      color: COLORS.textSecondary,
    },
    forgotPass: {
      fontSize: 12,
      fontWeight: '600',
      color: COLORS.primary,
    },
    loginBtn: {
      backgroundColor: COLORS.primaryBtn,
      height: 48,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    loginBtnText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '700',
    },
    registerPrompt: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 20,
    },
    registerPromptText: {
      fontSize: 13,
      color: COLORS.textSecondary,
    },
    registerLink: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.primary,
    },
  });

