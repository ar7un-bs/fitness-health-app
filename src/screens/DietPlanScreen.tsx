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
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { RingProgress } from '../components/RingProgress';
import { useAppContext } from '../context/AppContext';

type DietNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'DietPlan'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function DietPlanScreen() {
  const navigation = useNavigation<DietNavProp>();
  const { profile, meals, toggleMealCompleted, addCustomMeal } = useAppContext();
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
      subtitle="Daily macro targets & meal schedule"
      rightElement={
        <TouchableOpacity
          style={styles.scanChip}
          onPress={() => navigation.navigate('FoodScanner')}
        >
          <Ionicons name="scan-outline" size={16} color={COLORS.bg} />
          <Text style={styles.scanChipText}>Scan</Text>
        </TouchableOpacity>
      }
    >
      <View style={styles.summaryCard}>
        <RingProgress
          size={112}
          strokeWidth={10}
          progress={calorieProgress}
          color={COLORS.emerald}
        >
          <Text style={styles.calVal}>{totals.calories}</Text>
          <Text style={styles.calSub}>kcal</Text>
        </RingProgress>

        <View style={styles.macrosCol}>
          <Text style={styles.budgetText}>
            Target: {profile.calorieGoal} kcal •{' '}
            <Text style={{ color: COLORS.emerald }}>
              {Math.max(0, profile.calorieGoal - totals.calories)} left
            </Text>
          </Text>

          <MacroBar
            label="Protein"
            value={totals.protein}
            target={profile.proteinGoalG}
            color={COLORS.lime}
          />
          <MacroBar
            label="Carbs"
            value={totals.carbs}
            target={240}
            color={COLORS.cyan}
          />
          <MacroBar
            label="Fats"
            value={totals.fat}
            target={75}
            color={COLORS.amber}
          />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today&apos;s Meals</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setShowAddForm((prev) => !prev)}
        >
          <Ionicons
            name={showAddForm ? 'close' : 'add'}
            size={16}
            color={COLORS.lime}
          />
          <Text style={styles.addBtnText}>
            {showAddForm ? 'Cancel' : 'Log Meal'}
          </Text>
        </TouchableOpacity>
      </View>

      {showAddForm ? (
        <View style={styles.formCard}>
          <TextInput
            value={mealName}
            onChangeText={setMealName}
            placeholder="Meal name (e.g. Tuna Wrap)"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
          <View style={styles.formRow}>
            <TextInput
              value={mealCalories}
              onChangeText={setMealCalories}
              keyboardType="numeric"
              placeholder="Calories"
              placeholderTextColor={COLORS.textMuted}
              style={[styles.input, { flex: 1 }]}
            />
            <TouchableOpacity style={styles.saveMealBtn} onPress={handleQuickAdd}>
              <Text style={styles.saveMealText}>Add Meal</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.catRow}>
            {(['Breakfast', 'Lunch', 'Snack', 'Dinner'] as const).map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[styles.catChip, mealCategory === cat && styles.catChipActive]}
                onPress={() => setMealCategory(cat)}
              >
                <Text
                  style={[
                    styles.catChipText,
                    mealCategory === cat && styles.catChipTextActive,
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.mealsList}>
        {meals.map((meal) => (
          <TouchableOpacity
            key={meal.id}
            style={[styles.mealCard, meal.completed && styles.mealCardDone]}
            onPress={() => toggleMealCompleted(meal.id)}
            activeOpacity={0.82}
          >
            <View style={styles.mealLeft}>
              <View
                style={[
                  styles.checkBox,
                  meal.completed && {
                    backgroundColor: COLORS.emerald,
                    borderColor: COLORS.emerald,
                  },
                ]}
              >
                {meal.completed ? (
                  <Ionicons name="checkmark" size={14} color={COLORS.bg} />
                ) : null}
              </View>
              <View style={styles.mealInfo}>
                <View style={styles.mealTop}>
                  <Text style={styles.mealCat}>{meal.category}</Text>
                  <Text style={styles.mealTime}>{meal.time}</Text>
                </View>
                <Text style={styles.mealName}>{meal.name}</Text>
                <Text style={styles.mealMacros}>
                  P {meal.proteinG}g • C {meal.carbsG}g • F {meal.fatG}g
                </Text>
              </View>
            </View>
            <Text style={styles.mealCal}>{meal.calories} kcal</Text>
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
  const pct = Math.min(100, Math.round((value / target) * 100));
  return (
    <View style={styles.macroRow}>
      <View style={styles.macroLabels}>
        <Text style={styles.macroName}>{label}</Text>
        <Text style={styles.macroNums}>
          {value}g / {target}g
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scanChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.lime,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  scanChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.bg,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  calVal: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  calSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  macrosCol: {
    flex: 1,
    gap: 8,
  },
  budgetText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  macroRow: {
    gap: 4,
  },
  macroLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroName: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  macroNums: {
    fontSize: 11,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.surfaceAlt,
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
    color: COLORS.textPrimary,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.limeGlow,
    borderWidth: 1,
    borderColor: COLORS.lime,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.lime,
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.md,
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  input: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    height: 44,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  formRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  saveMealBtn: {
    backgroundColor: COLORS.lime,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
  },
  saveMealText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.bg,
  },
  catRow: {
    flexDirection: 'row',
    gap: 6,
  },
  catChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
  },
  catChipActive: {
    backgroundColor: COLORS.emerald,
  },
  catChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  catChipTextActive: {
    color: COLORS.bg,
    fontWeight: '800',
  },
  mealsList: {
    gap: SPACING.sm,
  },
  mealCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  mealCardDone: {
    borderColor: 'rgba(16, 229, 137, 0.35)',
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
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealInfo: {
    flex: 1,
  },
  mealTop: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  mealCat: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  mealTime: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  mealName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  mealMacros: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  mealCal: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginLeft: SPACING.sm,
  },
});
