import React, { useMemo } from 'react';
import { Platform, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Target, History, BarChart3, User } from 'lucide-react-native';
import { ThemeColors, useAppTheme } from '../../src/constants/theme';

const TAB_CONFIG: Record<
  string,
  { label: string; icon: any; testID: string }
> = {
  index: { label: 'Target', icon: Target, testID: 'tab-target' },
  history: { label: 'Riwayat', icon: History, testID: 'tab-history' },
  analytics: { label: 'Analisis', icon: BarChart3, testID: 'tab-analytics' },
  profile: { label: 'Profil', icon: User, testID: 'tab-profile' },
};

function FloatingTabBar({ state, navigation }: any) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const bottomOffset = Math.max(insets.bottom, 12) + 10;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.floatingWrapper, { bottom: bottomOffset }]}
    >
      <View style={styles.floatingBar}>
        {state.routes.map((route: any, index: number) => {
          const config = TAB_CONFIG[route.name];
          if (!config) return null;

          const isFocused = state.index === index;
          const IconComponent = config.icon;
          const color = isFocused ? colors.primary : colors.textSecondary;

          const onPress = () => {
            if (navigation?.emit) {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name, route.params);
              }
            } else if (!isFocused) {
              const targetPath =
                route.name === 'index' ? '/(tabs)' : `/(tabs)/${route.name}`;
              router.navigate(targetPath as any);
            }
          };

          const onLongPress = () => {
            navigation?.emit?.({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TouchableOpacity
              key={route.key}
              testID={config.testID}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={config.label}
              onPress={onPress}
              onLongPress={onLongPress}
              activeOpacity={0.75}
              style={styles.tabItem}
            >
              <View style={[styles.iconPill, isFocused && styles.iconPillActive]}>
                <IconComponent
                  size={20}
                  color={color}
                  strokeWidth={isFocused ? 2.4 : 2}
                />
              </View>
              <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
                {config.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  const { colors } = useAppTheme();
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Target' }} />
      <Tabs.Screen name="history" options={{ title: 'Riwayat' }} />
      <Tabs.Screen name="analytics" options={{ title: 'Analisis' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil' }} />
      <Tabs.Screen name="two" options={{ href: null }} />
    </Tabs>
  );
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    floatingWrapper: {
      position: 'absolute',
      left: 0,
      right: 0,
      alignItems: 'center',
      paddingHorizontal: 24,
    },
    floatingBar: {
      width: '100%',
      maxWidth: 400,
      height: 64,
      borderRadius: 20,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      backgroundColor: COLORS.tabBarBg,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      paddingHorizontal: 8,
      ...Platform.select({
        ios: {
          shadowColor: COLORS.isDark ? '#000000' : '#0F172A',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: COLORS.isDark ? 0.4 : 0.12,
          shadowRadius: 18,
        },
        android: {
          elevation: 10,
        },
        web: {
          boxShadow: COLORS.isDark
            ? '0px 10px 28px rgba(0, 0, 0, 0.45)'
            : '0px 10px 26px rgba(15, 23, 42, 0.14)',
        } as any,
      }),
    },
    tabItem: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 4,
    },
    iconPill: {
      paddingHorizontal: 14,
      paddingVertical: 4,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconPillActive: {
      backgroundColor: COLORS.primarySoft,
    },
    tabLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: COLORS.textSecondary,
      marginTop: 2,
    },
    tabLabelActive: {
      color: COLORS.primary,
      fontWeight: '700',
    },
  });
