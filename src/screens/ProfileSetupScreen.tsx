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
import { COLORS, RADIUS, SPACING } from '../theme/colors';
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
  const { profile, updateProfile } = useAppContext();
  const isEditing = route.params?.isEditing ?? false;

  const [name, setName] = useState(profile.name);
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>(profile.gender);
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
      goal === 'Lose Weight'
        ? 1950
        : goal === 'Build Muscle'
        ? 2450
        : 2200;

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
      subtitle="Personalize your daily targets and biometrics"
      onBack={isEditing ? () => navigation.goBack() : undefined}
    >
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Display Name & Gender</Text>
        <View style={styles.inputWrap}>
          <Ionicons name="person-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
        </View>
        <View style={styles.chipRow}>
          {(['Male', 'Female', 'Other'] as const).map((item) => {
            const active = gender === item;
            return (
              <TouchableOpacity
                key={item}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setGender(item)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Body Measurements</Text>
          <View style={styles.bmiBadge}>
            <Text style={styles.bmiText}>BMI {bmi}</Text>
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
        <Text style={styles.sectionTitle}>Primary Fitness Goal</Text>
        <View style={styles.goalsGrid}>
          {GOALS.map((g) => {
            const active = goal === g.label;
            return (
              <TouchableOpacity
                key={g.label}
                style={[styles.goalCard, active && styles.goalCardActive]}
                onPress={() => setGoal(g.label)}
                activeOpacity={0.85}
              >
                <Ionicons
                  name={g.icon}
                  size={20}
                  color={active ? COLORS.bg : COLORS.lime}
                />
                <Text style={[styles.goalText, active && styles.goalTextActive]}>
                  {g.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Activity Level</Text>
        <View style={styles.chipRow}>
          {ACTIVITY_LEVELS.map((lvl) => {
            const active = activityLevel === lvl;
            return (
              <TouchableOpacity
                key={lvl}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setActivityLevel(lvl)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {lvl}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Daily Step Target</Text>
        <View style={styles.stepGoalCard}>
          <TouchableOpacity
            style={styles.roundBtn}
            onPress={() => setStepGoal((v) => Math.max(4000, v - 1000))}
          >
            <Ionicons name="remove" size={18} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View style={styles.stepGoalCenter}>
            <Text style={styles.stepGoalValue}>
              {stepGoal.toLocaleString()}
            </Text>
            <Text style={styles.stepGoalUnit}>steps / day</Text>
          </View>
          <TouchableOpacity
            style={styles.roundBtn}
            onPress={() => setStepGoal((v) => Math.min(25000, v + 1000))}
          >
            <Ionicons name="add" size={18} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        style={styles.saveBtn}
        onPress={handleSave}
        activeOpacity={0.88}
      >
        <Text style={styles.saveBtnText}>
          {isEditing ? 'Save Profile Changes' : 'Launch My Dashboard'}
        </Text>
        <Ionicons name="checkmark-circle" size={20} color={COLORS.bg} />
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
  return (
    <View style={styles.stepperCard}>
      <Text style={styles.stepperLabel}>{label}</Text>
      <Text style={styles.stepperVal}>
        {value} <Text style={styles.stepperUnit}>{unit}</Text>
      </Text>
      <View style={styles.stepperBtns}>
        <TouchableOpacity style={styles.miniBtn} onPress={onMinus}>
          <Ionicons name="remove" size={14} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.miniBtn} onPress={onPlus}>
          <Ionicons name="add" size={14} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: SPACING.xl,
    gap: SPACING.md,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bmiBadge: {
    backgroundColor: COLORS.emeraldGlow,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  bmiText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 48,
  },
  input: {
    flex: 1,
    color: COLORS.textPrimary,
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
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.lime,
    borderColor: COLORS.lime,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.bg,
    fontWeight: '800',
  },
  steppersRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  stepperCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    gap: 8,
  },
  stepperLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  stepperVal: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  stepperUnit: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  stepperBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  miniBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceAlt,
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
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: 10,
  },
  goalCardActive: {
    backgroundColor: COLORS.lime,
    borderColor: COLORS.lime,
  },
  goalText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  goalTextActive: {
    color: COLORS.bg,
  },
  stepGoalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
  },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepGoalCenter: {
    alignItems: 'center',
  },
  stepGoalValue: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.lime,
  },
  stepGoalUnit: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  saveBtn: {
    backgroundColor: COLORS.lime,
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
    color: COLORS.bg,
  },
});
