import React, { useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Svg, { Circle, Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { RingProgress } from '../components/RingProgress';
import { POSTURE_ASSESSMENTS } from '../data/mockData';

type Props = NativeStackScreenProps<RootStackParamList, 'PostureChecker'>;
type PostureMode = keyof typeof POSTURE_ASSESSMENTS;

export function PostureCheckerScreen({ navigation }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<PostureMode>('Standing');
  const [useLiveCamera, setUseLiveCamera] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const assessment = POSTURE_ASSESSMENTS[mode];
  const scoreColor =
    assessment.score >= 85
      ? COLORS.emerald
      : assessment.score >= 75
      ? COLORS.amber
      : COLORS.coral;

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

  const handleRunScan = () => {
    setAnalyzing(true);
    setTimeout(() => {
      setAnalyzing(false);
    }, 650);
  };

  return (
    <ScreenContainer
      title="Posture Checker"
      subtitle="Real-time skeletal alignment & corrective cues"
      onBack={() => navigation.goBack()}
      rightElement={
        <TouchableOpacity style={styles.camBtn} onPress={handleToggleCamera}>
          <Ionicons
            name={useLiveCamera ? 'videocam' : 'camera-outline'}
            size={16}
            color={COLORS.violet}
          />
          <Text style={styles.camBtnText}>
            {useLiveCamera ? 'Demo' : 'Camera'}
          </Text>
        </TouchableOpacity>
      }
    >
      <View style={styles.modeSwitch}>
        {(['Standing', 'Desk Sitting', 'Squat Form'] as const).map((m) => {
          const active = mode === m;
          return (
            <TouchableOpacity
              key={m}
              style={[styles.modeTab, active && styles.modeTabActive]}
              onPress={() => setMode(m)}
            >
              <Text style={[styles.modeText, active && styles.modeTextActive]}>
                {m}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.canvasCard}>
        {useLiveCamera && permission?.granted && Platform.OS !== 'web' ? (
          <CameraView style={StyleSheet.absoluteFill} facing="front" />
        ) : null}

        <View style={styles.skeletonStage}>
          <Svg width={180} height={195} viewBox="0 0 180 195">
            {/* Vertical plumb reference line */}
            <Line
              x1="90"
              y1="10"
              x2="90"
              y2="185"
              stroke={COLORS.borderLight}
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />
            {/* Spine & neck */}
            <Line
              x1={mode === 'Desk Sitting' ? '98' : '90'}
              y1="34"
              x2="90"
              y2="62"
              stroke={scoreColor}
              strokeWidth="3.5"
            />
            <Line
              x1="90"
              y1="62"
              x2="90"
              y2="122"
              stroke={scoreColor}
              strokeWidth="4"
            />
            {/* Shoulders */}
            <Line
              x1="50"
              y1={mode === 'Desk Sitting' ? '66' : '62'}
              x2="130"
              y2="60"
              stroke={COLORS.cyan}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* Arms */}
            <Line x1="50" y1="64" x2="42" y2="112" stroke={COLORS.textSecondary} strokeWidth="2.5" />
            <Line x1="130" y1="60" x2="138" y2="112" stroke={COLORS.textSecondary} strokeWidth="2.5" />
            {/* Pelvis & legs */}
            <Line x1="66" y1="122" x2="114" y2="122" stroke={COLORS.lime} strokeWidth="3.5" strokeLinecap="round" />
            <Line
              x1="68"
              y1="122"
              x2={mode === 'Squat Form' ? '56' : '66'}
              y2={mode === 'Squat Form' ? '156' : '180'}
              stroke={COLORS.textSecondary}
              strokeWidth="3"
            />
            <Line
              x1="112"
              y1="122"
              x2={mode === 'Squat Form' ? '124' : '114'}
              y2={mode === 'Squat Form' ? '156' : '180'}
              stroke={COLORS.textSecondary}
              strokeWidth="3"
            />
            {/* Joint nodes */}
            <Circle
              cx={mode === 'Desk Sitting' ? 98 : 90}
              cy="28"
              r="11"
              fill={COLORS.surface}
              stroke={scoreColor}
              strokeWidth="3"
            />
            <Circle cx="50" cy="63" r="5" fill={COLORS.cyan} />
            <Circle cx="130" cy="60" r="5" fill={COLORS.cyan} />
            <Circle cx="90" cy="62" r="5" fill={scoreColor} />
            <Circle cx="68" cy="122" r="5" fill={COLORS.lime} />
            <Circle cx="112" cy="122" r="5" fill={COLORS.lime} />
          </Svg>

          <View style={styles.scoreCol}>
            <RingProgress
              size={104}
              strokeWidth={9}
              progress={assessment.score / 100}
              color={scoreColor}
            >
              <Text style={[styles.scoreVal, { color: scoreColor }]}>
                {assessment.score}
              </Text>
              <Text style={styles.scoreSub}>/ 100</Text>
            </RingProgress>
            <Text style={styles.statusLabel}>{assessment.spineStatus}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.scanBtn}
          onPress={handleRunScan}
          activeOpacity={0.86}
        >
          <Ionicons
            name={analyzing ? 'sync' : 'body-outline'}
            size={18}
            color={COLORS.bg}
          />
          <Text style={styles.scanBtnText}>
            {analyzing ? 'Calibrating Joints...' : `Run ${mode} Alignment Check`}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.telemetryRow}>
        <View style={styles.teleCard}>
          <Text style={styles.teleLabel}>Neck Tilt</Text>
          <Text style={[styles.teleVal, { color: scoreColor }]}>
            +{assessment.neckTiltDeg}°
          </Text>
        </View>
        <View style={styles.teleCard}>
          <Text style={styles.teleLabel}>Shoulder Delta</Text>
          <Text style={[styles.teleVal, { color: COLORS.cyan }]}>
            {assessment.shoulderDeltaDeg}°
          </Text>
        </View>
        <View style={styles.teleCard}>
          <Text style={styles.teleLabel}>Pelvis</Text>
          <Text style={styles.teleValSmall}>{assessment.pelvisStatus}</Text>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Live Alignment Feedback</Text>
        {assessment.cues.map((cue, idx) => (
          <View key={idx} style={styles.cueRow}>
            <Ionicons name="checkmark-circle" size={16} color={scoreColor} />
            <Text style={styles.cueText}>{cue}</Text>
          </View>
        ))}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Recommended Corrective Drills</Text>
        {assessment.stretches.map((st) => (
          <View key={st.name} style={styles.stretchRow}>
            <View>
              <Text style={styles.stretchName}>{st.name}</Text>
              <Text style={styles.stretchTarget}>{st.target}</Text>
            </View>
            <View style={styles.durationPill}>
              <Text style={styles.durationText}>{st.duration}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  camBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.violetGlow,
    borderWidth: 1,
    borderColor: COLORS.violet,
  },
  camBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.violet,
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
    backgroundColor: COLORS.violet,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modeTextActive: {
    color: COLORS.bg,
  },
  canvasCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    overflow: 'hidden',
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    gap: SPACING.md,
  },
  skeletonStage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  scoreCol: {
    alignItems: 'center',
    gap: SPACING.sm,
    maxWidth: 120,
  },
  scoreVal: {
    fontSize: 24,
    fontWeight: '800',
  },
  scoreSub: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  scanBtn: {
    backgroundColor: COLORS.lime,
    borderRadius: RADIUS.pill,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  scanBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.bg,
  },
  telemetryRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  teleCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
  },
  teleLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  teleVal: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  teleValSmall: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 6,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cueRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  cueText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  stretchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stretchName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  stretchTarget: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  durationPill: {
    backgroundColor: COLORS.violetGlow,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  durationText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.violet,
  },
});
