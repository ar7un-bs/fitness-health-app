import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { MealCategory } from '../types/health';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { RingProgress } from '../components/RingProgress';
import { useAppContext } from '../context/AppContext';

type DietNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'DietPlan'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function DietPlanScreen() {
  const navigation = useNavigation<DietNavProp>();
  const { theme, profile, meals, toggleMealCompleted, addCustomMeal } =
    useAppContext();
  const [showAddForm, setShowAddForm] = useState(false);
  const [mealName, setMealName] = useState('');
  const [mealCalories, setMealCalories] = useState('320');
  const [mealCategory, setMealCategory] = useState<MealCategory>('Snack');

  const totals = useMemo(() => {
    const logged = meals.filter((m) => m.completed);
    return {
      calories: logged.reduce((s, m) => s + m.calories, 0),
      protein: logged.reduce((s, m) => s + m.proteinG, 0),
      carbs: logged.reduce((s, m) => s + m.carbsG, 0),
      fat: logged.reduce((s, m) => s + m.fatG, 0),
    };
  }, [meals]);

  const calorieProgress = Math.min(1, totals.calories / profile.calorieGoal);

  const handleQuickAdd = () => {
    if (!mealName.trim()) return;
    const cal = Math.max(50, parseInt(mealCalories, 10) || 250);
    addCustomMeal({
      name: mealName.trim(),
      category: mealCategory,
      calories: cal,
      proteinG: Math.round((cal * 0.25) / 4),
      carbsG: Math.round((cal * 0.45) / 4),
      fatG: Math.round((cal * 0.3) / 9),
    });
    setMealName('');
    setShowAddForm(false);
  };

  return (
    <ScreenContainer
      title="Diet Plan"
      subtitle="Daily calorie budget & macro balance"
      hasFloatingDock
      showThemeToggle
      rightElement={
        <TouchableOpacity
          style={[styles.scanChip, { backgroundColor: theme.accent }]}
          onPress={() => navigation.navigate('FoodScanner')}
        >
          <Ionicons name="scan-outline" size={15} color={theme.onAccent} />
          <Text style={[styles.scanChipText, { color: theme.onAccent }]}>
            Scan
          </Text>
        </TouchableOpacity>
      }
    >
      <View
        style={[
          styles.summaryCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <RingProgress
          size={112}
          strokeWidth={10}
          progress={calorieProgress}
          color={theme.accent}
        >
          <Text style={[styles.calVal, { color: theme.textPrimary }]}>
            {totals.calories}
          </Text>
          <Text style={[styles.calSub, { color: theme.textSecondary }]}>
            kcal
          </Text>
        </RingProgress>

        <View style={styles.macrosCol}>
          <Text style={[styles.budgetText, { color: theme.textSecondary }]}>
            Target {profile.calorieGoal} •{' '}
            <Text style={{ color: theme.textPrimary, fontWeight: '800' }}>
              {Math.max(0, profile.calorieGoal - totals.calories)} left
            </Text>
          </Text>

          <MacroBar
            label="Protein"
            value={totals.protein}
            target={profile.proteinGoalG}
            color={theme.accent}
          />
          <MacroBar
            label="Carbs"
            value={totals.carbs}
            target={240}
            color={theme.barMuted}
          />
          <MacroBar
            label="Fats"
            value={totals.fat}
            target={75}
            color={theme.textSecondary}
          />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Today&apos;s Meals
        </Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: theme.contrastBg }]}
          onPress={() => setShowAddForm((prev) => !prev)}
        >
          <Ionicons
            name={showAddForm ? 'close' : 'add'}
            size={15}
            color={theme.onContrast}
          />
          <Text style={[styles.addBtnText, { color: theme.onContrast }]}>
            {showAddForm ? 'Cancel' : 'Log Meal'}
          </Text>
        </TouchableOpacity>
      </View>

      {showAddForm ? (
        <View
          style={[
            styles.formCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <TextInput
            value={mealName}
            onChangeText={setMealName}
            placeholder="Meal name (e.g. Tuna Wrap)"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: theme.bgElevated,
                borderColor: theme.border,
                color: theme.textPrimary,
              },
            ]}
          />
          <View style={styles.formRow}>
            <TextInput
              value={mealCalories}
              onChangeText={setMealCalories}
              keyboardType="numeric"
              placeholder="Calories"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  flex: 1,
                  backgroundColor: theme.bgElevated,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                },
              ]}
            />
            <TouchableOpacity
              style={[styles.saveMealBtn, { backgroundColor: theme.accent }]}
              onPress={handleQuickAdd}
            >
              <Text style={[styles.saveMealText, { color: theme.onAccent }]}>
                Add Meal
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.catRow}>
            {(['Breakfast', 'Lunch', 'Snack', 'Dinner'] as const).map((cat) => {
              const active = mealCategory === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: active
                        ? theme.contrastBg
                        : theme.bgElevated,
                    },
                  ]}
                  onPress={() => setMealCategory(cat)}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      {
                        color: active
                          ? theme.onContrast
                          : theme.textSecondary,
                      },
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : null}

      <View style={styles.mealsList}>
        {meals.map((meal) => (
          <TouchableOpacity
            key={meal.id}
            style={[
              styles.mealCard,
              {
                backgroundColor: theme.surface,
                borderColor: meal.completed ? theme.accent : theme.border,
              },
            ]}
            onPress={() => toggleMealCompleted(meal.id)}
            activeOpacity={0.82}
          >
            <View style={styles.mealLeft}>
              <View
                style={[
                  styles.checkBox,
                  { borderColor: theme.borderLight },
                  meal.completed && {
                    backgroundColor: theme.accent,
                    borderColor: theme.accent,
                  },
                ]}
              >
                {meal.completed ? (
                  <Ionicons name="checkmark" size={14} color={theme.onAccent} />
                ) : null}
              </View>
              <View style={styles.mealInfo}>
                <View style={styles.mealTop}>
                  <Text
                    style={[styles.mealCat, { color: theme.textSecondary }]}
                  >
                    {meal.category}
                  </Text>
                  <Text style={[styles.mealTime, { color: theme.textMuted }]}>
                    {meal.time}
                  </Text>
                </View>
                <Text style={[styles.mealName, { color: theme.textPrimary }]}>
                  {meal.name}
                </Text>
                <Text
                  style={[styles.mealMacros, { color: theme.textSecondary }]}
                >
                  P {meal.proteinG}g • C {meal.carbsG}g • F {meal.fatG}g
                </Text>
              </View>
            </View>
            <Text style={[styles.mealCal, { color: theme.textPrimary }]}>
              {meal.calories} kcal
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScreenContainer>
  );
}

function MacroBar({
  label,
  value,
  target,
  color,
}: {
  label: string;
  value: number;
  target: number;
  color: string;
}) {
  const { theme } = useAppContext();
  const pct = Math.min(100, Math.round((value / target) * 100));
  return (
    <View style={styles.macroRow}>
      <View style={styles.macroLabels}>
        <Text style={[styles.macroName, { color: theme.textSecondary }]}>
          {label}
        </Text>
        <Text style={[styles.macroNums, { color: theme.textPrimary }]}>
          {value}g / {target}g
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: theme.surfaceAlt }]}>
        <View
          style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scanChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  scanChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  calVal: {
    fontSize: 20,
    fontWeight: '800',
  },
  calSub: { fontSize: 11 },
  macrosCol: {
    flex: 1,
    gap: 8,
  },
  budgetText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  macroRow: { gap: 4 },
  macroLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroName: {
    fontSize: 11,
    fontWeight: '600',
  },
  macroNums: {
    fontSize: 11,
    fontWeight: '700',
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  formCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  input: {
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    height: 44,
    fontSize: 14,
  },
  formRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  saveMealBtn: {
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
  },
  saveMealText: {
    fontSize: 13,
    fontWeight: '800',
  },
  catRow: {
    flexDirection: 'row',
    gap: 6,
  },
  catChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  catChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  mealsList: { gap: SPACING.sm },
  mealCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  mealLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
  },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealInfo: { flex: 1 },
  mealTop: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  mealCat: {
    fontSize: 11,
    fontWeight: '700',
  },
  mealTime: { fontSize: 11 },
  mealName: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  mealMacros: {
    fontSize: 11,
    marginTop: 2,
  },
  mealCal: {
    fontSize: 13,
    fontWeight: '800',
    marginLeft: SPACING.sm,
  },
});
