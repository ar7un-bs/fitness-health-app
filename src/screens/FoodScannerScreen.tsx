import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import { BackendFoodItem, MealCategory } from '../types/health';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { SCANNED_FOOD_PRESETS } from '../data/mockData';
import { useAppContext } from '../context/AppContext';
import {
  ApiError,
  apiCreateAnalysisJob,
  apiGetAnalysisJob,
  apiRequestUploadUrl,
  apiSearchFoods,
  apiUploadMediaBytes,
} from '../services/backendApi';

type Props = NativeStackScreenProps<RootStackParamList, 'FoodScanner'>;

interface GeminiCandidate {
  name: string;
  estimated_grams?: number;
  confidence?: number;
  uncertain?: boolean;
}

export function FoodScannerScreen({ navigation }: Props) {
  const {
    theme,
    isDemoSession,
    curatedFoods,
    addCustomMeal,
    addScannedFood,
  } = useAppContext();

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [scanMode, setScanMode] = useState<'AI Photo' | 'Food Search'>('AI Photo');
  const [useLiveCamera, setUseLiveCamera] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<GeminiCandidate[]>([]);
  const [addedBanner, setAddedBanner] = useState(false);
  const [mealCategory, setMealCategory] = useState<MealCategory>('Lunch');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<BackendFoodItem[]>(curatedFoods);

  const laserAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setSearchResults(curatedFoods);
  }, [curatedFoods]);

  useEffect(() => {
    if (isDemoSession || scanMode !== 'Food Search') return;
    let active = true;
    const t = setTimeout(async () => {
      try {
        const rows = await apiSearchFoods(searchQuery);
        if (active) setSearchResults(rows);
      } catch {
        // keep cached results
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [isDemoSession, scanMode, searchQuery]);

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

  const pollJobUntilDone = async (jobId: string) => {
    for (let i = 0; i < 12; i += 1) {
      const job = await apiGetAnalysisJob(jobId);
      if (job.status === 'completed' || job.status === 'failed' || job.status === 'unable_to_assess') {
        return job;
      }
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    return null;
  };

  const handleTriggerScan = async () => {
    setAddedBanner(false);
    setScanMessage(null);
    setCandidates([]);

    if (
      !isDemoSession &&
      useLiveCamera &&
      Platform.OS !== 'web' &&
      cameraRef.current
    ) {
      setIsScanning(true);
      try {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
        if (!photo?.uri) {
          throw new Error('Could not capture photo.');
        }
        const uploadMeta = await apiRequestUploadUrl('meal_photo', 'image/jpeg');
        await apiUploadMediaBytes(
          uploadMeta.upload_url,
          photo.uri,
          'image/jpeg',
          uploadMeta.backend
        );
        const queued = await apiCreateAnalysisJob({
          asset_id: uploadMeta.asset_id,
          kind: 'food',
        });
        setScanMessage('Uploaded photo — waiting for background worker...');
        const done = await pollJobUntilDone(queued.job_id);
        if (!done) {
          setScanMessage(
            'Job queued! Start the background worker (`python -m worker.main`) or pick a dish from Food Search.'
          );
        } else if (done.result?.candidates?.length) {
          setCandidates(done.result.candidates);
          setScanMessage(done.result.message || 'Review detected items below.');
        } else {
          setScanMessage(
            done.result?.message ||
              'Gemini API key not configured — use Food Search to log your dish.'
          );
          setScanMode('Food Search');
        }
      } catch (err) {
        Alert.alert(
          'Scan Failed',
          err instanceof ApiError ? err.message : 'Could not upload meal photo.'
        );
      } finally {
        setIsScanning(false);
      }
      return;
    }

    // Demo / simulated food sample scan
    setIsScanning(true);
    setTimeout(() => {
      setSelectedIndex((prev) => (prev + 1) % SCANNED_FOOD_PRESETS.length);
      setIsScanning(false);
    }, 550);
  };

  const handleLogCandidate = async (cand: GeminiCandidate) => {
    const grams = Math.max(50, Math.round(cand.estimated_grams || 200));
    try {
      await addCustomMeal({
        name: cand.name,
        category: mealCategory,
        amountG: grams,
        calories: Math.round(grams * 1.45),
        proteinG: Math.round(grams * 0.09),
        carbsG: Math.round(grams * 0.16),
        fatG: Math.round(grams * 0.05),
        source: 'ai-confirmed',
      });
      setAddedBanner(true);
    } catch {
      Alert.alert('Save Failed', 'Could not log detected food item.');
    }
  };

  const handleLogCuratedFood = async (food: BackendFoodItem) => {
    try {
      const amountG = Math.max(100, Math.round(food.reference_grams || 150));
      const factor = amountG / Math.max(1, food.reference_grams || 100);
      await addCustomMeal({
        foodId: food.id,
        name: food.name,
        category: mealCategory,
        amountG,
        calories: Math.round(food.calories_per_ref * factor),
        proteinG: Math.round(food.protein_g * factor),
        carbsG: Math.round(food.carbs_g * factor),
        fatG: Math.round(food.fats_g * factor),
        source: 'curated',
      });
      setAddedBanner(true);
    } catch {
      Alert.alert('Log Failed', 'Could not save curated food item.');
    }
  };

  const handleAddToDiet = async () => {
    try {
      await addScannedFood(currentFood, mealCategory);
      setAddedBanner(true);
    } catch {
      Alert.alert('Save Failed', 'Could not save scanned meal.');
    }
  };

  const laserTranslateY = laserAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 162],
  });

  return (
    <ScreenContainer
      title="Food Scanner"
      subtitle="Gemini meal photo AI & curated food catalogue"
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
            {useLiveCamera ? 'Demo' : 'Camera'}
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
        {(['AI Photo', 'Food Search'] as const).map((m) => {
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

      {scanMode === 'AI Photo' ? (
        <>
          <View
            style={[
              styles.viewfinderWrap,
              { backgroundColor: theme.bgElevated, borderColor: theme.border },
            ]}
          >
            {useLiveCamera && permission?.granted && Platform.OS !== 'web' ? (
              <CameraView
                ref={cameraRef}
                style={styles.cameraFeed}
                facing="back"
              />
            ) : (
              <View
                style={[
                  styles.simulatedFeed,
                  { backgroundColor: theme.bgElevated },
                ]}
              >
                <Ionicons name="restaurant" size={40} color={theme.textMuted} />
                <Text style={[styles.simLabel, { color: theme.textSecondary }]}>
                  {isDemoSession
                    ? 'Sample Meal Recognition Frame'
                    : 'Tap Camera above to snap & upload meal photo'}
                </Text>
              </View>
            )}

            <View style={styles.reticleOverlay}>
              <View
                style={[
                  styles.corner,
                  styles.tl,
                  { borderColor: theme.accent },
                ]}
              />
              <View
                style={[
                  styles.corner,
                  styles.tr,
                  { borderColor: theme.accent },
                ]}
              />
              <View
                style={[
                  styles.corner,
                  styles.bl,
                  { borderColor: theme.accent },
                ]}
              />
              <View
                style={[
                  styles.corner,
                  styles.br,
                  { borderColor: theme.accent },
                ]}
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
              disabled={isScanning}
              activeOpacity={0.85}
            >
              <Ionicons
                name={isScanning ? 'hourglass-outline' : 'scan'}
                size={17}
                color={theme.onAccent}
              />
              <Text style={[styles.captureText, { color: theme.onAccent }]}>
                {isScanning
                  ? 'Analyzing Meal...'
                  : useLiveCamera
                    ? 'Capture & Analyze Photo'
                    : 'Scan Sample Food'}
              </Text>
            </TouchableOpacity>
          </View>

          {scanMessage ? (
            <View
              style={[
                styles.noticeBox,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.noticeText, { color: theme.textSecondary }]}>
                {scanMessage}
              </Text>
            </View>
          ) : null}

          {candidates.length > 0 ? (
            <View
              style={[
                styles.resultCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.foodName, { color: theme.textPrimary }]}>
                Detected Plate Items
              </Text>
              {candidates.map((cand, i) => (
                <View
                  key={`${cand.name}-${i}`}
                  style={[
                    styles.candRow,
                    {
                      backgroundColor: theme.bgElevated,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.candName, { color: theme.textPrimary }]}
                    >
                      {cand.name}
                    </Text>
                    <Text
                      style={[styles.candMeta, { color: theme.textSecondary }]}
                    >
                      ~{cand.estimated_grams || 200}g • Confidence{' '}
                      {Math.round((cand.confidence || 0.7) * 100)}%
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[
                      styles.logSmallBtn,
                      { backgroundColor: theme.accent },
                    ]}
                    onPress={() => handleLogCandidate(cand)}
                  >
                    <Text
                      style={[styles.logSmallText, { color: theme.onAccent }]}
                    >
                      Log
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : (
            <>
              <View style={styles.presetsRow}>
                {SCANNED_FOOD_PRESETS.map((preset, idx) => {
                  const active = idx === selectedIndex;
                  return (
                    <TouchableOpacity
                      key={preset.id}
                      style={[
                        styles.presetDot,
                        {
                          backgroundColor: active
                            ? theme.contrastBg
                            : theme.surface,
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
                          {
                            color: active
                              ? theme.onContrast
                              : theme.textSecondary,
                          },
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
                    <Text
                      style={[
                        styles.confidence,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {currentFood.confidence}
                    </Text>
                    <Text
                      style={[styles.foodName, { color: theme.textPrimary }]}
                    >
                      {currentFood.name}
                    </Text>
                    <Text
                      style={[styles.serving, { color: theme.textSecondary }]}
                    >
                      {currentFood.serving}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.scoreBadge,
                      { backgroundColor: theme.accent },
                    ]}
                  >
                    <Text style={[styles.scoreNum, { color: theme.onAccent }]}>
                      {currentFood.healthScore}
                    </Text>
                    <Text
                      style={[styles.scoreLabel, { color: theme.onAccent }]}
                    >
                      Score
                    </Text>
                  </View>
                </View>

                <View style={styles.macroGrid}>
                  <MacroTile
                    label="Calories"
                    value={`${currentFood.calories}`}
                    unit="kcal"
                  />
                  <MacroTile
                    label="Protein"
                    value={`${currentFood.proteinG}g`}
                    unit=""
                  />
                  <MacroTile
                    label="Carbs"
                    value={`${currentFood.carbsG}g`}
                    unit=""
                  />
                  <MacroTile
                    label="Fat"
                    value={`${currentFood.fatG}g`}
                    unit=""
                  />
                </View>

                <View style={styles.catRow}>
                  {(['Breakfast', 'Lunch', 'Snack', 'Dinner'] as const).map(
                    (cat) => {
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
                    }
                  )}
                </View>

                <TouchableOpacity
                  style={[styles.addBtn, { backgroundColor: theme.accent }]}
                  onPress={handleAddToDiet}
                  activeOpacity={0.86}
                >
                  <Ionicons
                    name="add-circle"
                    size={18}
                    color={theme.onAccent}
                  />
                  <Text style={[styles.addBtnText, { color: theme.onAccent }]}>
                    Add to {mealCategory} Plan
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </>
      ) : (
        <View
          style={[
            styles.resultCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search curated food dataset..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.searchInput,
              {
                backgroundColor: theme.bgElevated,
                borderColor: theme.border,
                color: theme.textPrimary,
              },
            ]}
          />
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
                      {
                        color: active ? theme.onContrast : theme.textSecondary,
                      },
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {searchResults.length === 0 ? (
            <Text style={[styles.noticeText, { color: theme.textSecondary }]}>
              {isDemoSession
                ? 'Sign in with a real account to search the SQLite/PostgreSQL curated food catalogue.'
                : 'No matching foods found in catalogue.'}
            </Text>
          ) : (
            searchResults.map((food) => (
              <View
                key={food.id}
                style={[
                  styles.candRow,
                  {
                    backgroundColor: theme.bgElevated,
                    borderColor: theme.border,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.candName, { color: theme.textPrimary }]}>
                    {food.name}
                  </Text>
                  <Text
                    style={[styles.candMeta, { color: theme.textSecondary }]}
                  >
                    {Math.round(food.calories_per_ref)} kcal /{' '}
                    {food.reference_grams}g • P {food.protein_g}g • C{' '}
                    {food.carbs_g}g • F {food.fats_g}g
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.logSmallBtn, { backgroundColor: theme.accent }]}
                  onPress={() => handleLogCuratedFood(food)}
                >
                  <Text
                    style={[styles.logSmallText, { color: theme.onAccent }]}
                  >
                    Log
                  </Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      )}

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
            Saved to your Diet Plan ({mealCategory}).
          </Text>
        </View>
      ) : null}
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
    paddingHorizontal: SPACING.lg,
  },
  simLabel: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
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
  noticeBox: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  noticeText: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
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
  searchInput: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 46,
    fontSize: 14,
  },
  candRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  candName: {
    fontSize: 14,
    fontWeight: '700',
  },
  candMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  logSmallBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  logSmallText: {
    fontSize: 12,
    fontWeight: '800',
  },
  addedToast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    marginTop: SPACING.md,
  },
  addedToastText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
