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
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { SCANNED_FOOD_PRESETS } from '../data/mockData';
import { useAppContext } from '../context/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'FoodScanner'>;

export function FoodScannerScreen({ navigation }: Props) {
  const { theme, addScannedFood } = useAppContext();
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
    }, 600);
  };

  const handleAddToDiet = () => {
    addScannedFood(currentFood, mealCategory);
    setAddedBanner(true);
  };

  const laserTranslateY = laserAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 162],
  });

  return (
    <ScreenContainer
      title="Food Scanner"
      subtitle="AI meal & barcode nutrition detection"
      onBack={() => navigation.goBack()}
      showThemeToggle
      rightElement={
        <TouchableOpacity
          style={[styles.camToggle, { backgroundColor: theme.contrastBg }]}
          onPress={handleToggleCamera}
        >
          <Ionicons
            name={useLiveCamera ? 'videocam' : 'camera-outline'}
            size={15}
            color={theme.onContrast}
          />
          <Text style={[styles.camToggleText, { color: theme.onContrast }]}>
            {useLiveCamera ? 'Demo' : 'Live'}
          </Text>
        </TouchableOpacity>
      }
    >
      <View
        style={[
          styles.modeSwitch,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        {(['AI Meal', 'Barcode'] as const).map((m) => {
          const active = scanMode === m;
          return (
            <TouchableOpacity
              key={m}
              style={[
                styles.modeTab,
                active && { backgroundColor: theme.accent },
              ]}
              onPress={() => setScanMode(m)}
            >
              <Text
                style={[
                  styles.modeText,
                  { color: active ? theme.onAccent : theme.textSecondary },
                ]}
              >
                {m}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View
        style={[
          styles.viewfinderWrap,
          { backgroundColor: theme.bgElevated, borderColor: theme.border },
        ]}
      >
        {useLiveCamera && permission?.granted && Platform.OS !== 'web' ? (
          <CameraView style={styles.cameraFeed} facing="back" />
        ) : (
          <View
            style={[styles.simulatedFeed, { backgroundColor: theme.bgElevated }]}
          >
            <Ionicons name="restaurant" size={40} color={theme.textMuted} />
            <Text style={[styles.simLabel, { color: theme.textSecondary }]}>
              {scanMode === 'AI Meal'
                ? 'AI Plate Recognition Frame'
                : `Barcode Scanner • ${currentFood.barcode}`}
            </Text>
          </View>
        )}

        <View style={styles.reticleOverlay}>
          <View
            style={[styles.corner, styles.tl, { borderColor: theme.accent }]}
          />
          <View
            style={[styles.corner, styles.tr, { borderColor: theme.accent }]}
          />
          <View
            style={[styles.corner, styles.bl, { borderColor: theme.accent }]}
          />
          <View
            style={[styles.corner, styles.br, { borderColor: theme.accent }]}
          />

          <Animated.View
            style={[
              styles.laserLine,
              {
                backgroundColor: theme.accent,
                transform: [{ translateY: laserTranslateY }],
              },
            ]}
          />
        </View>

        <TouchableOpacity
          style={[styles.captureBtn, { backgroundColor: theme.accent }]}
          onPress={handleTriggerScan}
          activeOpacity={0.85}
        >
          <Ionicons
            name={isScanning ? 'hourglass-outline' : 'scan'}
            size={17}
            color={theme.onAccent}
          />
          <Text style={[styles.captureText, { color: theme.onAccent }]}>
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
              style={[
                styles.presetDot,
                {
                  backgroundColor: active ? theme.contrastBg : theme.surface,
                  borderColor: active ? theme.contrastBg : theme.border,
                },
              ]}
              onPress={() => {
                setSelectedIndex(idx);
                setAddedBanner(false);
              }}
            >
              <Text
                style={[
                  styles.presetNum,
                  { color: active ? theme.onContrast : theme.textSecondary },
                ]}
              >
                #{idx + 1}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View
        style={[
          styles.resultCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.resultTop}>
          <View style={styles.resultTitleCol}>
            <Text style={[styles.confidence, { color: theme.textSecondary }]}>
              {currentFood.confidence}
            </Text>
            <Text style={[styles.foodName, { color: theme.textPrimary }]}>
              {currentFood.name}
            </Text>
            <Text style={[styles.serving, { color: theme.textSecondary }]}>
              {currentFood.serving}
            </Text>
          </View>
          <View
            style={[styles.scoreBadge, { backgroundColor: theme.accent }]}
          >
            <Text style={[styles.scoreNum, { color: theme.onAccent }]}>
              {currentFood.healthScore}
            </Text>
            <Text style={[styles.scoreLabel, { color: theme.onAccent }]}>
              Score
            </Text>
          </View>
        </View>

        <View style={styles.macroGrid}>
          <MacroTile label="Calories" value={`${currentFood.calories}`} unit="kcal" />
          <MacroTile label="Protein" value={`${currentFood.proteinG}g`} unit="" />
          <MacroTile label="Carbs" value={`${currentFood.carbsG}g`} unit="" />
          <MacroTile label="Fat" value={`${currentFood.fatG}g`} unit="" />
        </View>

        <View style={styles.tagsRow}>
          {currentFood.tags.map((tag) => (
            <View
              key={tag}
              style={[styles.tag, { backgroundColor: theme.surfaceAlt }]}
            >
              <Text style={[styles.tagText, { color: theme.textSecondary }]}>
                {tag}
              </Text>
            </View>
          ))}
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
                    styles.catText,
                    { color: active ? theme.onContrast : theme.textSecondary },
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: theme.accent }]}
          onPress={handleAddToDiet}
          activeOpacity={0.86}
        >
          <Ionicons name="add-circle" size={18} color={theme.onAccent} />
          <Text style={[styles.addBtnText, { color: theme.onAccent }]}>
            Add to {mealCategory} Plan
          </Text>
        </TouchableOpacity>

        {addedBanner ? (
          <View
            style={[styles.addedToast, { backgroundColor: theme.accentSoft }]}
          >
            <Ionicons
              name="checkmark-circle"
              size={16}
              color={theme.textPrimary}
            />
            <Text style={[styles.addedToastText, { color: theme.textPrimary }]}>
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
}: {
  label: string;
  value: string;
  unit: string;
}) {
  const { theme } = useAppContext();
  return (
    <View
      style={[
        styles.macroTile,
        { backgroundColor: theme.bgElevated, borderColor: theme.border },
      ]}
    >
      <Text style={[styles.macroTileLabel, { color: theme.textSecondary }]}>
        {label}
      </Text>
      <Text style={[styles.macroTileVal, { color: theme.textPrimary }]}>
        {value}
        {unit ? (
          <Text style={[styles.macroTileUnit, { color: theme.textMuted }]}>
            {' '}
            {unit}
          </Text>
        ) : null}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  camToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  camToggleText: {
    fontSize: 11,
    fontWeight: '700',
  },
  modeSwitch: {
    flexDirection: 'row',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    padding: 4,
    marginBottom: SPACING.md,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  modeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  viewfinderWrap: {
    height: 224,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    borderWidth: 1,
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  cameraFeed: { ...StyleSheet.absoluteFill },
  simulatedFeed: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  simLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  reticleOverlay: {
    flex: 1,
    margin: SPACING.lg,
  },
  corner: {
    position: 'absolute',
    width: 22,
    height: 22,
  },
  tl: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 8,
  },
  tr: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 8,
  },
  bl: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 8,
  },
  br: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 8,
  },
  laserLine: { height: 2 },
  captureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    margin: SPACING.md,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
  },
  captureText: {
    fontSize: 13,
    fontWeight: '800',
  },
  presetsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  presetDot: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  presetNum: {
    fontSize: 11,
    fontWeight: '700',
  },
  resultCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  resultTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  resultTitleCol: { flex: 1 },
  confidence: {
    fontSize: 11,
    fontWeight: '700',
  },
  foodName: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  serving: {
    fontSize: 12,
    marginTop: 2,
  },
  scoreBadge: {
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  scoreNum: {
    fontSize: 18,
    fontWeight: '800',
  },
  scoreLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  macroGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  macroTile: {
    flex: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm,
    alignItems: 'center',
  },
  macroTileLabel: { fontSize: 10 },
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
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 11,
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
    alignItems: 'center',
  },
  catText: {
    fontSize: 11,
    fontWeight: '700',
  },
  addBtn: {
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
  },
  addedToast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  addedToastText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
