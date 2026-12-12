import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import { ActivityLevel, FitnessGoal } from '../types/health';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { useAppContext } from '../context/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'ProfileSetup'>;

const GOALS: { label: FitnessGoal; icon: keyof typeof Ionicons.glyphMap }[] = [
  { label: 'Lose Weight', icon: 'flame-outline' },
  { label: 'Build Muscle', icon: 'barbell-outline' },
  { label: 'Improve Endurance', icon: 'walk-outline' },
  { label: 'Posture & Mobility', icon: 'body-outline' },
];

const ACTIVITY_LEVELS: ActivityLevel[] = [
  'Sedentary',
  'Moderate',
  'Active',
  'Athlete',
];

export function ProfileSetupScreen({ navigation, route }: Props) {
  const { theme, themeMode, toggleTheme, profile, updateProfile } =
    useAppContext();
  const isEditing = route.params?.isEditing ?? false;

  const [name, setName] = useState(profile.name);
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>(
    profile.gender
  );
  const [age, setAge] = useState(profile.age);
  const [heightCm, setHeightCm] = useState(profile.heightCm);
  const [weightKg, setWeightKg] = useState(profile.weightKg);
  const [goal, setGoal] = useState<FitnessGoal>(profile.goal);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile.activityLevel
  );
  const [stepGoal, setStepGoal] = useState(profile.stepGoal);

  const bmi = useMemo(() => {
    const hMeters = heightCm / 100;
    return (weightKg / (hMeters * hMeters)).toFixed(1);
  }, [heightCm, weightKg]);

  const handleSave = () => {
    const calorieBase =
      goal === 'Lose Weight' ? 1950 : goal === 'Build Muscle' ? 2450 : 2200;

    updateProfile({
      name: name.trim() || profile.name,
      gender,
      age,
      heightCm,
      weightKg,
      goal,
      activityLevel,
      stepGoal,
      calorieGoal: calorieBase,
    });

    if (isEditing) {
      navigation.goBack();
    } else {
      navigation.replace('MainTabs');
    }
  };

  return (
    <ScreenContainer
      title="User Profile Setup"
      subtitle="Personalize your daily targets & appearance"
      onBack={isEditing ? () => navigation.goBack() : undefined}
      showThemeToggle
    >
      <View
        style={[
          styles.themeCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Appearance
          </Text>
          <Text style={[styles.themeSub, { color: theme.textSecondary }]}>
            {themeMode === 'dark' ? 'Dark Olive-Charcoal' : 'Light Alabaster-Stone'}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.themePillBtn, { backgroundColor: theme.contrastBg }]}
          onPress={toggleTheme}
        >
          <Ionicons
            name={themeMode === 'dark' ? 'sunny-outline' : 'moon-outline'}
            size={15}
            color={theme.onContrast}
          />
          <Text style={[styles.themePillText, { color: theme.onContrast }]}>
            {themeMode === 'dark' ? 'Switch Light' : 'Switch Dark'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Display Name & Gender
        </Text>
        <View
          style={[
            styles.inputWrap,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Ionicons name="person-outline" size={18} color={theme.textMuted} />
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { color: theme.textPrimary }]}
          />
        </View>
        <View style={styles.chipRow}>
          {(['Male', 'Female', 'Other'] as const).map((item) => {
            const active = gender === item;
            return (
              <TouchableOpacity
                key={item}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.accent : theme.surface,
                    borderColor: active ? theme.accent : theme.border,
                  },
                ]}
                onPress={() => setGender(item)}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? theme.onAccent : theme.textSecondary },
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Body Measurements
          </Text>
          <View style={[styles.bmiBadge, { backgroundColor: theme.accentSoft }]}>
            <Text style={[styles.bmiText, { color: theme.textPrimary }]}>
              BMI {bmi}
            </Text>
          </View>
        </View>

        <View style={styles.steppersRow}>
          <StepperCard
            label="Age"
            value={`${age}`}
            unit="yrs"
            onMinus={() => setAge((v) => Math.max(14, v - 1))}
            onPlus={() => setAge((v) => Math.min(90, v + 1))}
          />
          <StepperCard
            label="Height"
            value={`${heightCm}`}
            unit="cm"
            onMinus={() => setHeightCm((v) => Math.max(120, v - 1))}
            onPlus={() => setHeightCm((v) => Math.min(220, v + 1))}
          />
          <StepperCard
            label="Weight"
            value={`${weightKg}`}
            unit="kg"
            onMinus={() => setWeightKg((v) => Math.max(35, v - 1))}
            onPlus={() => setWeightKg((v) => Math.min(180, v + 1))}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Primary Fitness Goal
        </Text>
        <View style={styles.goalsGrid}>
          {GOALS.map((g) => {
            const active = goal === g.label;
            return (
              <TouchableOpacity
                key={g.label}
                style={[
                  styles.goalCard,
                  {
                    backgroundColor: active ? theme.accent : theme.surface,
                    borderColor: active ? theme.accent : theme.border,
                  },
                ]}
                onPress={() => setGoal(g.label)}
                activeOpacity={0.85}
              >
                <Ionicons
                  name={g.icon}
                  size={20}
                  color={active ? theme.onAccent : theme.textPrimary}
                />
                <Text
                  style={[
                    styles.goalText,
                    { color: active ? theme.onAccent : theme.textPrimary },
                  ]}
                >
                  {g.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Activity Level
        </Text>
        <View style={styles.chipRow}>
          {ACTIVITY_LEVELS.map((lvl) => {
            const active = activityLevel === lvl;
            return (
              <TouchableOpacity
                key={lvl}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.contrastBg : theme.surface,
                    borderColor: active ? theme.contrastBg : theme.border,
                  },
                ]}
                onPress={() => setActivityLevel(lvl)}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? theme.onContrast : theme.textSecondary },
                  ]}
                >
                  {lvl}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Daily Step Target
        </Text>
        <View
          style={[
            styles.stepGoalCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <TouchableOpacity
            style={[styles.roundBtn, { backgroundColor: theme.surfaceAlt }]}
            onPress={() => setStepGoal((v) => Math.max(4000, v - 1000))}
          >
            <Ionicons name="remove" size={18} color={theme.textPrimary} />
          </TouchableOpacity>
          <View style={styles.stepGoalCenter}>
            <Text style={[styles.stepGoalValue, { color: theme.textPrimary }]}>
              {stepGoal.toLocaleString()}
            </Text>
            <Text style={[styles.stepGoalUnit, { color: theme.textSecondary }]}>
              steps / day
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.roundBtn, { backgroundColor: theme.surfaceAlt }]}
            onPress={() => setStepGoal((v) => Math.min(25000, v + 1000))}
          >
            <Ionicons name="add" size={18} color={theme.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.saveBtn, { backgroundColor: theme.accent }]}
        onPress={handleSave}
        activeOpacity={0.88}
      >
        <Text style={[styles.saveBtnText, { color: theme.onAccent }]}>
          {isEditing ? 'Save Profile Changes' : 'Launch My Dashboard'}
        </Text>
        <Ionicons name="checkmark-circle" size={20} color={theme.onAccent} />
      </TouchableOpacity>
    </ScreenContainer>
  );
}

function StepperCard({
  label,
  value,
  unit,
  onMinus,
  onPlus,
}: {
  label: string;
  value: string;
  unit: string;
  onMinus: () => void;
  onPlus: () => void;
}) {
  const { theme } = useAppContext();
  return (
    <View
      style={[
        styles.stepperCard,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <Text style={[styles.stepperLabel, { color: theme.textSecondary }]}>
        {label}
      </Text>
      <Text style={[styles.stepperVal, { color: theme.textPrimary }]}>
        {value}{' '}
        <Text style={[styles.stepperUnit, { color: theme.textMuted }]}>
          {unit}
        </Text>
      </Text>
      <View style={styles.stepperBtns}>
        <TouchableOpacity
          style={[styles.miniBtn, { backgroundColor: theme.surfaceAlt }]}
          onPress={onMinus}
        >
          <Ionicons name="remove" size={14} color={theme.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.miniBtn, { backgroundColor: theme.surfaceAlt }]}
          onPress={onPlus}
        >
          <Ionicons name="add" size={14} color={theme.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  themeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  themeSub: {
    fontSize: 12,
    marginTop: 2,
  },
  themePillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  themePillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  section: {
    marginBottom: SPACING.xl,
    gap: SPACING.md,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bmiBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  bmiText: {
    fontSize: 12,
    fontWeight: '700',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 48,
  },
  input: {
    flex: 1,
    fontSize: 15,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  steppersRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  stepperCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    gap: 8,
  },
  stepperLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  stepperVal: {
    fontSize: 18,
    fontWeight: '800',
  },
  stepperUnit: {
    fontSize: 11,
    fontWeight: '600',
  },
  stepperBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  miniBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  goalCard: {
    width: '48.5%',
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: 10,
  },
  goalText: {
    fontSize: 13,
    fontWeight: '700',
  },
  stepGoalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
  },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepGoalCenter: { alignItems: 'center' },
  stepGoalValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  stepGoalUnit: { fontSize: 12 },
  saveBtn: {
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: SPACING.sm,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '800',
  },
});
