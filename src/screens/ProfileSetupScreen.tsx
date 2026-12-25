import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import {
  ActivityLevel,
  DietPreference,
  FitnessGoal,
  WorkoutLevel,
} from '../types/health';
import { RADIUS, SPACING } from '../theme/colors';
import {
  WHEEL_ITEM_HEIGHT,
  WheelOption,
  WheelPicker,
} from '../components/WheelPicker';
import { AnimatedThemeBackground } from '../components/AnimatedThemeBackground';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import { useAppContext } from '../context/AppContext';
import {
  ApiError,
  apiActivatePlan,
  apiGeneratePlan,
  apiUpdateProfile,
} from '../services/backendApi';

type Props = NativeStackScreenProps<RootStackParamList, 'ProfileSetup'>;

const TOTAL_STEPS = 7;

const DIET_OPTIONS: { label: string; value: DietPreference }[] = [
  { label: 'Balanced / Any', value: 'any' },
  { label: 'Vegetarian', value: 'vegetarian' },
  { label: 'Vegan', value: 'vegan' },
  { label: 'Non-Veg', value: 'non_vegetarian' },
];

const WORKOUT_LEVELS: { label: string; value: WorkoutLevel }[] = [
  { label: 'Beginner', value: 'beginner' },
  { label: 'Intermediate', value: 'intermediate' },
  { label: 'Advanced', value: 'advanced' },
];

const EQUIPMENT_OPTIONS: { label: string; value: string }[] = [
  { label: 'Dumbbells', value: 'dumbbells' },
  { label: 'Resistance Band', value: 'resistance_band' },
];

const SEX_OPTIONS: {
  value: 'Male' | 'Female' | 'Other';
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { value: 'Male', icon: 'male-outline' },
  { value: 'Female', icon: 'female-outline' },
  { value: 'Other', icon: 'person-outline' },
];

const GOALS: {
  label: FitnessGoal;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { label: 'Lose Weight', icon: 'flame-outline' },
  { label: 'Build Muscle', icon: 'barbell-outline' },
  { label: 'Improve Endurance', icon: 'walk-outline' },
  { label: 'Posture & Mobility', icon: 'body-outline' },
];

const ACTIVITY_OPTIONS: {
  value: ActivityLevel;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    value: 'Sedentary',
    description: 'Mostly sitting or desk work with minimal daily exercise.',
    icon: 'laptop-outline',
  },
  {
    value: 'Moderate',
    description: 'Light daily walks or 2–3 workouts per week.',
    icon: 'walk-outline',
  },
  {
    value: 'Active',
    description: 'Consistent daily movement and 4–5 workouts per week.',
    icon: 'bicycle-outline',
  },
  {
    value: 'Athlete',
    description: 'High-volume training or sport sessions 6+ days a week.',
    icon: 'flash-outline',
  },
];

function makeRangeOptions(min: number, max: number): WheelOption<number>[] {
  const list: WheelOption<number>[] = [];
  for (let i = min; i <= max; i += 1) {
    list.push({ label: `${i}`, value: i });
  }
  return list;
}

const AGE_OPTIONS = makeRangeOptions(14, 90);
const CM_WHOLE_OPTIONS = makeRangeOptions(120, 220);
const FT_WHOLE_OPTIONS = makeRangeOptions(4, 7);
const DEC_0_9_OPTIONS = makeRangeOptions(0, 9);
const INCH_0_11_OPTIONS = makeRangeOptions(0, 11);
const KG_WHOLE_OPTIONS = makeRangeOptions(35, 180);
const LBS_WHOLE_OPTIONS = makeRangeOptions(77, 396);

const HEIGHT_UNITS: WheelOption<'cm' | 'ft/in'>[] = [
  { label: 'cm', value: 'cm' },
  { label: 'ft/in', value: 'ft/in' },
];

const WEIGHT_UNITS: WheelOption<'kg' | 'lbs'>[] = [
  { label: 'kg', value: 'kg' },
  { label: 'lbs', value: 'lbs' },
];

export function ProfileSetupScreen({ navigation, route }: Props) {
  const { theme, profile, updateProfile, isDemoSession, syncAllFromBackend } =
    useAppContext();
  const isEditing = route.params?.isEditing ?? false;

  const [step, setStep] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>(
    profile.gender
  );
  const [age, setAge] = useState(profile.age);

  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft/in'>('cm');
  const [heightWhole, setHeightWhole] = useState(Math.round(profile.heightCm));
  const [heightDec, setHeightDec] = useState(0);

  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  const [weightWhole, setWeightWhole] = useState(Math.round(profile.weightKg));
  const [weightDec, setWeightDec] = useState(0);

  const [goal, setGoal] = useState<FitnessGoal>(profile.goal);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile.activityLevel
  );
  const [dietPreference, setDietPreference] = useState<DietPreference>(
    profile.dietPreference ?? 'any'
  );
  const [workoutLevel, setWorkoutLevel] = useState<WorkoutLevel>(
    profile.workoutLevel ?? 'beginner'
  );
  const [equipment, setEquipment] = useState<string[]>(profile.equipment ?? []);

  // Spring scale values for animated Goal & Activity cards
  const goalScales = useRef<Record<FitnessGoal, Animated.Value>>({
    'Lose Weight': new Animated.Value(1),
    'Build Muscle': new Animated.Value(1),
    'Improve Endurance': new Animated.Value(1),
    'Posture & Mobility': new Animated.Value(1),
  }).current;

  const activityScales = useRef<Record<ActivityLevel, Animated.Value>>({
    Sedentary: new Animated.Value(1),
    Moderate: new Animated.Value(1),
    Active: new Animated.Value(1),
    Athlete: new Animated.Value(1),
  }).current;

  // Animated progress segments along the top line
  const segmentAnims = useRef(
    Array.from({ length: TOTAL_STEPS }, (_, idx) => new Animated.Value(idx === 0 ? 1 : 0))
  ).current;

  const stageFade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel(
      segmentAnims.map((anim, idx) =>
        Animated.timing(anim, {
          toValue: idx <= step ? 1 : 0,
          duration: 260,
          useNativeDriver: false,
        })
      )
    ).start();

    stageFade.setValue(0.6);
    Animated.timing(stageFade, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [step, segmentAnims, stageFade]);

  const handleSelectGoal = (nextGoal: FitnessGoal) => {
    setGoal(nextGoal);
    const anim = goalScales[nextGoal];
    anim.setValue(0.93);
    Animated.spring(anim, {
      toValue: 1,
      friction: 4,
      tension: 140,
      useNativeDriver: true,
    }).start();
  };

  const handleSelectActivity = (nextActivity: ActivityLevel) => {
    setActivityLevel(nextActivity);
    const anim = activityScales[nextActivity];
    anim.setValue(0.94);
    Animated.spring(anim, {
      toValue: 1,
      friction: 4,
      tension: 140,
      useNativeDriver: true,
    }).start();
  };

  const normalizedHeightCm = useMemo(() => {
    if (heightUnit === 'cm') {
      return Number((heightWhole + heightDec / 10).toFixed(1));
    }
    const totalInches = heightWhole * 12 + heightDec;
    return Number((totalInches * 2.54).toFixed(1));
  }, [heightDec, heightUnit, heightWhole]);

  const normalizedWeightKg = useMemo(() => {
    if (weightUnit === 'kg') {
      return Number((weightWhole + weightDec / 10).toFixed(1));
    }
    const lbs = weightWhole + weightDec / 10;
    return Number((lbs * 0.453592).toFixed(1));
  }, [weightDec, weightUnit, weightWhole]);

  const bmi = useMemo(() => {
    const hM = normalizedHeightCm / 100;
    return (normalizedWeightKg / Math.max(0.5, hM * hM)).toFixed(1);
  }, [normalizedHeightCm, normalizedWeightKg]);

  const handleHeightUnitChange = (nextUnit: 'cm' | 'ft/in') => {
    if (nextUnit === heightUnit) return;
    if (nextUnit === 'ft/in') {
      const totalInches = Math.round(normalizedHeightCm / 2.54);
      const ft = Math.max(4, Math.min(7, Math.floor(totalInches / 12)));
      const inches = Math.max(0, Math.min(11, totalInches % 12));
      setHeightUnit('ft/in');
      setHeightWhole(ft);
      setHeightDec(inches);
    } else {
      const cmRounded = Math.max(
        120,
        Math.min(220, Math.round(normalizedHeightCm))
      );
      setHeightUnit('cm');
      setHeightWhole(cmRounded);
      setHeightDec(0);
    }
  };

  const handleWeightUnitChange = (nextUnit: 'kg' | 'lbs') => {
    if (nextUnit === weightUnit) return;
    if (nextUnit === 'lbs') {
      const lbs = Math.max(
        77,
        Math.min(396, Math.round(normalizedWeightKg / 0.453592))
      );
      setWeightUnit('lbs');
      setWeightWhole(lbs);
      setWeightDec(0);
    } else {
      const kg = Math.max(35, Math.min(180, Math.round(normalizedWeightKg)));
      setWeightUnit('kg');
      setWeightWhole(kg);
      setWeightDec(0);
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep((s) => s - 1);
      return;
    }
    if (isEditing) {
      navigation.goBack();
    } else {
      navigation.replace('Auth', { initialMode: 'login' });
    }
  };

  const handleFinish = async () => {
    const calorieBase =
      goal === 'Lose Weight' ? 1950 : goal === 'Build Muscle' ? 2450 : 2200;

    setIsSaving(true);
    try {
      let nextCalorieGoal = calorieBase;
      let nextWaterGoal = profile.waterGoalMl;
      let nextSleepGoal = profile.sleepGoalHours;
      let nextProtein = profile.proteinGoalG;
      let nextCarbs = profile.carbsGoalG;
      let nextFat = profile.fatGoalG;

      if (!isDemoSession) {
        try {
          const metricsRes = await apiUpdateProfile({
            gender: gender === 'Other' ? 'opt_out' : gender.toLowerCase(),
            age,
            height_cm: Math.round(normalizedHeightCm),
            weight_kg: Math.round(normalizedWeightKg),
            goal_type:
              goal === 'Lose Weight'
                ? 'fat_loss'
                : goal === 'Build Muscle'
                  ? 'muscle_gain'
                  : goal === 'Improve Endurance'
                    ? 'improve_endurance'
                    : 'posture_mobility',
            activity_level:
              activityLevel === 'Athlete'
                ? 'very_active'
                : activityLevel.toLowerCase(),
            workout_level: workoutLevel,
            dietary_prefs:
              dietPreference === 'any' ? {} : { diet_type: dietPreference },
            restrictions: profile.restrictions ?? [],
            equipment,
            ai_consent: true,
          });

          nextCalorieGoal = metricsRes.daily_calorie_target ?? calorieBase;
          nextWaterGoal = metricsRes.water_target_ml ?? profile.waterGoalMl;
          nextSleepGoal =
            metricsRes.sleep_target_hours ?? profile.sleepGoalHours;
          nextProtein =
            metricsRes.macro_targets?.protein_g ?? profile.proteinGoalG;
          nextCarbs = metricsRes.macro_targets?.carbs_g ?? profile.carbsGoalG;
          nextFat = metricsRes.macro_targets?.fats_g ?? profile.fatGoalG;

          if (metricsRes.is_eligible) {
            const newPlan = await apiGeneratePlan();
            if (newPlan?.id) {
              await apiActivatePlan(newPlan.id);
            }
          }
          await syncAllFromBackend();
        } catch (syncError) {
          Alert.alert(
            'Could not save your profile',
            syncError instanceof ApiError
              ? syncError.message
              : 'Could not reach the backend. Check the API URL and try again.'
          );
          return;
        }
      }

      updateProfile({
        gender,
        age,
        heightCm: Math.round(normalizedHeightCm),
        weightKg: Math.round(normalizedWeightKg),
        goal,
        activityLevel,
        dietPreference,
        workoutLevel,
        equipment,
        calorieGoal: nextCalorieGoal,
        waterGoalMl: nextWaterGoal,
        sleepGoalHours: nextSleepGoal,
        proteinGoalG: nextProtein,
        carbsGoalG: nextCarbs,
        fatGoalG: nextFat,
      });

      if (isEditing) {
        navigation.goBack();
      } else {
        navigation.replace('MainTabs');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const toggleEquipment = (item: string) => {
    setEquipment((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleNext = () => {
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
    } else {
      handleFinish();
    }
  };

  const stepTitles = [
    "What's your sex?",
    'How old are you?',
    "What's your height?",
    "What's your weight?",
    "What's your main goal?",
    "What's your activity level?",
    'Diet & workout setup',
  ];

  const stepBadges = [
    'Let’s personalize',
    'Nice start!',
    'Great!',
    'Almost there!',
    'Your focus',
    'Daily pace',
    'Final step!',
  ];

  return (
    <AnimatedThemeBackground>
      <SafeAreaView style={styles.safeArea}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={handleBack}
            style={[
              styles.iconCircle,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={19} color={theme.textPrimary} />
          </TouchableOpacity>

          <View style={styles.progressTrackRow}>
            {Array.from({ length: TOTAL_STEPS }).map((_, idx) => {
              const fillWidth = segmentAnims[idx].interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              });
              return (
                <View
                  key={`step-${idx}`}
                  style={[
                    styles.progressSegmentTrack,
                    { backgroundColor: theme.surfaceAlt },
                  ]}
                >
                  <Animated.View
                    style={[
                      styles.progressSegmentFill,
                      {
                        backgroundColor: theme.accent,
                        width: fillWidth,
                      },
                    ]}
                  />
                </View>
              );
            })}
          </View>

          <ThemeToggleButton style={styles.iconCircle} />
        </View>

        {/* Step Headline */}
        <View style={styles.questionHeader}>
          <View style={styles.badgeRow}>
            <View style={[styles.brandBadge, { backgroundColor: theme.accent }]}>
              <Ionicons name="pulse" size={15} color={theme.onAccent} />
            </View>
            <Text style={[styles.badgeLabel, { color: theme.textSecondary }]}>
              {stepBadges[step]}
            </Text>
          </View>
          <Text style={[styles.questionTitle, { color: theme.textPrimary }]}>
            {stepTitles[step]}
          </Text>
        </View>

        {/* Step Stage */}
        <Animated.View style={[styles.stageCenter, { opacity: stageFade }]}>
          {step === 0 ? (
            <View style={styles.sexList}>
              {SEX_OPTIONS.map((opt) => {
                const active = gender === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    activeOpacity={0.84}
                    onPress={() => setGender(opt.value)}
                    style={[
                      styles.sexCard,
                      {
                        backgroundColor: active
                          ? theme.accent
                          : theme.surface,
                        borderColor: active ? theme.accent : theme.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.sexIconCircle,
                        {
                          backgroundColor: active
                            ? theme.onAccent
                            : theme.surfaceAlt,
                        },
                      ]}
                    >
                      <Ionicons
                        name={opt.icon}
                        size={20}
                        color={active ? theme.accent : theme.textPrimary}
                      />
                    </View>
                    <Text
                      style={[
                        styles.sexTitle,
                        {
                          color: active ? theme.onAccent : theme.textPrimary,
                        },
                      ]}
                    >
                      {opt.value}
                    </Text>
                    <Ionicons
                      name={active ? 'checkmark-circle' : 'ellipse-outline'}
                      size={22}
                      color={active ? theme.onAccent : theme.textMuted}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}

          {step === 1 ? (
            <View style={styles.wheelStage}>
              <View
                pointerEvents="none"
                style={[styles.centerPillBand, { backgroundColor: theme.accent }]}
              />
              <View style={styles.wheelColumns}>
                <WheelPicker
                  key="age-wheel"
                  options={AGE_OPTIONS}
                  value={age}
                  onChange={setAge}
                  width={104}
                />
                <View style={styles.inlineCenterBox}>
                  <Text style={[styles.fixedUnit, { color: theme.onAccent }]}>
                    years
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          {step === 2 ? (
            <View style={styles.wheelStage}>
              <View
                pointerEvents="none"
                style={[styles.centerPillBand, { backgroundColor: theme.accent }]}
              />
              <View style={styles.wheelColumns}>
                <WheelPicker
                  key={`height-whole-${heightUnit}`}
                  options={
                    heightUnit === 'cm' ? CM_WHOLE_OPTIONS : FT_WHOLE_OPTIONS
                  }
                  value={heightWhole}
                  onChange={setHeightWhole}
                  width={84}
                />
                <View style={styles.inlineCenterBox}>
                  <Text
                    style={[styles.separatorGlyph, { color: theme.onAccent }]}
                  >
                    {heightUnit === 'cm' ? '.' : "'"}
                  </Text>
                </View>
                <WheelPicker
                  key={`height-dec-${heightUnit}`}
                  options={
                    heightUnit === 'cm' ? DEC_0_9_OPTIONS : INCH_0_11_OPTIONS
                  }
                  value={heightDec}
                  onChange={setHeightDec}
                  width={64}
                />
                <WheelPicker
                  key="height-unit"
                  options={HEIGHT_UNITS}
                  value={heightUnit}
                  onChange={handleHeightUnitChange}
                  width={86}
                />
              </View>
            </View>
          ) : null}

          {step === 3 ? (
            <View style={styles.weightStageWrap}>
              <View style={styles.wheelStage}>
                <View
                  pointerEvents="none"
                  style={[
                    styles.centerPillBand,
                    { backgroundColor: theme.accent },
                  ]}
                />
                <View style={styles.wheelColumns}>
                  <WheelPicker
                    key={`weight-whole-${weightUnit}`}
                    options={
                      weightUnit === 'kg' ? KG_WHOLE_OPTIONS : LBS_WHOLE_OPTIONS
                    }
                    value={weightWhole}
                    onChange={setWeightWhole}
                    width={84}
                  />
                  <View style={styles.inlineCenterBox}>
                    <Text
                      style={[styles.separatorGlyph, { color: theme.onAccent }]}
                    >
                      .
                    </Text>
                  </View>
                  <WheelPicker
                    key="weight-dec"
                    options={DEC_0_9_OPTIONS}
                    value={weightDec}
                    onChange={setWeightDec}
                    width={64}
                  />
                  <WheelPicker
                    key="weight-unit"
                    options={WEIGHT_UNITS}
                    value={weightUnit}
                    onChange={handleWeightUnitChange}
                    width={82}
                  />
                </View>
              </View>

              <View
                style={[
                  styles.bmiChip,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text
                  style={[styles.bmiChipText, { color: theme.textSecondary }]}
                >
                  Calculated BMI:{' '}
                  <Text style={{ color: theme.textPrimary, fontWeight: '800' }}>
                    {bmi}
                  </Text>
                </Text>
              </View>
            </View>
          ) : null}

          {step === 4 ? (
            <View style={styles.goalsGrid}>
              {GOALS.map((g) => {
                const active = goal === g.label;
                return (
                  <Animated.View
                    key={g.label}
                    style={[
                      styles.goalAnimatedWrap,
                      { transform: [{ scale: goalScales[g.label] }] },
                    ]}
                  >
                    <TouchableOpacity
                      activeOpacity={0.88}
                      onPress={() => handleSelectGoal(g.label)}
                      style={[
                        styles.goalCard,
                        {
                          backgroundColor: active
                            ? theme.accent
                            : theme.surface,
                          borderColor: active ? theme.accent : theme.border,
                        },
                      ]}
                    >
                      <View style={styles.goalTopRow}>
                        <View
                          style={[
                            styles.goalIconWrap,
                            {
                              backgroundColor: active
                                ? theme.onAccent
                                : theme.surfaceAlt,
                            },
                          ]}
                        >
                          <Ionicons
                            name={g.icon}
                            size={20}
                            color={active ? theme.accent : theme.textPrimary}
                          />
                        </View>
                        {active ? (
                          <Ionicons
                            name="checkmark-circle"
                            size={20}
                            color={theme.onAccent}
                          />
                        ) : null}
                      </View>
                      <Text
                        style={[
                          styles.goalText,
                          {
                            color: active ? theme.onAccent : theme.textPrimary,
                          },
                        ]}
                      >
                        {g.label}
                      </Text>
                    </TouchableOpacity>
                  </Animated.View>
                );
              })}
            </View>
          ) : null}

          {step === 5 ? (
            <View style={styles.activityList}>
              {ACTIVITY_OPTIONS.map((opt) => {
                const active = activityLevel === opt.value;
                return (
                  <Animated.View
                    key={opt.value}
                    style={{
                      transform: [{ scale: activityScales[opt.value] }],
                    }}
                  >
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => handleSelectActivity(opt.value)}
                      style={[
                        styles.activityCard,
                        {
                          backgroundColor: active
                            ? theme.accent
                            : theme.surface,
                          borderColor: active ? theme.accent : theme.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.activityIconCircle,
                          {
                            backgroundColor: active
                              ? theme.onAccent
                              : theme.surfaceAlt,
                          },
                        ]}
                      >
                        <Ionicons
                          name={opt.icon}
                          size={19}
                          color={active ? theme.accent : theme.textPrimary}
                        />
                      </View>
                      <View style={styles.activityTextCol}>
                        <Text
                          style={[
                            styles.activityTitle,
                            {
                              color: active ? theme.onAccent : theme.textPrimary,
                            },
                          ]}
                        >
                          {opt.value}
                        </Text>
                        <Text
                          style={[
                            styles.activityDesc,
                            {
                              color: active
                                ? 'rgba(18, 21, 16, 0.76)'
                                : theme.textSecondary,
                            },
                          ]}
                        >
                          {opt.description}
                        </Text>
                      </View>
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'ellipse-outline'}
                        size={21}
                        color={active ? theme.onAccent : theme.textMuted}
                      />
                    </TouchableOpacity>
                  </Animated.View>
                );
              })}
            </View>
          ) : null}

          {step === 6 ? (
            <View style={styles.prefsStage}>
              <Text style={[styles.prefLabel, { color: theme.textSecondary }]}>
                DIETARY PREFERENCE
              </Text>
              <View style={styles.prefGrid}>
                {DIET_OPTIONS.map((opt) => {
                  const active = dietPreference === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      style={[
                        styles.prefChip,
                        {
                          backgroundColor: active
                            ? theme.accent
                            : theme.surface,
                          borderColor: active ? theme.accent : theme.border,
                        },
                      ]}
                      onPress={() => setDietPreference(opt.value)}
                    >
                      <Text
                        style={[
                          styles.prefChipText,
                          {
                            color: active
                              ? theme.onAccent
                              : theme.textPrimary,
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.prefLabel, { color: theme.textSecondary }]}>
                WORKOUT EXPERIENCE
              </Text>
              <View style={styles.prefRow}>
                {WORKOUT_LEVELS.map((lvl) => {
                  const active = workoutLevel === lvl.value;
                  return (
                    <TouchableOpacity
                      key={lvl.value}
                      style={[
                        styles.prefChipRowItem,
                        {
                          backgroundColor: active
                            ? theme.contrastBg
                            : theme.surface,
                          borderColor: active
                            ? theme.contrastBg
                            : theme.border,
                        },
                      ]}
                      onPress={() => setWorkoutLevel(lvl.value)}
                    >
                      <Text
                        style={[
                          styles.prefChipText,
                          {
                            color: active
                              ? theme.onContrast
                              : theme.textPrimary,
                          },
                        ]}
                      >
                        {lvl.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.prefLabel, { color: theme.textSecondary }]}>
                EQUIPMENT AVAILABLE (OPTIONAL)
              </Text>
              <View style={styles.prefRow}>
                {EQUIPMENT_OPTIONS.map((eq) => {
                  const active = equipment.includes(eq.value);
                  return (
                    <TouchableOpacity
                      key={eq.value}
                      style={[
                        styles.prefChipRowItem,
                        {
                          backgroundColor: active
                            ? theme.accent
                            : theme.surface,
                          borderColor: active ? theme.accent : theme.border,
                        },
                      ]}
                      onPress={() => toggleEquipment(eq.value)}
                    >
                      <Text
                        style={[
                          styles.prefChipText,
                          {
                            color: active
                              ? theme.onAccent
                              : theme.textPrimary,
                          },
                        ]}
                      >
                        {eq.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={[styles.prefHint, { color: theme.textMuted }]}>
                Leave equipment unselected for bodyweight-only plans.
              </Text>
            </View>
          ) : null}
        </Animated.View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerNote, { color: theme.textSecondary }]}>
            We use this information to calculate and provide you with daily
            personalized recommendations.
          </Text>

          <TouchableOpacity
            style={[
              styles.nextBtn,
              { backgroundColor: theme.accent, opacity: isSaving ? 0.7 : 1 },
            ]}
            onPress={handleNext}
            disabled={isSaving}
            activeOpacity={0.86}
          >
            <Text style={[styles.nextBtnText, { color: theme.onAccent }]}>
              {isSaving
                ? 'SAVING PLAN...'
                : step === TOTAL_STEPS - 1
                  ? isEditing
                    ? 'SAVE PROFILE'
                    : 'FINISH'
                  : 'NEXT'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </AnimatedThemeBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrackRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 5,
  },
  progressSegmentTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressSegmentFill: {
    height: '100%',
    borderRadius: 2,
  },
  questionHeader: {
    alignItems: 'center',
    marginTop: SPACING.lg,
    gap: SPACING.md,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  questionTitle: {
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  stageCenter: {
    flex: 1,
    justifyContent: 'center',
  },
  sexList: {
    gap: SPACING.md,
  },
  sexCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  sexIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sexTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
  },
  wheelStage: {
    width: '100%',
    height: WHEEL_ITEM_HEIGHT * 5,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  centerPillBand: {
    position: 'absolute',
    left: 8,
    right: 8,
    top: WHEEL_ITEM_HEIGHT * 2,
    height: WHEEL_ITEM_HEIGHT,
    borderRadius: RADIUS.pill,
  },
  wheelColumns: {
    height: WHEEL_ITEM_HEIGHT * 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineCenterBox: {
    height: WHEEL_ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  separatorGlyph: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '800',
    marginHorizontal: 2,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  fixedUnit: {
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '800',
    marginLeft: 6,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  weightStageWrap: {
    alignItems: 'center',
    gap: SPACING.lg,
  },
  bmiChip: {
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  bmiChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  goalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  goalAnimatedWrap: {
    width: '47.5%',
  },
  goalCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    minHeight: 132,
    justifyContent: 'space-between',
  },
  goalTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  goalIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalText: {
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 20,
  },
  activityList: {
    gap: SPACING.sm + 2,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.md + 2,
    gap: SPACING.md,
  },
  activityIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityTextCol: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  activityDesc: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  prefsStage: {
    gap: SPACING.md,
  },
  prefLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
    marginTop: SPACING.xs,
  },
  prefGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  prefChip: {
    width: '48.5%',
    paddingVertical: 13,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  prefRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  prefChipRowItem: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  prefChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  prefHint: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 2,
  },
  footer: {
    gap: SPACING.md,
    alignItems: 'center',
  },
  footerNote: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    maxWidth: 300,
  },
  nextBtn: {
    width: '100%',
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtnText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
});
