import React, { useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Svg, { Circle, Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { RingProgress } from '../components/RingProgress';
import { POSTURE_ASSESSMENTS } from '../data/mockData';
import { useAppContext } from '../context/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'PostureChecker'>;
type PostureMode = keyof typeof POSTURE_ASSESSMENTS;

export function PostureCheckerScreen({ navigation }: Props) {
  const { theme } = useAppContext();
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<PostureMode>('Standing');
  const [useLiveCamera, setUseLiveCamera] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const assessment = POSTURE_ASSESSMENTS[mode];
  const primaryJointColor =
    assessment.score >= 85 ? theme.accent : theme.textPrimary;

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
    }, 600);
  };

  return (
    <ScreenContainer
      title="Posture Checker"
      subtitle="Skeletal alignment & corrective drills"
      onBack={() => navigation.goBack()}
      showThemeToggle
      rightElement={
        <TouchableOpacity
          style={[styles.camBtn, { backgroundColor: theme.contrastBg }]}
          onPress={handleToggleCamera}
        >
          <Ionicons
            name={useLiveCamera ? 'videocam' : 'camera-outline'}
            size={15}
            color={theme.onContrast}
          />
          <Text style={[styles.camBtnText, { color: theme.onContrast }]}>
            {useLiveCamera ? 'Demo' : 'Cam'}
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
        {(['Standing', 'Desk Sitting', 'Squat Form'] as const).map((m) => {
          const active = mode === m;
          return (
            <TouchableOpacity
              key={m}
              style={[
                styles.modeTab,
                active && { backgroundColor: theme.accent },
              ]}
              onPress={() => setMode(m)}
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
          styles.canvasCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        {useLiveCamera && permission?.granted && Platform.OS !== 'web' ? (
          <CameraView style={StyleSheet.absoluteFill} facing="front" />
        ) : null}

        <View
          style={[
            styles.skeletonStage,
            { backgroundColor: theme.bgElevated, borderColor: theme.border },
          ]}
        >
          <Svg width={178} height={192} viewBox="0 0 180 195">
            <Line
              x1="90"
              y1="10"
              x2="90"
              y2="185"
              stroke={theme.borderLight}
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />
            <Line
              x1={mode === 'Desk Sitting' ? '98' : '90'}
              y1="34"
              x2="90"
              y2="62"
              stroke={primaryJointColor}
              strokeWidth="3.5"
            />
            <Line
              x1="90"
              y1="62"
              x2="90"
              y2="122"
              stroke={primaryJointColor}
              strokeWidth="4"
            />
            <Line
              x1="50"
              y1={mode === 'Desk Sitting' ? '66' : '62'}
              x2="130"
              y2="60"
              stroke={theme.barMuted}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <Line
              x1="50"
              y1="64"
              x2="42"
              y2="112"
              stroke={theme.textSecondary}
              strokeWidth="2.5"
            />
            <Line
              x1="130"
              y1="60"
              x2="138"
              y2="112"
              stroke={theme.textSecondary}
              strokeWidth="2.5"
            />
            <Line
              x1="66"
              y1="122"
              x2="114"
              y2="122"
              stroke={theme.accent}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <Line
              x1="68"
              y1="122"
              x2={mode === 'Squat Form' ? '56' : '66'}
              y2={mode === 'Squat Form' ? '156' : '180'}
              stroke={theme.textSecondary}
              strokeWidth="3"
            />
            <Line
              x1="112"
              y1="122"
              x2={mode === 'Squat Form' ? '124' : '114'}
              y2={mode === 'Squat Form' ? '156' : '180'}
              stroke={theme.textSecondary}
              strokeWidth="3"
            />
            <Circle
              cx={mode === 'Desk Sitting' ? 98 : 90}
              cy="28"
              r="11"
              fill={theme.surface}
              stroke={primaryJointColor}
              strokeWidth="3"
            />
            <Circle cx="50" cy="63" r="5" fill={theme.barMuted} />
            <Circle cx="130" cy="60" r="5" fill={theme.barMuted} />
            <Circle cx="90" cy="62" r="5" fill={primaryJointColor} />
            <Circle cx="68" cy="122" r="5" fill={theme.accent} />
            <Circle cx="112" cy="122" r="5" fill={theme.accent} />
          </Svg>

          <View style={styles.scoreCol}>
            <RingProgress
              size={104}
              strokeWidth={9}
              progress={assessment.score / 100}
              color={theme.accent}
            >
              <Text style={[styles.scoreVal, { color: theme.textPrimary }]}>
                {assessment.score}
              </Text>
              <Text style={[styles.scoreSub, { color: theme.textMuted }]}>
                / 100
              </Text>
            </RingProgress>
            <Text style={[styles.statusLabel, { color: theme.textPrimary }]}>
              {assessment.spineStatus}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.scanBtn, { backgroundColor: theme.accent }]}
          onPress={handleRunScan}
          activeOpacity={0.86}
        >
          <Ionicons
            name={analyzing ? 'sync' : 'body-outline'}
            size={18}
            color={theme.onAccent}
          />
          <Text style={[styles.scanBtnText, { color: theme.onAccent }]}>
            {analyzing ? 'Calibrating Joints...' : `Run ${mode} Check`}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.telemetryRow}>
        <View
          style={[
            styles.teleCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.teleLabel, { color: theme.textSecondary }]}>
            Neck Tilt
          </Text>
          <Text style={[styles.teleVal, { color: theme.textPrimary }]}>
            +{assessment.neckTiltDeg}°
          </Text>
        </View>
        <View
          style={[
            styles.teleCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.teleLabel, { color: theme.textSecondary }]}>
            Shoulder Delta
          </Text>
          <Text style={[styles.teleVal, { color: theme.textPrimary }]}>
            {assessment.shoulderDeltaDeg}°
          </Text>
        </View>
        <View
          style={[
            styles.teleCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.teleLabel, { color: theme.textSecondary }]}>
            Pelvis
          </Text>
          <Text style={[styles.teleValSmall, { color: theme.textPrimary }]}>
            {assessment.pelvisStatus}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Alignment Feedback
        </Text>
        {assessment.cues.map((cue, idx) => (
          <View key={idx} style={styles.cueRow}>
            <Ionicons name="checkmark-circle" size={16} color={theme.accent} />
            <Text style={[styles.cueText, { color: theme.textSecondary }]}>
              {cue}
            </Text>
          </View>
        ))}
      </View>

      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Corrective Drills
        </Text>
        {assessment.stretches.map((st) => (
          <View
            key={st.name}
            style={[
              styles.stretchRow,
              { backgroundColor: theme.bgElevated, borderColor: theme.border },
            ]}
          >
            <View>
              <Text style={[styles.stretchName, { color: theme.textPrimary }]}>
                {st.name}
              </Text>
              <Text
                style={[styles.stretchTarget, { color: theme.textSecondary }]}
              >
                {st.target}
              </Text>
            </View>
            <View
              style={[
                styles.durationPill,
                { backgroundColor: theme.contrastBg },
              ]}
            >
              <Text style={[styles.durationText, { color: theme.onContrast }]}>
                {st.duration}
              </Text>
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  camBtnText: {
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
    fontSize: 12,
    fontWeight: '700',
  },
  canvasCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    overflow: 'hidden',
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    gap: SPACING.md,
  },
  skeletonStage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    borderWidth: 1,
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
  scoreSub: { fontSize: 11 },
  statusLabel: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  scanBtn: {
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
  },
  telemetryRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  teleCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
  },
  teleLabel: { fontSize: 11 },
  teleVal: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  teleValSmall: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
  },
  sectionCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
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
  },
  stretchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
  },
  stretchName: {
    fontSize: 14,
    fontWeight: '700',
  },
  stretchTarget: {
    fontSize: 11,
    marginTop: 2,
  },
  durationPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  durationText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
