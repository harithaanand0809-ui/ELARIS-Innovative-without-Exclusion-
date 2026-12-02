/**
 * Generates a self-contained HTML+ES-Module worker page served on loopback only
 * for real MediaPipe HandLandmarker 21-point landmark extraction from streamed Drive videos.
 */
function buildExtractorWorkerHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>ELARIS ISL Landmark Extractor Worker</title>
</head>
<body>
  <script type="module">
    import { FilesetResolver, HandLandmarker } from '/api/isl-assist/internal/mediapipe-bundle.mjs';

    const SINGLE_HAND_DIM = 23;
    const TWO_HAND_POSE_DIM = 46;
    const TEMPORAL_PHASES = 3;
    const FEATURE_VECTOR_DIM = TWO_HAND_POSE_DIM * TEMPORAL_PHASES + 24; // 162
    const SEQ_STEPS = 10;

    let landmarker = null;
    window.__elarisLandmarkerReady = false;
    window.__elarisLandmarkerError = null;

    function dist3(a, b) {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dz = a.z - b.z;
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    function encodeSingleHand(hand) {
      const wrist = hand[0];
      const midMcp = hand[9];
      const scale = Math.max(dist3(wrist, midMcp), 0.04);
      const vec = [];
      const keyJoints = [4, 8, 12, 16, 20, 9];
      for (const idx of keyJoints) {
        vec.push((hand[idx].x - wrist.x) / scale);
        vec.push((hand[idx].y - wrist.y) / scale);
        vec.push((hand[idx].z - wrist.z) / scale);
      }
      const fingerPairs = [[4, 2], [8, 5], [12, 9], [16, 13], [20, 17]];
      for (const [tipIdx, mcpIdx] of fingerPairs) {
        const mcpDist = Math.max(dist3(hand[mcpIdx], wrist), 0.02);
        vec.push(dist3(hand[tipIdx], wrist) / mcpDist);
      }
      return vec;
    }

    function l2Normalize(vec) {
      let sum = 0;
      for (let i = 0; i < vec.length; i++) sum += vec[i] * vec[i];
      const norm = Math.sqrt(sum);
      if (norm < 1e-8) return vec.slice();
      return vec.map((v) => v / norm);
    }

    function cosineSimilarity(a, b) {
      let dot = 0, normA = 0, normB = 0;
      const len = Math.min(a.length, b.length);
      for (let i = 0; i < len; i++) {
        dot += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
      }
      if (normA <= 1e-12 || normB <= 1e-12) return 0;
      return dot / Math.sqrt(normA * normB);
    }

    function extractFrameSnapshot(result, timestampMs) {
      if (!result || !result.landmarks || result.landmarks.length === 0) return null;
      let leftHand = null;
      let rightHand = null;
      result.landmarks.forEach((landmarks, i) => {
        const label = result.handednesses?.[i]?.[0]?.categoryName || (i === 0 ? 'Right' : 'Left');
        if (label === 'Left' && !leftHand) leftHand = landmarks;
        else if (!rightHand) rightHand = landmarks;
        else if (!leftHand) leftHand = landmarks;
      });
      const leftVec = leftHand ? encodeSingleHand(leftHand) : new Array(SINGLE_HAND_DIM).fill(0);
      const rightVec = rightHand ? encodeSingleHand(rightHand) : new Array(SINGLE_HAND_DIM).fill(0);
      return {
        timestampMs,
        hasLeft: Boolean(leftHand),
        hasRight: Boolean(rightHand),
        leftWrist: leftHand ? [leftHand[0].x, leftHand[0].y] : null,
        rightWrist: rightHand ? [rightHand[0].x, rightHand[0].y] : null,
        poseVector: [...leftVec, ...rightVec],
      };
    }

    function computePhaseMeanPose(phaseFrames) {
      const out = new Array(TWO_HAND_POSE_DIM).fill(0);
      if (phaseFrames.length === 0) return out;
      let leftCount = 0, rightCount = 0;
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
      if (leftCount > 0) for (let i = 0; i < SINGLE_HAND_DIM; i++) out[i] /= leftCount;
      if (rightCount > 0) for (let i = SINGLE_HAND_DIM; i < TWO_HAND_POSE_DIM; i++) out[i] /= rightCount;
      return out;
    }

    function computePhaseWristCenter(phaseFrames, side) {
      const pts = phaseFrames
        .map((f) => (side === 'left' ? f.leftWrist : f.rightWrist))
        .filter((p) => p !== null);
      if (pts.length === 0) return [0, 0];
      const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
      const my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      return [(mx - 0.5) * 2.0, (my - 0.5) * 2.0];
    }

    function computeCompactMotion(points, totalFrames) {
      const valid = points.filter((p) => p !== null);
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

    function extractResampledFrameSequence(frames, steps = SEQ_STEPS) {
      if (frames.length < 3) return null;
      const seq = [];
      for (let s = 0; s < steps; s++) {
        const idx = Math.min(frames.length - 1, Math.round((s / Math.max(1, steps - 1)) * (frames.length - 1)));
        seq.push(l2Normalize(frames[idx].poseVector));
      }
      return seq;
    }

    function classifyGestureDynamics(frames) {
      let twoHandFrames = 0;
      for (const f of frames) {
        if (f.hasLeft && f.hasRight) twoHandFrames++;
      }
      const handMode = twoHandFrames >= Math.max(2, Math.floor(frames.length * 0.25)) ? 'two_hand' : 'one_hand';
      if (frames.length < 4) return { gestureType: 'static', handMode };

      const leftPts = frames.map((f) => f.leftWrist).filter(Boolean);
      const rightPts = frames.map((f) => f.rightWrist).filter(Boolean);
      const measureTravel = (pts) => {
        let total = 0;
        for (let i = 1; i < pts.length; i++) {
          total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        }
        return total;
      };
      const maxTravel = Math.max(measureTravel(leftPts), measureTravel(rightPts));
      const poseSimStartEnd = cosineSimilarity(frames[0].poseVector, frames[frames.length - 1].poseVector);
      const gestureType = maxTravel < 0.08 && poseSimStartEnd > 0.9 ? 'static' : 'dynamic';
      return { gestureType, handMode };
    }

    function extractSequenceFeatureVector(frames) {
      if (frames.length < 4) return null;
      const n = frames.length;
      const b1 = Math.max(1, Math.floor(n / 3));
      const b2 = Math.max(b1 + 1, Math.floor((2 * n) / 3));
      const phases = [frames.slice(0, b1), frames.slice(b1, b2), frames.slice(b2)];
      if (phases[2].length === 0) phases[2] = [frames[n - 1]];

      const temporalPoseSeq = [];
      const spatialWristSeq = [];
      for (const ph of phases) {
        temporalPoseSeq.push(...computePhaseMeanPose(ph));
        spatialWristSeq.push(...computePhaseWristCenter(ph, 'left'));
        spatialWristSeq.push(...computePhaseWristCenter(ph, 'right'));
      }
      const leftMotion = computeCompactMotion(frames.map((f) => f.leftWrist), n);
      const rightMotion = computeCompactMotion(frames.map((f) => f.rightWrist), n);
      const bothFrames = frames.filter((f) => f.hasLeft && f.hasRight && f.leftWrist && f.rightWrist);
      const bothRatio = bothFrames.length / n;
      let interStart = 0, interEnd = 0;
      if (bothFrames.length > 0) {
        const f0 = bothFrames[0];
        const f1 = bothFrames[bothFrames.length - 1];
        interStart = Math.hypot(f0.leftWrist[0] - f0.rightWrist[0], f0.leftWrist[1] - f0.rightWrist[1]);
        interEnd = Math.hypot(f1.leftWrist[0] - f1.rightWrist[0], f1.leftWrist[1] - f1.rightWrist[1]);
      }
      const normPoseBlock = l2Normalize(temporalPoseSeq);
      const normMotionBlock = l2Normalize([
        ...spatialWristSeq,
        ...leftMotion,
        ...rightMotion,
        bothRatio * 2.0,
        interStart * 2.0,
        interEnd * 2.0,
        (interEnd - interStart) * 3.0,
      ]);
      const raw = [
        ...normPoseBlock.map((v) => v * 0.68),
        ...normMotionBlock.map((v) => v * 0.32),
      ];
      return { featureVector: l2Normalize(raw), trajectorySignature: normMotionBlock };
    }

    async function init() {
      try {
        const vision = await FilesetResolver.forVisionTasks('/api/isl-assist/internal/mediapipe-wasm');
        landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/api/isl-assist/internal/hand_landmarker.task',
            delegate: 'CPU',
          },
          runningMode: 'IMAGE',
          numHands: 2,
          minHandDetectionConfidence: 0.32,
        });
        window.__elarisLandmarkerReady = true;
      } catch (err) {
        window.__elarisLandmarkerError = err?.message || String(err);
      }
    }
    init();

    window.__extractDriveVideo = async (driveFileId, opts = {}) => {
      if (!landmarker) {
        return { ok: false, failureReason: window.__elarisLandmarkerError || 'landmarker_not_ready' };
      }

      const steps = Math.max(8, Math.min(20, Number(opts.sampleCount || 14)));
      const videoUrl = '/api/isl-assist/dictionary/stream/' + encodeURIComponent(driveFileId);
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';

      try {
        await new Promise((resolve, reject) => {
          let settled = false;
          const timer = setTimeout(() => {
            if (!settled) {
              settled = true;
              cleanup();
              reject(new Error('video_load_timeout'));
            }
          }, 22000);
          const onLoaded = () => {
            if (!settled) {
              settled = true;
              cleanup();
              resolve();
            }
          };
          const onErr = () => {
            if (!settled) {
              settled = true;
              cleanup();
              const code = video.error?.code;
              if (code === 4) reject(new Error('unsupported_codec_or_format'));
              else if (code === 3) reject(new Error('video_decode_error'));
              else reject(new Error('video_stream_error'));
            }
          };
          const cleanup = () => {
            clearTimeout(timer);
            video.removeEventListener('loadeddata', onLoaded);
            video.removeEventListener('error', onErr);
          };
          video.addEventListener('loadeddata', onLoaded);
          video.addEventListener('error', onErr);
          video.src = videoUrl;
        });

        const durationSec = Number.isFinite(video.duration) ? video.duration : 0;
        if (durationSec < 0.25) {
          return { ok: false, failureReason: 'video_duration_too_short', durationMs: Math.round(durationSec * 1000) };
        }

        const rawW = video.videoWidth || 640;
        const rawH = video.videoHeight || 360;
        const scale = rawW > 448 ? 448 / rawW : 1;
        const targetW = Math.max(160, Math.round(rawW * scale));
        const targetH = Math.max(120, Math.round(rawH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        const startT = Math.min(durationSec * 0.15, 0.8);
        const endT = Math.max(startT + 0.2, durationSec * 0.90);
        const snapshots = [];

        for (let i = 0; i < steps; i++) {
          const t = startT + ((endT - startT) * i) / Math.max(1, steps - 1);
          const seekOk = await new Promise((resolve) => {
            let done = false;
            const timer = setTimeout(() => {
              if (!done) {
                done = true;
                video.removeEventListener('seeked', onSeeked);
                resolve(false);
              }
            }, 3500);
            const onSeeked = () => {
              if (!done) {
                done = true;
                clearTimeout(timer);
                video.removeEventListener('seeked', onSeeked);
                resolve(true);
              }
            };
            video.addEventListener('seeked', onSeeked);
            try {
              video.currentTime = t;
            } catch {
              clearTimeout(timer);
              resolve(false);
            }
          });
          if (!seekOk || !ctx) continue;
          ctx.drawImage(video, 0, 0, targetW, targetH);
          const res = landmarker.detect(canvas);
          const snap = extractFrameSnapshot(res, Math.round(t * 1000));
          if (snap) snapshots.push(snap);
        }

        if (snapshots.length === 0) {
          return {
            ok: false,
            status: 'no_hands',
            failureReason: 'no_hands_detected',
            framesSampled: steps,
            framesWithHands: 0,
            durationMs: Math.round(durationSec * 1000),
            videoWidth: rawW,
            videoHeight: rawH,
          };
        }

        if (snapshots.length < 4) {
          return {
            ok: false,
            status: 'no_hands',
            failureReason: 'insufficient_hand_frames',
            framesSampled: steps,
            framesWithHands: snapshots.length,
            durationMs: Math.round(durationSec * 1000),
            videoWidth: rawW,
            videoHeight: rawH,
          };
        }

        const extracted = extractSequenceFeatureVector(snapshots);
        const frameSequence = extractResampledFrameSequence(snapshots, SEQ_STEPS);
        const { gestureType, handMode } = classifyGestureDynamics(snapshots);
        const poseMean = l2Normalize(computePhaseMeanPose(snapshots));

        return {
          ok: true,
          status: 'processed',
          framesSampled: steps,
          framesWithHands: snapshots.length,
          handCoverageRatio: Number((snapshots.length / steps).toFixed(3)),
          durationMs: Math.round(durationSec * 1000),
          videoWidth: rawW,
          videoHeight: rawH,
          gestureType,
          handMode,
          poseMean: poseMean.map((v) => Number(v.toFixed(6))),
          featureVector: extracted.featureVector.map((v) => Number(v.toFixed(6))),
          trajectorySignature: extracted.trajectorySignature.map((v) => Number(v.toFixed(6))),
          frameSequence: frameSequence.map((row) => row.map((v) => Number(v.toFixed(6)))),
        };
      } catch (err) {
        return {
          ok: false,
          status: 'failed',
          failureReason: err?.message || 'extraction_error',
        };
      } finally {
        try {
          video.pause();
          video.removeAttribute('src');
          video.load();
        } catch {
          // ignore
        }
      }
    };
  </script>
</body>
</html>`;
}

module.exports = { buildExtractorWorkerHtml };
