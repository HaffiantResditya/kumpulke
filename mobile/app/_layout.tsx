import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '../src/store/useAuthStore';
import { usePreferenceStore } from '../src/store/usePreferenceStore';
import { configureNotifications } from '../src/services/notificationService';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS } from '../src/constants/theme';
import { supabase } from '../src/lib/supabase';

export default function RootLayout() {
  const { initialize, isLoading, isAuthenticated, isPasswordRecovery, setUser } = useAuthStore();
  const { loadPreferences } = usePreferenceStore();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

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
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="goals/create"
          options={{
            headerShown: true,
            title: 'Tambah Target Baru',
            headerTintColor: COLORS.textPrimary,
            headerStyle: { backgroundColor: '#FFFFFF' },
          }}
        />
        <Stack.Screen
          name="goals/edit"
          options={{
            headerShown: true,
            title: 'Edit Target',
            headerTintColor: COLORS.textPrimary,
            headerStyle: { backgroundColor: '#FFFFFF' },
          }}
        />
        <Stack.Screen
          name="goals/[id]"
          options={{
            headerShown: true,
            title: 'Target Detail',
            headerTintColor: COLORS.textPrimary,
            headerStyle: { backgroundColor: '#FFFFFF' },
          }}
        />
      </Stack>
      {isLoading && (
        <View
          style={[
            StyleSheet.absoluteFill,
            { justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
          ]}
        >
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      )}
    </View>
  );
}
