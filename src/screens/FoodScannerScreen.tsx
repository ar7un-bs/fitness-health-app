import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import { MealCategory } from '../types/health';
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { SCANNED_FOOD_PRESETS } from '../data/mockData';
import { useAppContext } from '../context/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'FoodScanner'>;

export function FoodScannerScreen({ navigation }: Props) {
  const { addScannedFood } = useAppContext();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanMode, setScanMode] = useState<'AI Meal' | 'Barcode'>('AI Meal');
  const [useLiveCamera, setUseLiveCamera] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [addedBanner, setAddedBanner] = useState(false);
  const [mealCategory, setMealCategory] = useState<MealCategory>('Lunch');

  const laserAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(laserAnim, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: true,
        }),
        Animated.timing(laserAnim, {
          toValue: 0,
          duration: 1400,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [laserAnim]);

  const currentFood = SCANNED_FOOD_PRESETS[selectedIndex];

  const handleToggleCamera = async () => {
    if (useLiveCamera) {
      setUseLiveCamera(false);
      return;
    }
    if (!permission?.granted) {
      const res = await requestPermission();
      if (res.granted) {
        setUseLiveCamera(true);
      }
      return;
    }
    setUseLiveCamera(true);
  };

  const handleTriggerScan = () => {
    setIsScanning(true);
    setAddedBanner(false);
    setTimeout(() => {
      setSelectedIndex((prev) => (prev + 1) % SCANNED_FOOD_PRESETS.length);
      setIsScanning(false);
    }, 650);
  };

  const handleAddToDiet = () => {
    addScannedFood(currentFood, mealCategory);
    setAddedBanner(true);
  };

  const laserTranslateY = laserAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 168],
  });

  return (
    <ScreenContainer
      title="Food Scanner"
      subtitle="Instant AI meal & barcode nutrition detection"
      onBack={() => navigation.goBack()}
      rightElement={
        <TouchableOpacity style={styles.camToggle} onPress={handleToggleCamera}>
          <Ionicons
            name={useLiveCamera ? 'videocam' : 'camera-outline'}
            size={16}
            color={COLORS.lime}
          />
          <Text style={styles.camToggleText}>
            {useLiveCamera ? 'Demo View' : 'Live Cam'}
          </Text>
        </TouchableOpacity>
      }
    >
      <View style={styles.modeSwitch}>
        {(['AI Meal', 'Barcode'] as const).map((m) => {
          const active = scanMode === m;
          return (
            <TouchableOpacity
              key={m}
              style={[styles.modeTab, active && styles.modeTabActive]}
              onPress={() => setScanMode(m)}
            >
              <Text style={[styles.modeText, active && styles.modeTextActive]}>
                {m}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.viewfinderWrap}>
        {useLiveCamera && permission?.granted && Platform.OS !== 'web' ? (
          <CameraView style={styles.cameraFeed} facing="back" />
        ) : (
          <View style={styles.simulatedFeed}>
            <Ionicons name="restaurant" size={44} color={COLORS.borderLight} />
            <Text style={styles.simLabel}>
              {scanMode === 'AI Meal'
                ? 'AI Plate Recognition Frame'
                : `Barcode Scanner • ${currentFood.barcode}`}
            </Text>
          </View>
        )}

        <View style={styles.reticleOverlay}>
          <View style={[styles.corner, styles.tl]} />
          <View style={[styles.corner, styles.tr]} />
          <View style={[styles.corner, styles.bl]} />
          <View style={[styles.corner, styles.br]} />

          <Animated.View
            style={[
              styles.laserLine,
              { transform: [{ translateY: laserTranslateY }] },
            ]}
          />
        </View>

        <TouchableOpacity
          style={styles.captureBtn}
          onPress={handleTriggerScan}
          activeOpacity={0.85}
        >
          <Ionicons
            name={isScanning ? 'hourglass-outline' : 'scan'}
            size={18}
            color={COLORS.bg}
          />
          <Text style={styles.captureText}>
            {isScanning ? 'Analyzing Nutrition...' : 'Scan Sample Food'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.presetsRow}>
        {SCANNED_FOOD_PRESETS.map((preset, idx) => {
          const active = idx === selectedIndex;
          return (
            <TouchableOpacity
              key={preset.id}
              style={[styles.presetDot, active && styles.presetDotActive]}
              onPress={() => {
                setSelectedIndex(idx);
                setAddedBanner(false);
              }}
            >
              <Text
                style={[styles.presetNum, active && styles.presetNumActive]}
              >
                #{idx + 1}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.resultCard}>
        <View style={styles.resultTop}>
          <View style={styles.resultTitleCol}>
            <Text style={styles.confidence}>{currentFood.confidence}</Text>
            <Text style={styles.foodName}>{currentFood.name}</Text>
            <Text style={styles.serving}>{currentFood.serving}</Text>
          </View>
          <View style={styles.scoreBadge}>
            <Text style={styles.scoreNum}>{currentFood.healthScore}</Text>
            <Text style={styles.scoreLabel}>Score</Text>
          </View>
        </View>

        <View style={styles.macroGrid}>
          <MacroTile label="Calories" value={`${currentFood.calories}`} unit="kcal" color={COLORS.lime} />
          <MacroTile label="Protein" value={`${currentFood.proteinG}g`} unit="" color={COLORS.emerald} />
          <MacroTile label="Carbs" value={`${currentFood.carbsG}g`} unit="" color={COLORS.cyan} />
          <MacroTile label="Fat" value={`${currentFood.fatG}g`} unit="" color={COLORS.amber} />
        </View>

        <View style={styles.tagsRow}>
          {currentFood.tags.map((tag) => (
            <View key={tag} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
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
                  styles.catText,
                  mealCategory === cat && styles.catTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={styles.addBtn}
          onPress={handleAddToDiet}
          activeOpacity={0.86}
        >
          <Ionicons name="add-circle" size={18} color={COLORS.bg} />
          <Text style={styles.addBtnText}>Add to {mealCategory} Plan</Text>
        </TouchableOpacity>

        {addedBanner ? (
          <View style={styles.addedToast}>
            <Ionicons name="checkmark-circle" size={16} color={COLORS.emerald} />
            <Text style={styles.addedToastText}>
              Added to your Diet Plan ({mealCategory}).
            </Text>
          </View>
        ) : null}
      </View>
    </ScreenContainer>
  );
}

function MacroTile({
  label,
  value,
  unit,
  color,
}: {
  label: string;
  value: string;
  unit: string;
  color: string;
}) {
  return (
    <View style={styles.macroTile}>
      <Text style={styles.macroTileLabel}>{label}</Text>
      <Text style={[styles.macroTileVal, { color }]}>
        {value}
        {unit ? <Text style={styles.macroTileUnit}> {unit}</Text> : null}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  camToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.limeGlow,
    borderWidth: 1,
    borderColor: COLORS.lime,
  },
  camToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.lime,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    marginBottom: SPACING.md,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  modeTabActive: {
    backgroundColor: COLORS.lime,
  },
  modeText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modeTextActive: {
    color: COLORS.bg,
  },
  viewfinderWrap: {
    height: 230,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  cameraFeed: {
    ...StyleSheet.absoluteFill,
  },
  simulatedFeed: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0E141F',
  },
  simLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  reticleOverlay: {
    flex: 1,
    margin: SPACING.lg,
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: COLORS.lime,
  },
  tl: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 8 },
  tr: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 8 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 8 },
  br: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 8 },
  laserLine: {
    height: 2,
    backgroundColor: COLORS.lime,
    shadowColor: COLORS.lime,
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
  captureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.lime,
    margin: SPACING.md,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
  },
  captureText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.bg,
  },
  presetsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  presetDot: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  presetDotActive: {
    borderColor: COLORS.lime,
    backgroundColor: COLORS.limeGlow,
  },
  presetNum: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  presetNumActive: {
    color: COLORS.lime,
  },
  resultCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  resultTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  resultTitleCol: {
    flex: 1,
  },
  confidence: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  foodName: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  serving: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  scoreBadge: {
    backgroundColor: COLORS.emeraldGlow,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  scoreNum: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.emerald,
  },
  scoreLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  macroGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  macroTile: {
    flex: 1,
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.sm,
    alignItems: 'center',
  },
  macroTileLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  macroTileVal: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  macroTileUnit: {
    fontSize: 10,
    fontWeight: '600',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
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
  catText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  catTextActive: {
    color: COLORS.bg,
    fontWeight: '800',
  },
  addBtn: {
    backgroundColor: COLORS.lime,
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.bg,
  },
  addedToast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.emeraldGlow,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  addedToastText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.emerald,
  },
});
