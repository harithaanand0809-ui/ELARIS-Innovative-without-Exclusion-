import {
  FilesetResolver,
  HandLandmarker,
  type HandLandmarkerResult,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';

export const DEFAULT_ISL_SIGNS = [
  { signId: 'ISL001', label: 'Festival' },
  { signId: 'ISL002', label: 'Family' },
  { signId: 'ISL003', label: 'Child' },
  { signId: 'ISL004', label: 'Good Evening' },
] as const;

// Preserved alias for backwards compatibility
export const SUPPORTED_ISL_SIGNS = DEFAULT_ISL_SIGNS;

export type SupportedIslLabel = string;

export interface SignLabelMeta {
  label: string;
  signId: string;
  meaning?: string;
  category?: string;
  source?: string;
  isDefault?: boolean;
  sampleCount?: number;
  staticCount?: number;
  dynamicCount?: number;
  avgFrames?: number;
  dictionaryMatch?: {
    word: string;
    driveFileId: string;
    previewUrl: string;
    folderName: string;
    variantCount: number;
    mimeType?: string;
  } | null;
}

export interface FrameSnapshot {
  timestampMs: number;
  hasLeft: boolean;
  hasRight: boolean;
  leftWrist: [number, number] | null;
  rightWrist: [number, number] | null;
  poseVector: number[]; // 46 values (Left 23 + Right 23)
}

export interface IslTrainingSample {
  id: string;
  label: string;
  signId: string;
  source: 'webcam' | 'reference_video';
  featureVector: number[]; // 162 values
  frameSequence?: number[][]; // T x 46 resampled temporal sequence for GRU
  gestureType?: 'static' | 'dynamic';
  handMode?: 'one_hand' | 'two_hand';
  frameCount: number;
  handDetectedFrames: number;
  recordedAt: string;
}

export interface SampleValidationSummary {
  validSamples: IslTrainingSample[];
  invalidCount: number;
  classCounts: Record<string, number>;
  staticCounts: Record<string, number>;
  dynamicCounts: Record<string, number>;
  avgFramesByClass: Record<string, number>;
  trainableLabels: string[];
  insufficientLabels: string[];
  isValidForTraining: boolean;
  validationError: string | null;
}

export interface GruWeights {
  inputDim: number;
  hiddenDim: number;
  numClasses: number;
  Wz: number[][];
  Uz: number[][];
  bz: number[];
  Wr: number[][];
  Ur: number[][];
  br: number[];
  Wh: number[][];
  Uh: number[][];
  bh: number[];
  Wo: number[][];
  bo: number[];
}

export interface ModelPerClassMetric {
  label: string;
  support: number;
  correct: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
}

export interface StaticHeadWeights {
  inputDim: number;
  hiddenDim: number;
  scalerMean: number[];
  scalerStd: number[];
  w1: number[][];
  b1: number[];
  w2: number[][];
  b2: number[];
  finalLoss?: number;
  finalAcc?: number;
}

export interface ModelEvaluationReport {
  modelVersion: string;
  trainedAt: string;
  architecture: string;
  splitStrategy?: string;
  trainCount?: number;
  validationCount?: number;
  testCount?: number;
  evaluatedSamples?: number;
  trainAccuracy?: number;
  validationAccuracy: number;
  testAccuracy?: number | null;
  staticTotal?: number;
  staticAccuracy?: number | null;
  dynamicTotal?: number;
  dynamicAccuracy?: number | null;
  dataSufficiencyNotice?: string | null;
  perClassMetrics: ModelPerClassMetric[];
  confusionMatrix: {
    labels: string[];
    matrix: number[][];
  };
  excludedPendingLabels?: Array<{ label: string; sampleCount: number; reason: string }>;
}

export interface TrainedIslModel {
  version: number;
  modelVersion?: string;
  trainedAt: string;
  architecture?: string;
  inputDim: number;
  seqInputDim?: number;
  hiddenDim: number;
  gruHiddenDim?: number;
  labels: string[];
  labelMeta?: Array<{ label: string; signId: string }>;
  scalerMean: number[];
  scalerStd: number[];
  w1: number[][];
  b1: number[];
  w2: number[][];
  b2: number[];
  staticHead?: StaticHeadWeights;
  seqScalerMean?: number[];
  seqScalerStd?: number[];
  gru?: GruWeights;
  centroids: Record<string, number[]>;
  classCounts: Record<string, number>;
  totalSamples: number;
  epochs: number;
  finalLoss: number;
  trainAccuracy: number;
  validationAccuracy?: number | null;
  testAccuracy?: number | null;
  cvAccuracy: number | null;
  readyClasses: number;
  isFullyTrained: boolean;
  evaluation?: ModelEvaluationReport;
}

export interface TrainingProgressInfo {
  epoch: number;
  totalEpochs: number;
  percent: number;
  loss: number;
  accuracy: number;
}

export type RecognitionRejectionReason =
  | 'accepted'
  | 'model_not_trained'
  | 'feature_dim_mismatch'
  | 'no_hand_detected'
  | 'ood_pose_mismatch'
  | 'below_confidence_threshold'
  | 'low_class_margin'
  | 'smoothing_consensus_pending';

export interface PredictionDiagnostics {
  featureDim: number;
  rawLabel: string | null;
  rawSignId: string | null;
  rawConfidence: number | null;
  top2Margin: number | null;
  poseSimilarity: number | null;
  motionSimilarity: number | null;
  overallSimilarity: number | null;
  rejectionReason: RecognitionRejectionReason;
  smoothingStatus: string;
}

export interface PredictionResult {
  recognised: boolean;
  label: string | null;
  signId: string | null;
  confidence: number | null; // 0..1
  similarity: number | null;
  gestureType?: 'static' | 'dynamic';
  reason: 'matched' | 'uncertain' | 'no_hand_detected' | 'model_not_trained';
  scores: Record<string, number>;
  classSimilarities?: Record<string, number>;
  poseSimilarities?: Record<string, number>;
  motionSimilarities?: Record<string, number>;
  topAlternatives?: Array<{ label: string; signId: string; prob: number }>;
  diagnostics?: PredictionDiagnostics;
}

const SINGLE_HAND_DIM = 6 * 3 + 5; // 23
const TWO_HAND_POSE_DIM = SINGLE_HAND_DIM * 2; // 46
const TEMPORAL_PHASES = 3;
export const FEATURE_VECTOR_DIM = TWO_HAND_POSE_DIM * TEMPORAL_PHASES + 24; // 162
export const SEQ_STEPS = 16;

let cachedLandmarker: HandLandmarker | null = null;
let landmarkerInitPromise: Promise<HandLandmarker> | null = null;

export async function getHandLandmarker(): Promise<HandLandmarker> {
  if (cachedLandmarker) return cachedLandmarker;
  if (landmarkerInitPromise) return landmarkerInitPromise;

  landmarkerInitPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
    const landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: '/mediapipe/hand_landmarker.task',
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.35,
      minHandPresenceConfidence: 0.35,
      minTrackingConfidence: 0.35,
    });
    cachedLandmarker = landmarker;
    return landmarker;
  })().catch(async (gpuErr) => {
    console.warn('[MediaPipe] GPU delegate failed, falling back to CPU:', gpuErr);
    try {
      const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      const landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/mediapipe/hand_landmarker.task',
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.35,
        minHandPresenceConfidence: 0.35,
        minTrackingConfidence: 0.35,
      });
      cachedLandmarker = landmarker;
      return landmarker;
    } catch (cpuErr) {
      landmarkerInitPromise = null;
      throw cpuErr;
    }
  });

  return landmarkerInitPromise;
}

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

export function drawHandLandmarksOverlay(
  canvas: HTMLCanvasElement,
  result: HandLandmarkerResult | null,
  mirrored: boolean
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!result || !result.landmarks || result.landmarks.length === 0) return;

  ctx.save();
  if (mirrored) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }

  result.landmarks.forEach((hand, idx) => {
    const strokeColor = idx === 0 ? '#A855F7' : '#F59E0B';
    const pointColor = idx === 0 ? '#FFFFFF' : '#FEF3C7';

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const a = hand[startIdx];
      const b = hand[endIdx];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.x * canvas.width, a.y * canvas.height);
      ctx.lineTo(b.x * canvas.width, b.y * canvas.height);
      ctx.stroke();
    }

    for (let i = 0; i < hand.length; i++) {
      const lm = hand[i];
      ctx.beginPath();
      ctx.arc(lm.x * canvas.width, lm.y * canvas.height, i === 0 ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = pointColor;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#5B16A8';
      ctx.stroke();
    }
  });

  ctx.restore();
}

function dist3(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function encodeSingleHand(hand: NormalizedLandmark[]): number[] {
  const wrist = hand[0];
  const midMcp = hand[9];
  const scale = Math.max(dist3(wrist, midMcp), 0.04);

  const vec: number[] = [];
  const keyJoints = [4, 8, 12, 16, 20, 9];
  for (const idx of keyJoints) {
    vec.push((hand[idx].x - wrist.x) / scale);
    vec.push((hand[idx].y - wrist.y) / scale);
    vec.push((hand[idx].z - wrist.z) / scale);
  }

  const fingerPairs: Array<[number, number]> = [
    [4, 2],
    [8, 5],
    [12, 9],
    [16, 13],
    [20, 17],
  ];
  for (const [tipIdx, mcpIdx] of fingerPairs) {
    const mcpDist = Math.max(dist3(hand[mcpIdx], wrist), 0.02);
    vec.push(dist3(hand[tipIdx], wrist) / mcpDist);
  }

  return vec;
}

export function extractFrameSnapshot(
  result: HandLandmarkerResult,
  timestampMs: number
): FrameSnapshot | null {
  if (!result.landmarks || result.landmarks.length === 0) {
    return null;
  }

  let leftHand: NormalizedLandmark[] | null = null;
  let rightHand: NormalizedLandmark[] | null = null;

  result.landmarks.forEach((landmarks, i) => {
    const label = result.handednesses?.[i]?.[0]?.categoryName || (i === 0 ? 'Right' : 'Left');
    if (label === 'Left' && !leftHand) {
      leftHand = landmarks;
    } else if (!rightHand) {
      rightHand = landmarks;
    } else if (!leftHand) {
      leftHand = landmarks;
    }
  });

  const leftVec = leftHand ? encodeSingleHand(leftHand) : new Array(SINGLE_HAND_DIM).fill(0);
  const rightVec = rightHand ? encodeSingleHand(rightHand) : new Array(SINGLE_HAND_DIM).fill(0);

  return {
    timestampMs,
    hasLeft: Boolean(leftHand),
    hasRight: Boolean(rightHand),
    leftWrist: leftHand ? [(leftHand as NormalizedLandmark[])[0].x, (leftHand as NormalizedLandmark[])[0].y] : null,
    rightWrist: rightHand ? [(rightHand as NormalizedLandmark[])[0].x, (rightHand as NormalizedLandmark[])[0].y] : null,
    poseVector: [...leftVec, ...rightVec],
  };
}

export function l2Normalize(vec: number[]): number[] {
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0));
  if (norm < 1e-8) return vec.slice();
  return vec.map((v) => v / norm);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA <= 1e-12 || normB <= 1e-12) return 0;
  return dot / Math.sqrt(normA * normB);
}

function computePhaseMeanPose(phaseFrames: FrameSnapshot[]): number[] {
  const out = new Array(TWO_HAND_POSE_DIM).fill(0);
  if (phaseFrames.length === 0) return out;

  let leftCount = 0;
  let rightCount = 0;
  for (const f of phaseFrames) {
    if (f.hasLeft) {
      leftCount++;
      for (let i = 0; i < SINGLE_HAND_DIM; i++) out[i] += f.poseVector[i];
    }
    if (f.hasRight) {
      rightCount++;
      for (let i = SINGLE_HAND_DIM; i < TWO_HAND_POSE_DIM; i++) out[i] += f.poseVector[i];
    }
  }
  if (leftCount > 0) {
    for (let i = 0; i < SINGLE_HAND_DIM; i++) out[i] /= leftCount;
  }
  if (rightCount > 0) {
    for (let i = SINGLE_HAND_DIM; i < TWO_HAND_POSE_DIM; i++) out[i] /= rightCount;
  }
  return out;
}

function computePhaseWristCenter(
  phaseFrames: FrameSnapshot[],
  side: 'left' | 'right'
): [number, number] {
  const pts = phaseFrames
    .map((f) => (side === 'left' ? f.leftWrist : f.rightWrist))
    .filter((p): p is [number, number] => p !== null);
  if (pts.length === 0) return [0, 0];
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return [(mx - 0.5) * 2.0, (my - 0.5) * 2.0];
}

function computeCompactMotion(points: Array<[number, number] | null>, totalFrames: number): number[] {
  const valid = points.filter((p): p is [number, number] => p !== null);
  if (valid.length === 0) return [0, 0, 0, 0];
  const dx = valid[valid.length - 1][0] - valid[0][0];
  const dy = valid[valid.length - 1][1] - valid[0][1];
  let totalStep = 0;
  for (let i = 1; i < valid.length; i++) {
    totalStep += Math.hypot(valid[i][0] - valid[i - 1][0], valid[i][1] - valid[i - 1][1]);
  }
  const speed = valid.length > 1 ? totalStep / (valid.length - 1) : 0;
  const presentRatio = valid.length / Math.max(totalFrames, 1);
  return [dx * 2.5, dy * 2.5, speed * 6.0, presentRatio];
}

/**
 * Resamples raw hand frames to fixed T time steps (`SEQ_STEPS` x 46) for the temporal GRU model.
 */
export function extractResampledFrameSequence(frames: FrameSnapshot[], steps = SEQ_STEPS): number[][] | null {
  if (frames.length < 3) return null;
  const seq: number[][] = [];
  for (let s = 0; s < steps; s++) {
    const idx = Math.min(frames.length - 1, Math.round((s / Math.max(1, steps - 1)) * (frames.length - 1)));
    seq.push(l2Normalize(frames[idx].poseVector));
  }
  return seq;
}

/**
 * Classifies whether a captured gesture sequence is static (held pose) or dynamic (moving stroke).
 */
export function classifyGestureDynamics(frames: FrameSnapshot[]): {
  gestureType: 'static' | 'dynamic';
  handMode: 'one_hand' | 'two_hand';
  handednessLabel: 'No Hand' | 'Left Hand' | 'Right Hand' | 'Both Hands';
} {
  let leftFrames = 0;
  let rightFrames = 0;
  let twoHandFrames = 0;
  for (const f of frames) {
    if (f.hasLeft) leftFrames++;
    if (f.hasRight) rightFrames++;
    if (f.hasLeft && f.hasRight) twoHandFrames++;
  }
  const handMode = twoHandFrames >= Math.max(2, Math.floor(frames.length * 0.25)) ? 'two_hand' : 'one_hand';
  const handednessLabel =
    frames.length === 0 || (leftFrames === 0 && rightFrames === 0)
      ? 'No Hand'
      : handMode === 'two_hand'
      ? 'Both Hands'
      : leftFrames > rightFrames
      ? 'Left Hand'
      : 'Right Hand';

  if (frames.length < 4) return { gestureType: 'static', handMode, handednessLabel };

  const leftPts = frames.map((f) => f.leftWrist).filter((p): p is [number, number] => p !== null);
  const rightPts = frames.map((f) => f.rightWrist).filter((p): p is [number, number] => p !== null);

  const measureTravel = (pts: Array<[number, number]>) => {
    if (pts.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    return total;
  };

  const maxTravel = Math.max(measureTravel(leftPts), measureTravel(rightPts));
  const poseSimStartEnd = cosineSimilarity(frames[0].poseVector, frames[frames.length - 1].poseVector);

  if (maxTravel < 0.08 && poseSimStartEnd > 0.9) {
    return { gestureType: 'static', handMode, handednessLabel };
  }
  return { gestureType: 'dynamic', handMode, handednessLabel };
}

export function extractSequenceFeatureVector(frames: FrameSnapshot[]): number[] | null {
  if (frames.length < 4) return null;

  const n = frames.length;
  const b1 = Math.max(1, Math.floor(n / 3));
  const b2 = Math.max(b1 + 1, Math.floor((2 * n) / 3));
  const phases: FrameSnapshot[][] = [
    frames.slice(0, b1),
    frames.slice(b1, b2),
    frames.slice(b2),
  ];
  if (phases[2].length === 0) phases[2] = [frames[n - 1]];

  const temporalPoseSeq: number[] = [];
  const spatialWristSeq: number[] = [];
  for (const ph of phases) {
    temporalPoseSeq.push(...computePhaseMeanPose(ph));
    spatialWristSeq.push(...computePhaseWristCenter(ph, 'left'));
    spatialWristSeq.push(...computePhaseWristCenter(ph, 'right'));
  }

  const leftMotion = computeCompactMotion(frames.map((f) => f.leftWrist), n);
  const rightMotion = computeCompactMotion(frames.map((f) => f.rightWrist), n);

  const bothFrames = frames.filter((f) => f.hasLeft && f.hasRight && f.leftWrist && f.rightWrist);
  const bothRatio = bothFrames.length / n;
  let interStart = 0;
  let interEnd = 0;
  if (bothFrames.length > 0) {
    const f0 = bothFrames[0];
    const f1 = bothFrames[bothFrames.length - 1];
    interStart = Math.hypot(f0.leftWrist![0] - f0.rightWrist![0], f0.leftWrist![1] - f0.rightWrist![1]);
    interEnd = Math.hypot(f1.leftWrist![0] - f1.rightWrist![0], f1.leftWrist![1] - f1.rightWrist![1]);
  }
  const interDelta = interEnd - interStart;

  const normPoseBlock = l2Normalize(temporalPoseSeq); // 138 dims
  const normMotionBlock = l2Normalize([
    ...spatialWristSeq, // 12 dims
    ...leftMotion,      // 4 dims
    ...rightMotion,     // 4 dims
    bothRatio * 2.0,
    interStart * 2.0,
    interEnd * 2.0,
    interDelta * 3.0,   // 4 dims
  ]); // 24 dims

  const raw = [
    ...normPoseBlock.map((v) => v * 0.68),
    ...normMotionBlock.map((v) => v * 0.32),
  ];

  return l2Normalize(raw);
}

/**
 * Dynamic validation supporting ANY active sign labels (no 4-class hardcode).
 */
export function validateTrainingSamples(
  samples: IslTrainingSample[],
  activeLabels: SignLabelMeta[] = [...DEFAULT_ISL_SIGNS]
): SampleValidationSummary {
  const classCounts: Record<string, number> = {};
  const staticCounts: Record<string, number> = {};
  const dynamicCounts: Record<string, number> = {};
  const frameSums: Record<string, number> = {};

  for (const m of activeLabels) {
    classCounts[m.label] = 0;
    staticCounts[m.label] = 0;
    dynamicCounts[m.label] = 0;
    frameSums[m.label] = 0;
  }

  const validSamples: IslTrainingSample[] = [];
  let invalidCount = 0;

  for (const s of samples) {
    const label = typeof s?.label === 'string' ? s.label.trim() : '';
    const hasVec =
      Array.isArray(s?.featureVector) &&
      s.featureVector.length === FEATURE_VECTOR_DIM &&
      s.featureVector.every((v) => typeof v === 'number' && Number.isFinite(v));
    const vecNorm = hasVec ? Math.sqrt(s.featureVector.reduce((acc, v) => acc + v * v, 0)) : 0;
    const hasHands = (s?.handDetectedFrames || s?.frameCount || 0) >= 3;

    if (label && hasVec && vecNorm > 0.1 && hasHands) {
      validSamples.push(s);
      classCounts[label] = (classCounts[label] || 0) + 1;
      frameSums[label] = (frameSums[label] || 0) + (s.handDetectedFrames || s.frameCount || 0);
      if (s.gestureType === 'static') {
        staticCounts[label] = (staticCounts[label] || 0) + 1;
      } else {
        dynamicCounts[label] = (dynamicCounts[label] || 0) + 1;
      }
    } else {
      invalidCount++;
    }
  }

  const avgFramesByClass: Record<string, number> = {};
  for (const lbl of Object.keys(classCounts)) {
    avgFramesByClass[lbl] = classCounts[lbl] > 0 ? Math.round(frameSums[lbl] / classCounts[lbl]) : 0;
  }

  const trainableLabels = Object.keys(classCounts).filter((lbl) => classCounts[lbl] >= 2);
  const insufficientLabels = Object.keys(classCounts).filter((lbl) => classCounts[lbl] < 2);

  let validationError: string | null = null;
  if (validSamples.length === 0) {
    validationError = 'No valid hand-landmark samples found. Record live webcam samples for at least 2 sign classes.';
  } else if (trainableLabels.length < 2) {
    validationError =
      trainableLabels.length === 1
        ? `Only "${trainableLabels[0]}" has >= 2 valid samples. Collect at least 2 samples for 2 or more classes so train/validation evaluation is possible.`
        : 'Need at least 2 sign classes with >= 2 valid samples each to train and validate the model.';
  }

  return {
    validSamples,
    invalidCount,
    classCounts,
    staticCounts,
    dynamicCounts,
    avgFramesByClass,
    trainableLabels,
    insufficientLabels,
    isValidForTraining: validationError === null,
    validationError,
  };
}

function softmax(logits: number[]): number[] {
  const maxL = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(Math.max(-30, Math.min(30, l - maxL))));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map((e) => e / sum);
}

function sigmoid(x: number): number {
  if (x >= 0) {
    const z = Math.exp(-Math.min(30, x));
    return 1 / (1 + z);
  }
  const z = Math.exp(Math.max(-30, x));
  return z / (1 + z);
}

const LEAKY_SLOPE = 0.05;

function forwardMlp(
  xNorm: number[],
  w1: number[][],
  b1: number[],
  w2: number[][],
  b2: number[]
): number[] {
  const hiddenDim = b1.length;
  const numClasses = b2.length;
  const h = new Array(hiddenDim);
  for (let j = 0; j < hiddenDim; j++) {
    let z = b1[j];
    const row = w1[j];
    for (let i = 0; i < xNorm.length; i++) {
      z += row[i] * xNorm[i];
    }
    h[j] = z > 0 ? z : LEAKY_SLOPE * z;
  }
  const logits = new Array(numClasses);
  for (let k = 0; k < numClasses; k++) {
    let z = b2[k];
    const row = w2[k];
    for (let j = 0; j < hiddenDim; j++) {
      z += row[j] * h[j];
    }
    logits[k] = z;
  }
  return softmax(logits);
}

function forwardGru(seqNorm: number[][], gru: GruWeights): number[] {
  const { hiddenDim, inputDim, numClasses } = gru;
  let hPrev = new Array(hiddenDim).fill(0);
  const hMean = new Array(hiddenDim).fill(0);
  const T = seqNorm.length;

  for (let t = 0; t < T; t++) {
    const x = seqNorm[t];
    const z = new Array(hiddenDim);
    const r = new Array(hiddenDim);
    const hCurr = new Array(hiddenDim);

    for (let j = 0; j < hiddenDim; j++) {
      let az = gru.bz[j];
      let ar = gru.br[j];
      for (let i = 0; i < inputDim; i++) {
        az += gru.Wz[j][i] * x[i];
        ar += gru.Wr[j][i] * x[i];
      }
      for (let k = 0; k < hiddenDim; k++) {
        az += gru.Uz[j][k] * hPrev[k];
        ar += gru.Ur[j][k] * hPrev[k];
      }
      z[j] = sigmoid(az);
      r[j] = sigmoid(ar);
    }

    for (let j = 0; j < hiddenDim; j++) {
      let ah = gru.bh[j];
      for (let i = 0; i < inputDim; i++) ah += gru.Wh[j][i] * x[i];
      for (let k = 0; k < hiddenDim; k++) ah += gru.Uh[j][k] * (r[k] * hPrev[k]);
      const hCand = Math.tanh(Math.max(-20, Math.min(20, ah)));
      hCurr[j] = (1 - z[j]) * hPrev[j] + z[j] * hCand;
      hMean[j] += hCurr[j] / T;
    }
    hPrev = hCurr;
  }

  const pooled = [...hPrev, ...hMean];
  const logits = new Array(numClasses);
  for (let c = 0; c < numClasses; c++) {
    let s = gru.bo[c];
    for (let d = 0; d < hiddenDim * 2; d++) s += gru.Wo[c][d] * pooled[d];
    logits[c] = s;
  }
  return softmax(logits);
}

function buildGatedPredictionResult(params: {
  ranked: Array<{ label: string; signId: string; prob: number }>;
  scores: Record<string, number>;
  classSimilarities: Record<string, number>;
  poseSimilarities: Record<string, number>;
  motionSimilarities: Record<string, number>;
  labelCount: number;
  confidenceThreshold: number;
  featureDim: number;
  gestureType?: 'static' | 'dynamic';
  matchedVotes?: number;
  requiredVotes?: number;
  historyLen?: number;
}): PredictionResult {
  const {
    ranked,
    scores,
    classSimilarities,
    poseSimilarities,
    motionSimilarities,
    labelCount,
    confidenceThreshold,
    featureDim,
    gestureType,
    matchedVotes,
    requiredVotes,
    historyLen,
  } = params;

  const top1 = ranked[0];
  const top2Prob = ranked[1]?.prob ?? 0;
  const margin = top1.prob - top2Prob;
  const top1PoseSim = poseSimilarities[top1.label] ?? classSimilarities[top1.label] ?? 0;
  const top1MotionSim = motionSimilarities[top1.label] ?? top1PoseSim;
  const top1Similarity = classSimilarities[top1.label] ?? top1PoseSim;

  let rejectionReason: RecognitionRejectionReason = 'accepted';
  if (top1PoseSim < 0.72 || top1Similarity < 0.66) {
    rejectionReason = 'ood_pose_mismatch';
  } else if (top1.prob < confidenceThreshold) {
    rejectionReason = 'below_confidence_threshold';
  } else if (labelCount > 1 && margin < 0.14) {
    rejectionReason = 'low_class_margin';
  } else if (
    typeof matchedVotes === 'number' &&
    typeof requiredVotes === 'number' &&
    matchedVotes < requiredVotes
  ) {
    rejectionReason = 'smoothing_consensus_pending';
  }

  const smoothingStatus =
    typeof matchedVotes === 'number' && typeof requiredVotes === 'number'
      ? `${matchedVotes}/${requiredVotes} windows agreed (${historyLen ?? matchedVotes} buffered)`
      : rejectionReason === 'accepted'
      ? 'Single-window matched'
      : 'Single-window rejected';

  const diagnostics: PredictionDiagnostics = {
    featureDim,
    rawLabel: top1.label,
    rawSignId: top1.signId,
    rawConfidence: top1.prob,
    top2Margin: margin,
    poseSimilarity: top1PoseSim,
    motionSimilarity: top1MotionSim,
    overallSimilarity: top1Similarity,
    rejectionReason,
    smoothingStatus,
  };

  if (rejectionReason !== 'accepted') {
    return {
      recognised: false,
      label: null,
      signId: null,
      confidence: null,
      similarity: top1Similarity,
      gestureType,
      reason: 'uncertain',
      scores,
      classSimilarities,
      poseSimilarities,
      motionSimilarities,
      topAlternatives: ranked.slice(0, 3),
      diagnostics,
    };
  }

  return {
    recognised: true,
    label: top1.label,
    signId: top1.signId,
    confidence: top1.prob,
    similarity: top1Similarity,
    gestureType,
    reason: 'matched',
    scores,
    classSimilarities,
    poseSimilarities,
    motionSimilarities,
    topAlternatives: ranked.slice(0, 3),
    diagnostics,
  };
}

/**
 * Predicts any trained dynamic sign class using the saved v4 GRU + MLP Ensemble (or v3 MLP),
 * enforcing both OOD pose+motion cosine similarity and calibrated confidence/margin gates.
 */
export function predictWithTrainedModel(
  featureVector: number[],
  model: TrainedIslModel | null,
  samples: IslTrainingSample[],
  confidenceThreshold = 0.65,
  liveSequence?: number[][] | null,
  gestureType?: 'static' | 'dynamic'
): PredictionResult {
  const hasValidModel =
    Boolean(model) &&
    Array.isArray(model?.labels) &&
    (model?.labels.length ?? 0) >= 2 &&
    Array.isArray(model?.w1) &&
    Array.isArray(model?.w2) &&
    Array.isArray(model?.scalerMean) &&
    Array.isArray(model?.scalerStd);

  if (!hasValidModel || !model || featureVector.length !== model.inputDim) {
    const dimMismatch = Boolean(hasValidModel && model && featureVector.length !== model.inputDim);
    return {
      recognised: false,
      label: null,
      signId: null,
      confidence: null,
      similarity: null,
      gestureType,
      reason: 'model_not_trained',
      scores: {},
      diagnostics: {
        featureDim: featureVector.length || FEATURE_VECTOR_DIM,
        rawLabel: null,
        rawSignId: null,
        rawConfidence: null,
        top2Margin: null,
        poseSimilarity: null,
        motionSimilarity: null,
        overallSimilarity: null,
        rejectionReason: dimMismatch ? 'feature_dim_mismatch' : 'model_not_trained',
        smoothingStatus: dimMismatch
          ? `Blocked: input ${featureVector.length}d != model ${model?.inputDim}d`
          : 'Idle (model not loaded)',
      },
    };
  }

  const poseEnd = Math.min(model.inputDim, TWO_HAND_POSE_DIM * TEMPORAL_PHASES);
  const classSimilarities: Record<string, number> = {};
  const poseSimilarities: Record<string, number> = {};
  const motionSimilarities: Record<string, number> = {};

  for (const lbl of model.labels) {
    let bestProximity = 0;
    let bestPose = 0;
    let bestMotion = 0;
    const lblSamples = samples.filter(
      (s) => s.label === lbl && s.featureVector.length === model.inputDim
    );
    const refs =
      lblSamples.length > 0
        ? lblSamples.map((s) => s.featureVector)
        : model.centroids?.[lbl]
        ? [model.centroids[lbl]]
        : [];

    for (const ref of refs) {
      const cosPose = cosineSimilarity(featureVector.slice(0, poseEnd), ref.slice(0, poseEnd));
      const cosMotion =
        poseEnd < model.inputDim
          ? cosineSimilarity(featureVector.slice(poseEnd), ref.slice(poseEnd))
          : cosPose;
      // Hand pose is translation/scale normalized; motion includes screen coordinates so weight it without harsh cutoff
      const prox = 0.78 * cosPose + 0.22 * Math.max(0, cosMotion);
      if (prox > bestProximity) {
        bestProximity = prox;
        bestPose = cosPose;
        bestMotion = cosMotion;
      }
    }
    classSimilarities[lbl] = bestProximity;
    poseSimilarities[lbl] = bestPose;
    motionSimilarities[lbl] = bestMotion;
  }

  const xNorm = featureVector.map((val, i) =>
    Math.max(-6, Math.min(6, (val - model.scalerMean[i]) / model.scalerStd[i]))
  );
  const pMlp = forwardMlp(xNorm, model.w1, model.b1, model.w2, model.b2);

  let probs = pMlp;
  if (gestureType === 'static' && model.staticHead) {
    const sh = model.staticHead;
    const seqInput =
      liveSequence && liveSequence.length > 0
        ? liveSequence
        : [featureVector.slice(TWO_HAND_POSE_DIM, TWO_HAND_POSE_DIM * 2)];
    const avgPose = new Array(TWO_HAND_POSE_DIM).fill(0);
    for (const f of seqInput) {
      for (let i = 0; i < TWO_HAND_POSE_DIM; i++) avgPose[i] += f[i] / seqInput.length;
    }
    const poseNorm = l2Normalize(avgPose).map((val, i) =>
      Math.max(-6, Math.min(6, (val - sh.scalerMean[i]) / sh.scalerStd[i]))
    );
    const pStatic = forwardMlp(poseNorm, sh.w1, sh.b1, sh.w2, sh.b2);
    probs = pMlp.map((pm, idx) => 0.45 * pm + 0.55 * (pStatic[idx] ?? pm));
  } else if (model.gru && model.seqScalerMean && model.seqScalerStd) {
    const seqInput =
      liveSequence && liveSequence.length >= 3
        ? liveSequence
        : [
            featureVector.slice(0, TWO_HAND_POSE_DIM),
            featureVector.slice(TWO_HAND_POSE_DIM, TWO_HAND_POSE_DIM * 2),
            featureVector.slice(TWO_HAND_POSE_DIM * 2, TWO_HAND_POSE_DIM * 3),
          ];
    const seqNorm = seqInput.map((frame) =>
      frame.map((val, i) =>
        Math.max(-6, Math.min(6, (val - model.seqScalerMean![i]) / model.seqScalerStd![i]))
      )
    );
    const pGru = forwardGru(seqNorm, model.gru);
    probs = pMlp.map((pm, idx) => 0.4 * pm + 0.6 * (pGru[idx] ?? pm));
  }

  const scores: Record<string, number> = {};
  const ranked = model.labels
    .map((label, idx) => {
      const prob = probs[idx] || 0;
      scores[label] = prob;
      const meta =
        model.labelMeta?.find((m) => m.label === label) ||
        DEFAULT_ISL_SIGNS.find((m) => m.label === label);
      return {
        label,
        signId: meta?.signId || `CUSTOM_${label.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
        prob,
      };
    })
    .sort((a, b) => b.prob - a.prob);

  return buildGatedPredictionResult({
    ranked,
    scores,
    classSimilarities,
    poseSimilarities,
    motionSimilarities,
    labelCount: model.labels.length,
    confidenceThreshold,
    featureDim: featureVector.length,
    gestureType,
  });
}

export interface SmoothingEntry {
  scores: Record<string, number>;
  similarity: number;
  matchedLabel?: string | null;
  classSimilarities?: Record<string, number>;
  poseSimilarities?: Record<string, number>;
  motionSimilarities?: Record<string, number>;
  gestureType?: 'static' | 'dynamic';
}

export function computeSmoothedPrediction(
  history: SmoothingEntry[],
  model: TrainedIslModel | null,
  confidenceThreshold = 0.65
): PredictionResult {
  if (history.length === 0 || !model || !model.labels?.length) {
    return {
      recognised: false,
      label: null,
      signId: null,
      confidence: null,
      similarity: null,
      reason: model ? 'no_hand_detected' : 'model_not_trained',
      scores: {},
      diagnostics: {
        featureDim: model?.inputDim || FEATURE_VECTOR_DIM,
        rawLabel: null,
        rawSignId: null,
        rawConfidence: null,
        top2Margin: null,
        poseSimilarity: null,
        motionSimilarity: null,
        overallSimilarity: null,
        rejectionReason: model ? 'no_hand_detected' : 'model_not_trained',
        smoothingStatus: model ? '0 buffered windows' : 'Idle (model not loaded)',
      },
    };
  }

  const avgScores: Record<string, number> = {};
  const avgClassSims: Record<string, number> = {};
  const avgPoseSims: Record<string, number> = {};
  const avgMotionSims: Record<string, number> = {};
  for (const label of model.labels) {
    avgScores[label] =
      history.reduce((s, h) => s + (h.scores[label] || 0), 0) / history.length;
    avgClassSims[label] =
      history.reduce((s, h) => s + (h.classSimilarities?.[label] ?? h.similarity), 0) / history.length;
    avgPoseSims[label] =
      history.reduce((s, h) => s + (h.poseSimilarities?.[label] ?? h.classSimilarities?.[label] ?? h.similarity), 0) /
      history.length;
    avgMotionSims[label] =
      history.reduce((s, h) => s + (h.motionSimilarities?.[label] ?? h.classSimilarities?.[label] ?? h.similarity), 0) /
      history.length;
  }

  const ranked = model.labels
    .map((label) => {
      const meta =
        model.labelMeta?.find((m) => m.label === label) ||
        DEFAULT_ISL_SIGNS.find((m) => m.label === label);
      return {
        label,
        signId: meta?.signId || `CUSTOM_${label.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
        prob: avgScores[label] || 0,
      };
    })
    .sort((a, b) => b.prob - a.prob);

  const top1 = ranked[0];
  const matchedVotes = history.filter((h) => h.matchedLabel === top1.label).length;
  const requiredVotes = history.length >= 2 ? 2 : 1;
  const latestType = history[history.length - 1]?.gestureType;

  return buildGatedPredictionResult({
    ranked,
    scores: avgScores,
    classSimilarities: avgClassSims,
    poseSimilarities: avgPoseSims,
    motionSimilarities: avgMotionSims,
    labelCount: model.labels.length,
    confidenceThreshold,
    featureDim: model.inputDim,
    gestureType: latestType,
    matchedVotes,
    requiredVotes,
    historyLen: history.length,
  });
}

export function evaluateLiveRecognitionWindows(
  rollingFrames: FrameSnapshot[],
  nowMs: number,
  model: TrainedIslModel | null,
  samples: IslTrainingSample[],
  confidenceThreshold = 0.65
): PredictionResult | null {
  if (!model) return null;

  const hasEnoughGestureSpan = (frames: FrameSnapshot[]) =>
    frames.length >= 6 && frames[frames.length - 1].timestampMs - frames[0].timestampMs >= 500;

  const shortFrames = rollingFrames.filter((f) => nowMs - f.timestampMs <= 1050);
  const mediumFrames = rollingFrames.filter((f) => nowMs - f.timestampMs <= 1650);

  let shortPred: PredictionResult | null = null;
  if (hasEnoughGestureSpan(shortFrames)) {
    const shortVec = extractSequenceFeatureVector(shortFrames);
    const shortSeq = extractResampledFrameSequence(shortFrames);
    const { gestureType } = classifyGestureDynamics(shortFrames);
    if (shortVec) {
      shortPred = predictWithTrainedModel(shortVec, model, samples, confidenceThreshold, shortSeq, gestureType);
      if (shortPred.recognised) {
        return shortPred;
      }
    }
  }

  const fallbackFrames = hasEnoughGestureSpan(mediumFrames)
    ? mediumFrames
    : hasEnoughGestureSpan(rollingFrames)
    ? rollingFrames
    : [];
  if (fallbackFrames.length > 0) {
    const medVec = extractSequenceFeatureVector(fallbackFrames);
    const medSeq = extractResampledFrameSequence(fallbackFrames);
    const { gestureType } = classifyGestureDynamics(fallbackFrames);
    if (medVec) {
      const medPred = predictWithTrainedModel(medVec, model, samples, confidenceThreshold, medSeq, gestureType);
      if (medPred.recognised || !shortPred) {
        return medPred;
      }
      if ((medPred.diagnostics?.rawConfidence ?? 0) > (shortPred.diagnostics?.rawConfidence ?? 0)) {
        return medPred;
      }
    }
  }

  return shortPred;
}

let cachedImageLandmarker: HandLandmarker | null = null;

async function getImageHandLandmarker(): Promise<HandLandmarker> {
  if (cachedImageLandmarker) return cachedImageLandmarker;
  const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
  cachedImageLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: '/mediapipe/hand_landmarker.task',
      delegate: 'CPU',
    },
    runningMode: 'IMAGE',
    numHands: 2,
    minHandDetectionConfidence: 0.35,
  });
  return cachedImageLandmarker;
}

export interface VideoInspectionReport {
  label: string;
  signId: string;
  sourceUrl: string;
  durationSec: number;
  width: number;
  height: number;
  framesSampled: number;
  framesWithHands: number;
  failedFrames: number;
  gestureType: 'static' | 'dynamic';
  handMode: 'one_hand' | 'two_hand';
  featureVector: number[] | null;
  frameSequence: number[][] | null;
}

export async function inspectReferenceVideoWithLandmarker(
  videoUrl: string,
  label: string,
  signId: string,
  sampleCount = 16
): Promise<VideoInspectionReport> {
  const landmarker = await getImageHandLandmarker();
  const video = document.createElement('video');
  video.crossOrigin = 'anonymous';
  video.src = videoUrl;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  await new Promise<void>((resolve, reject) => {
    const onLoaded = () => {
      cleanup();
      resolve();
    };
    const onErr = () => {
      cleanup();
      reject(new Error(`Could not load video: ${videoUrl}`));
    };
    const cleanup = () => {
      video.removeEventListener('loadeddata', onLoaded);
      video.removeEventListener('error', onErr);
    };
    video.addEventListener('loadeddata', onLoaded);
    video.addEventListener('error', onErr);
  });

  const durationSec = Number.isFinite(video.duration) ? video.duration : 0;
  const width = video.videoWidth || 640;
  const height = video.videoHeight || 360;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const snapshots: FrameSnapshot[] = [];
  const steps = Math.max(8, sampleCount);

  for (let i = 0; i < steps; i++) {
    const t = durationSec > 0.2 ? (durationSec * (i + 0.5)) / steps : 0;
    await new Promise<void>((resolve) => {
      const onSeeked = () => {
        video.removeEventListener('seeked', onSeeked);
        resolve();
      };
      video.addEventListener('seeked', onSeeked);
      video.currentTime = t;
    });

    if (ctx) {
      ctx.drawImage(video, 0, 0, width, height);
      const res = landmarker.detect(canvas);
      const snap = extractFrameSnapshot(res, Math.round(t * 1000));
      if (snap) {
        snapshots.push(snap);
      }
    }
  }

  const featureVector = extractSequenceFeatureVector(snapshots);
  const frameSequence = extractResampledFrameSequence(snapshots);
  const { gestureType, handMode } = classifyGestureDynamics(snapshots);

  video.removeAttribute('src');
  video.load();

  return {
    label,
    signId,
    sourceUrl: videoUrl,
    durationSec,
    width,
    height,
    framesSampled: steps,
    framesWithHands: snapshots.length,
    failedFrames: Math.max(0, steps - snapshots.length),
    gestureType,
    handMode,
    featureVector,
    frameSequence,
  };
}
