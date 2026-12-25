import React, { useRef, useState } from 'react';
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Svg, { Circle, Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { RingProgress } from '../components/RingProgress';
import { useAppContext } from '../context/AppContext';
import {
  ApiError,
  apiCreateAnalysisJob,
  apiGetAnalysisJob,
  apiRequestUploadUrl,
  apiUploadMediaBytes,
} from '../services/backendApi';

type Props = NativeStackScreenProps<RootStackParamList, 'PostureChecker'>;
type ExerciseMode = 'squat' | 'pushup';

const EXERCISE_GUIDE: Record<
  ExerciseMode,
  {
    label: string;
    downAngle: string;
    upAngle: string;
    sampleReps: number;
    sampleVisibility: number;
    cues: string[];
    drills: { name: string; duration: string; target: string }[];
  }
> = {
  squat: {
    label: 'Squat',
    downAngle: '≤ 105° knee',
    upAngle: '≥ 155° lock',
    sampleReps: 8,
    sampleVisibility: 92,
    cues: [
      'Position camera at a side profile showing hip, knee, and ankle.',
      'Lower hips until thighs reach parallel (knee angle ≤ 105°).',
      'Drive evenly through mid-foot and extend fully at the top.',
    ],
    drills: [
      { name: '90/90 Hip Switch', duration: '2 min', target: 'Hip Mobility' },
      { name: 'Ankle Dorsiflexion Pulse', duration: '60s / side', target: 'Ankles' },
    ],
  },
  pushup: {
    label: 'Push-Up',
    downAngle: '≤ 100° elbow',
    upAngle: '≥ 155° lock',
    sampleReps: 10,
    sampleVisibility: 89,
    cues: [
      'Place camera at side angle capturing shoulder, elbow, and wrist.',
      'Lower chest with elbows ~45° until elbow reaches ≤ 100°.',
      'Keep core braced in a straight plank line while pressing up.',
    ],
    drills: [
      { name: 'Scapular Push-Ups', duration: '2 × 12', target: 'Serratus & Shoulders' },
      { name: 'Wrist Flexor Stretch', duration: '45 sec', target: 'Wrists' },
    ],
  },
};

export function PostureCheckerScreen({ navigation }: Props) {
  const { theme, isDemoSession } = useAppContext();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [exercise, setExercise] = useState<ExerciseMode>('squat');
  const [useLiveCamera, setUseLiveCamera] = useState(false);
  const [recording, setRecording] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [poseResult, setPoseResult] = useState<{
    reps: number;
    visibilityPct: number;
    cues: string[];
    observations: { timestamp_sec: number; observation: string }[];
  } | null>(null);

  const guide = EXERCISE_GUIDE[exercise];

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

  const pollJob = async (jobId: string) => {
    for (let i = 0; i < 16; i += 1) {
      const job = await apiGetAnalysisJob(jobId);
      if (
        job.status === 'completed' ||
        job.status === 'unable_to_assess' ||
        job.status === 'failed'
      ) {
        return job;
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
    return null;
  };

  const handleRunVideoCheck = async () => {
    setStatusMessage(null);

    if (
      !isDemoSession &&
      useLiveCamera &&
      Platform.OS !== 'web' &&
      cameraRef.current
    ) {
      if (recording) {
        cameraRef.current.stopRecording();
        setRecording(false);
        return;
      }
      setRecording(true);
      setStatusMessage('Recording 1–12s clip... Tap again to stop & analyze.');
      try {
        const video = await cameraRef.current.recordAsync({ maxDuration: 12 });
        setRecording(false);
        if (!video?.uri) throw new Error('No video recorded.');

        setAnalyzing(true);
        setStatusMessage('Uploading workout clip to MediaPipe pose analyzer...');
        const up = await apiRequestUploadUrl('workout_video', 'video/mp4');
        await apiUploadMediaBytes(
          up.upload_url,
          video.uri,
          'video/mp4',
          up.backend
        );
        const queued = await apiCreateAnalysisJob({
          asset_id: up.asset_id,
          kind: 'posture',
          exercise_name: exercise,
        });
        const done = await pollJob(queued.job_id);
        if (!done) {
          setStatusMessage(
            'Clip queued! Run `python -m worker.main` to process with OpenCV + MediaPipe.'
          );
        } else if (done.status === 'completed' && done.result) {
          setPoseResult({
            reps: done.result.estimated_reps ?? 0,
            visibilityPct: Math.round((done.result.visibility_ratio ?? 0.9) * 100),
            cues: done.result.cues ?? guide.cues,
            observations: done.result.observations ?? [],
          });
          setStatusMessage('MediaPipe pose analysis complete.');
        } else {
          setStatusMessage(
            done.result?.message ||
              'Could not assess form. Ensure full body side framing (1–30s clip).'
          );
        }
      } catch (err) {
        setRecording(false);
        Alert.alert(
          'Pose Check Failed',
          err instanceof ApiError ? err.message : 'Could not analyze clip.'
        );
      } finally {
        setAnalyzing(false);
      }
      return;
    }

    // Demo / sample preview mode
    setAnalyzing(true);
    setTimeout(() => {
      setPoseResult({
        reps: guide.sampleReps,
        visibilityPct: guide.sampleVisibility,
        cues: guide.cues,
        observations: [
          {
            timestamp_sec: 1.8,
            observation: `Completed ${guide.label.toLowerCase()} repetition #1 (min angle reached).`,
          },
          {
            timestamp_sec: 4.1,
            observation: `Completed ${guide.label.toLowerCase()} repetition #2 (min angle reached).`,
          },
        ],
      });
      setAnalyzing(false);
    }, 550);
  };

  const displayReps = poseResult?.reps ?? guide.sampleReps;
  const displayVis = poseResult?.visibilityPct ?? guide.sampleVisibility;
  const displayCues = poseResult?.cues ?? guide.cues;

  return (
    <ScreenContainer
      title="Posture Checker"
      subtitle="MediaPipe squat & push-up form analyzer"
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
        {(['squat', 'pushup'] as const).map((m) => {
          const active = exercise === m;
          return (
            <TouchableOpacity
              key={m}
              style={[
                styles.modeTab,
                active && { backgroundColor: theme.accent },
              ]}
              onPress={() => {
                setExercise(m);
                setPoseResult(null);
                setStatusMessage(null);
              }}
            >
              <Text
                style={[
                  styles.modeText,
                  { color: active ? theme.onAccent : theme.textSecondary },
                ]}
              >
                {EXERCISE_GUIDE[m].label}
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
          <CameraView
            ref={cameraRef}
            mode="video"
            style={styles.cameraStage}
            facing="front"
          />
        ) : (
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
              {exercise === 'squat' ? (
                <>
                  <Line x1="90" y1="36" x2="86" y2="94" stroke={theme.accent} strokeWidth="4" />
                  <Line x1="86" y1="94" x2="62" y2="132" stroke={theme.barMuted} strokeWidth="3.5" />
                  <Line x1="62" y1="132" x2="82" y2="176" stroke={theme.textSecondary} strokeWidth="3.5" />
                  <Circle cx="90" cy="28" r="10" fill={theme.surface} stroke={theme.accent} strokeWidth="3" />
                  <Circle cx="86" cy="94" r="5" fill={theme.accent} />
                  <Circle cx="62" cy="132" r="5" fill={theme.accent} />
                  <Circle cx="82" cy="176" r="5" fill={theme.barMuted} />
                </>
              ) : (
                <>
                  <Line x1="36" y1="126" x2="128" y2="92" stroke={theme.accent} strokeWidth="4" />
                  <Line x1="116" y1="98" x2="134" y2="132" stroke={theme.barMuted} strokeWidth="3.5" />
                  <Line x1="134" y1="132" x2="130" y2="168" stroke={theme.textSecondary} strokeWidth="3.5" />
                  <Circle cx="136" cy="84" r="10" fill={theme.surface} stroke={theme.accent} strokeWidth="3" />
                  <Circle cx="116" cy="98" r="5" fill={theme.accent} />
                  <Circle cx="134" cy="132" r="5" fill={theme.accent} />
                  <Circle cx="130" cy="168" r="5" fill={theme.barMuted} />
                </>
              )}
            </Svg>

            <View style={styles.scoreCol}>
              <RingProgress
                size={104}
                strokeWidth={9}
                progress={displayVis / 100}
                color={theme.accent}
              >
                <Text style={[styles.scoreVal, { color: theme.textPrimary }]}>
                  {displayReps}
                </Text>
                <Text style={[styles.scoreSub, { color: theme.textMuted }]}>
                  reps
                </Text>
              </RingProgress>
              <Text style={[styles.statusLabel, { color: theme.textPrimary }]}>
                {displayVis}% landmark visibility
              </Text>
            </View>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.scanBtn,
            { backgroundColor: recording ? theme.danger : theme.accent },
          ]}
          onPress={handleRunVideoCheck}
          disabled={analyzing}
          activeOpacity={0.86}
        >
          <Ionicons
            name={recording ? 'stop-circle' : analyzing ? 'sync' : 'videocam-outline'}
            size={18}
            color={recording ? '#FFFFFF' : theme.onAccent}
          />
          <Text
            style={[
              styles.scanBtnText,
              { color: recording ? '#FFFFFF' : theme.onAccent },
            ]}
          >
            {recording
              ? 'Stop & Analyze Clip'
              : analyzing
                ? 'Running MediaPipe...'
                : useLiveCamera
                  ? `Record ${guide.label} Clip (1–12s)`
                  : `Preview ${guide.label} Analysis`}
          </Text>
        </TouchableOpacity>

        {statusMessage ? (
          <Text style={[styles.statusMsg, { color: theme.textSecondary }]}>
            {statusMessage}
          </Text>
        ) : null}
      </View>

      <View style={styles.telemetryRow}>
        <View
          style={[
            styles.teleCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.teleLabel, { color: theme.textSecondary }]}>
            Bottom Threshold
          </Text>
          <Text style={[styles.teleVal, { color: theme.textPrimary }]}>
            {guide.downAngle}
          </Text>
        </View>
        <View
          style={[
            styles.teleCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.teleLabel, { color: theme.textSecondary }]}>
            Top Lockout
          </Text>
          <Text style={[styles.teleVal, { color: theme.textPrimary }]}>
            {guide.upAngle}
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
          Form Cues &amp; Observations
        </Text>
        {poseResult?.observations?.map((obs, idx) => (
          <View key={`obs-${idx}`} style={styles.cueRow}>
            <Ionicons name="time-outline" size={16} color={theme.accent} />
            <Text style={[styles.cueText, { color: theme.textPrimary }]}>
              {obs.timestamp_sec}s — {obs.observation}
            </Text>
          </View>
        ))}
        {displayCues.map((cue, idx) => (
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
          Warmup &amp; Mobility Drills
        </Text>
        {guide.drills.map((st) => (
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
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  modeText: {
    fontSize: 13,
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
  cameraStage: {
    height: 220,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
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
    maxWidth: 125,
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
  statusMsg: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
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
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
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
