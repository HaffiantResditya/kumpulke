import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '../src/store/useAuthStore';
import { usePreferenceStore } from '../src/store/usePreferenceStore';
import { configureNotifications } from '../src/services/notificationService';
import { View, ActivityIndicator, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../src/constants/theme';
import { supabase } from '../src/lib/supabase';
import { safeGoBack } from '../src/utils/navigation';

function HeaderBackButton({
  fallback = '/(tabs)',
  tintColor,
}: {
  fallback?: string;
  tintColor: string;
}) {
  const router = useRouter();
  return (
    <TouchableOpacity
      testID="btn-header-back"
      onPress={() => safeGoBack(router, fallback)}
      accessibilityRole="button"
      accessibilityLabel="Kembali"
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      style={styles.headerBackBtn}
    >
      <ArrowLeft size={22} color={tintColor} />
    </TouchableOpacity>
  );
}

function createGoalScreenOptions(
  title: string,
  colors: ThemeColors,
  resolveFallback?: (route: any) => string
) {
  return ({ route }: any) => ({
    headerShown: true,
    title,
    headerTintColor: colors.textPrimary,
    headerStyle: { backgroundColor: colors.headerBg },
    headerShadowVisible: !colors.isDark,
    headerLeft: () => (
      <HeaderBackButton
        fallback={resolveFallback ? resolveFallback(route) : '/(tabs)'}
        tintColor={colors.textPrimary}
      />
    ),
  });
}

export default function RootLayout() {
  const { initialize, isLoading, isAuthenticated, isPasswordRecovery, setUser } = useAuthStore();
  const { loadPreferences } = usePreferenceStore();
  const { isDark, colors } = useAppTheme();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.body.style.backgroundColor = colors.background;
    }
  }, [colors.background]);

  useEffect(() => {
    initialize();
    loadPreferences();
    configureNotifications().catch(() => {});

    // Dengarkan perubahan sesi autentikasi Supabase secara realtime
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const resolvedName =
          session.user.user_metadata?.name ||
          session.user.user_metadata?.full_name ||
          session.user.email?.split('@')[0] ||
          'Pengguna';

        setUser({
          id: session.user.id,
          email: session.user.email || '',
          name: resolvedName,
          phoneNumber: session.user.user_metadata?.phone_number || '',
          createdAt: session.user.created_at,
        });
      } else {
        setUser(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Auth Gate: Jika belum login, arahkan ke layar Login
  useEffect(() => {
    if (isLoading || !navigationState?.key) return;

    const inAuthGroup = segments[0] === '(auth)';
    const onForgotPassword = inAuthGroup && segments[1] === 'forgot-password';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup && !isPasswordRecovery && !onForgotPassword) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, isPasswordRecovery, segments, navigationState?.key]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="goals/create"
          options={createGoalScreenOptions('Tambah Target Baru', colors)}
        />
        <Stack.Screen
          name="goals/edit"
          options={createGoalScreenOptions('Edit Target', colors, (route) =>
            route?.params?.id ? `/goals/${route.params.id}` : '/(tabs)'
          )}
        />
        <Stack.Screen
          name="goals/[id]"
          options={createGoalScreenOptions('Target Detail', colors)}
        />
      </Stack>
      {isLoading && (
        <View
          style={[
            StyleSheet.absoluteFill,
            { justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
          ]}
        >
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerBackBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginLeft: Platform.OS === 'web' ? 6 : -4,
    marginRight: Platform.OS === 'ios' ? 4 : 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
