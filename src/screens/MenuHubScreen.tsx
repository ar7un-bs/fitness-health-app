import React, { useMemo } from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { useAppContext } from '../context/AppContext';

type MenuHubNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'MenuHub'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function MenuHubScreen() {
  const navigation = useNavigation<MenuHubNavProp>();
  const { theme, themeMode, toggleTheme, profile, signOut } = useAppContext();

  const bmi = useMemo(() => {
    const h = profile.heightCm / 100;
    return (profile.weightKg / (h * h)).toFixed(1);
  }, [profile.heightCm, profile.weightKg]);

  return (
    <ScreenContainer
      title="Menu"
      subtitle="Monitors, AI diagnostics & preferences"
      hasFloatingDock
    >
      {/* Profile Card */}
      <TouchableOpacity
        activeOpacity={0.86}
        onPress={() => navigation.navigate('ProfileSetup', { isEditing: true })}
      >
        <LinearGradient
          colors={[theme.accent, theme.accentDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.profileCard}
        >
          <View style={styles.profileLeft}>
            <View
              style={[styles.avatar, { backgroundColor: theme.onAccent }]}
            >
              <Text style={[styles.avatarText, { color: theme.accent }]}>
                {profile.name.slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={[styles.profileName, { color: theme.onAccent }]}>
                {profile.name}
              </Text>
              <Text
                style={[
                  styles.profileMeta,
                  { color: 'rgba(18, 21, 16, 0.75)' },
                ]}
              >
                {profile.goal} • BMI {bmi} • {profile.weightKg} kg
              </Text>
            </View>
          </View>
          <View
            style={[styles.editPill, { backgroundColor: 'rgba(18,21,16,0.12)' }]}
          >
            <Text style={[styles.editPillText, { color: theme.onAccent }]}>
              Edit
            </Text>
            <Ionicons name="chevron-forward" size={14} color={theme.onAccent} />
          </View>
        </LinearGradient>
      </TouchableOpacity>

      <MenuSection
        title="AI Diagnostics"
        items={[
          {
            title: 'Food Scanner',
            subtitle: 'Meal plate AI & barcode macro lookup',
            icon: 'scan-outline',
            badge: 'Camera',
            onPress: () => navigation.navigate('FoodScanner'),
          },
          {
            title: 'Posture Checker',
            subtitle: 'Standing, desk & squat alignment score',
            icon: 'body-outline',
            badge: '87/100',
            onPress: () => navigation.navigate('PostureChecker'),
          },
        ]}
      />

      <MenuSection
        title="Vitals & Recovery"
        items={[
          {
            title: 'Health Metrics',
            subtitle: 'Heart rate, HRV, SpO2 & blood pressure',
            icon: 'pulse-outline',
            badge: '72 bpm',
            onPress: () => navigation.navigate('HealthMetrics'),
          },
          {
            title: 'Water & Sleep',
            subtitle: 'Hydration intake & sleep stage analysis',
            icon: 'water-outline',
            badge: '7h 42m',
            onPress: () => navigation.navigate('WaterSleep'),
          },
        ]}
      />

      <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
        PREFERENCES & ACCOUNT
      </Text>
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View
          style={[
            styles.menuRow,
            { borderBottomWidth: 1, borderBottomColor: theme.border },
          ]}
        >
          <View
            style={[styles.iconBox, { backgroundColor: theme.surfaceAlt }]}
          >
            <Ionicons
              name={themeMode === 'dark' ? 'moon-outline' : 'sunny-outline'}
              size={18}
              color={theme.textPrimary}
            />
          </View>
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              Dark Appearance
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {themeMode === 'dark'
                ? 'Olive-Charcoal dark mode'
                : 'Alabaster-Stone light mode'}
            </Text>
          </View>
          <Switch
            value={themeMode === 'dark'}
            onValueChange={toggleTheme}
            trackColor={{ false: theme.borderLight, true: theme.accent }}
            thumbColor={theme.contrastBg}
          />
        </View>

        <TouchableOpacity
          style={[
            styles.menuRow,
            { borderBottomWidth: 1, borderBottomColor: theme.border },
          ]}
          onPress={() => navigation.navigate('ProfileSetup', { isEditing: true })}
          activeOpacity={0.78}
        >
          <View
            style={[styles.iconBox, { backgroundColor: theme.surfaceAlt }]}
          >
            <Ionicons
              name="options-outline"
              size={18}
              color={theme.textPrimary}
            />
          </View>
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              Goals & Biometrics
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {profile.stepGoal.toLocaleString()} steps • {profile.calorieGoal} kcal
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuRow}
          onPress={() => {
            signOut();
            navigation.replace('Auth', { initialMode: 'login' });
          }}
          activeOpacity={0.78}
        >
          <View
            style={[styles.iconBox, { backgroundColor: theme.dangerSoft }]}
          >
            <Ionicons name="log-out-outline" size={18} color={theme.danger} />
          </View>
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.danger }]}>
              Sign Out
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {profile.email}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

function MenuSection({
  title,
  items,
}: {
  title: string;
  items: {
    title: string;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
    badge: string;
    onPress: () => void;
  }[];
}) {
  const { theme } = useAppContext();
  return (
    <View style={styles.sectionBlock}>
      <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
        {title.toUpperCase()}
      </Text>
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        {items.map((item, idx) => (
          <TouchableOpacity
            key={item.title}
            style={[
              styles.menuRow,
              idx < items.length - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: theme.border,
              },
            ]}
            onPress={item.onPress}
            activeOpacity={0.78}
          >
            <View
              style={[styles.iconBox, { backgroundColor: theme.surfaceAlt }]}
            >
              <Ionicons name={item.icon} size={18} color={theme.textPrimary} />
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                {item.title}
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {item.subtitle}
              </Text>
            </View>
            <View
              style={[styles.badgePill, { backgroundColor: theme.surfaceAlt }]}
            >
              <Text style={[styles.badgeText, { color: theme.textPrimary }]}>
                {item.badge}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xl,
  },
  profileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
  },
  profileInfo: { flex: 1 },
  profileName: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  profileMeta: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  editPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionBlock: {
    marginBottom: SPACING.xl,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
    marginBottom: SPACING.sm,
    marginLeft: 4,
  },
  groupCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md + 2,
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1 },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 1,
  },
  badgePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
