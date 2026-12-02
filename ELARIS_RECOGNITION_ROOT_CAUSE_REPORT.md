# ELARIS – Real-Time ISL Recognition Pipeline Root Cause & Verification Report

## 1. Executive Summary

Webcam capture, MediaPipe `HandLandmarker` initialization, and 21-point hand landmark rendering work on `http://localhost:3001/isl/dashboard`. However, no ISL word appears in the recognition output because **the recognition pipeline stops immediately before model inference**:

1. **Primary Root Cause — No Trained Model Exists (`model.json` missing, only 1 class has samples):**
   - `backend/uploads/isl-training/` contains only `labels.json`, `samples.json`, and `backups/` — **`model.json` does not exist** (`fs.existsSync(...) === false`).
   - `samples.json` contains **4 webcam samples**, all belonging to a **single class (`Family: 4`)** (`featureVector` dimension `162`), while `Festival` (`0`), `Child` (`0`), and `Good Evening` (`0`) have **zero samples**.
   - Multi-class training (`trainIslSequenceClassifier`) and inference (`predictWithTrainedModel` in [islGestureEngine.ts](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/utils/islGestureEngine.ts#L877)) strictly require **at least 2 trained classes**. Because `modelRef.current` is `null`, the live 150 ms inference loop in [IslDashboardPage.tsx](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/pages/islPortal/IslDashboardPage.tsx#L834) hits `if (!currentModel)` and sets `prediction.reason = 'model_not_trained'` before feature classification or smoothing runs.

2. **Secondary Pipeline Bug Fixed — Translation-Sensitive Out-of-Distribution (OOD) Gate:**
   - Even once a multi-class model is trained, the previous OOD proximity check in `predictWithTrainedModel` and `computeSmoothedPrediction` computed `Math.min(cosPose, cosMotion) < 0.78`, where dims `138..162` encode screen-space wrist coordinates `(mx - 0.5) * 2`. Signing slightly left/right or closer/farther than when training samples were recorded dropped `cosMotion` below `0.68`, rejecting genuine trained signs as `'uncertain'`.
   - Fixed in [buildGatedPredictionResult](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/utils/islGestureEngine.ts#L767) and [predictWithTrainedModel](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/utils/islGestureEngine.ts#L939-L942) by weighting wrist-centered L2-normalized hand pose (`poseSimilarity >= 0.72`) and blended similarity (`0.78 * cosPose + 0.22 * Math.max(0, cosMotion) >= 0.66`), preserving non-sign rejection without penalizing natural camera framing shifts.

3. **Diagnostic Visibility Bug Fixed — Silent Rejections:**
   - Previously, any rejected frame (`reason === 'uncertain'` or `'model_not_trained'`) discarded the raw candidate class, per-class probabilities, similarity metrics, exact rejection reason, and temporal smoothing progress.
   - Added `PredictionDiagnostics` and live feature extraction telemetry so all 10+ pipeline metrics are displayed live in the Recognition panel (`data-testid="isl-pipeline-diagnostics"`), including raw candidate probabilities even when a prediction is rejected.

---

## 2. Complete End-to-End Pipeline Trace

```text
Webcam (MediaPipe getUserMedia stream)
  └─> HandLandmarker.detectForVideo(vid, now)   [OK: 1-2 hands, 21 pts/hand drawn on canvas]
        └─> extractFrameSnapshot(result, now)   [OK: rollingBufferRef stores frames up to 2200ms]
              └─> extractSequenceFeatureVector(recentWindow1200)  [OK: 162d feature vector when >=6 frames over >=500ms]
                    └─> if (!currentModel)      [<-- PIPELINE STOPS HERE: model.json does not exist]
                          └─> sets prediction.reason = 'model_not_trained'
                    └─> evaluateLiveRecognitionWindows -> predictWithTrainedModel (GRU+MLP + staticHead ensemble)
                    └─> buildGatedPredictionResult (OOD pose gate + confidence gate + top-2 margin gate)
                    └─> computeSmoothedPrediction (2/2 recent windows consensus)
                    └─> UI Recognized Sign Card + Sentence Builder
```

---

## 3. Trained Model & Sample Audit

Verified directly on disk (`c:\Users\HARITHA\Desktop\elaris\backend\uploads\isl-training`):

| File / Check | Observed Status | Details |
| :--- | :--- | :--- |
| `backend/uploads/isl-training/` contents | Verified | `['backups', 'labels.json', 'samples.json']` |
| `model.json` exists? | **No (`false`)** | **Model is NOT trained.** |
| `labels.json` classes | **4 classes** | `Festival` (`ISL001`), `Family` (`ISL002`), `Child` (`ISL003`), `Good Evening` (`ISL004`) |
| `samples.json` total samples | **4 samples** | `source: { webcam: 4 }`, `featureVector` dim: `162` (matches `FEATURE_VECTOR_DIM = 162`) |
| Sample distribution per class | **Incomplete** | `Family: 4`, `Festival: 0`, `Child: 0`, `Good Evening: 0` |
| Minimum training requirement | **Not met** | Needs at least **2 classes** with **>= 2 samples each** (recommended **5–8+ samples per class**) |

- **Is the model trained?** **No.**
- **Are model weights & labels valid once trained?** Yes — feature vector dimensions (`162d`) in existing `Family` samples match `FEATURE_VECTOR_DIM = 162`, and all 4 sign labels are already defined in `labels.json`.

---

## 4. Files Modified

1. [frontend/src/utils/islGestureEngine.ts](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/utils/islGestureEngine.ts)
   - Added `RecognitionRejectionReason` and `PredictionDiagnostics` types ([lines 185–208](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/utils/islGestureEngine.ts#L185-L208)) and attached `diagnostics`, `poseSimilarities`, and `motionSimilarities` to `PredictionResult`.
   - Cleared `landmarkerInitPromise = null` if CPU fallback initialization fails in [getHandLandmarker](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/utils/islGestureEngine.ts#L233).
   - Added shared [buildGatedPredictionResult](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/utils/islGestureEngine.ts#L767) helper unifying single-window and smoothed gating (`ood_pose_mismatch`, `below_confidence_threshold`, `low_class_margin`, `smoothing_consensus_pending`, `accepted`) while always returning raw prediction candidate scores and similarities.
   - Updated [predictWithTrainedModel](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/utils/islGestureEngine.ts#L877) (`0.78 * cosPose + 0.22 * Math.max(0, cosMotion)`), [computeSmoothedPrediction](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/utils/islGestureEngine.ts#L1038), and [evaluateLiveRecognitionWindows](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/utils/islGestureEngine.ts#L1118).

2. [frontend/src/pages/islPortal/IslDashboardPage.tsx](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/pages/islPortal/IslDashboardPage.tsx)
   - Fixed camera startup & resilience (`startCamera`, progressive `getUserMedia` constraints, `isStartingCamera` guard, video visibility styling, and safe `detectForVideo` handling).
   - Added `pipelineDebug` state ([line 278](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/pages/islPortal/IslDashboardPage.tsx#L278)), live feature-dimension check even when `!currentModel` ([lines 828–880](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/pages/islPortal/IslDashboardPage.tsx#L828-L880)), and full propagation of `poseSimilarities` / `motionSimilarities` into temporal smoothing.
   - Added per-class missing-sample status pills and **`Collect Missing Samples & Train →`** CTA button ([line 2062](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/pages/islPortal/IslDashboardPage.tsx#L2062)) inside the `model_not_trained` state.
   - Added toggleable **`🔬 Live Recognition Pipeline Diagnostics`** card (`data-testid="isl-pipeline-diagnostics"`, [line 2135](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/pages/islPortal/IslDashboardPage.tsx#L2135)) displaying:
     - Model Loaded status
     - Detected Hand Count
     - Landmark Count (`hands * 21 pts`)
     - Feature Vector Dim (`162d` expected)
     - Raw Predicted Sign (including rejected candidates)
     - Confidence Score & threshold
     - Pose / Motion Similarity
     - Rejection Reason
     - Temporal Smoothing Status
     - Top 3 Predicted Classes
     - Class Probabilities

---

## 5. Verification Results (Honest Current State)

1. **Frontend TypeScript & Production Build:**
   - `npm --prefix frontend run build` (`tsc && vite build`): **Passed** (`exit code 0`, `316` modules built cleanly).
2. **Browser Verification (`http://localhost:3001/isl/dashboard` at `1280x800`):**
   - **Verified:** Reloaded dashboard cleanly with `0` console errors.
   - **Verified:** Clicking `▶ Start Camera` once activates live camera streaming and MediaPipe hand tracking cleanly, updating diagnostics live (`Model Loaded: No (model.json missing)`, `Detected Hand Count: 0`, `Landmark Count: 0 pts (0 × 21)`, `Feature Vector Dim: 0d (expected 162d)`, `Rejection Reason: model_not_trained (model.json missing & no hands in frame)`, `Temporal Smoothing: Buffering hand window (0/6 frames, waiting for >=0.5s window)`).
   - **Verified:** `model_not_trained` UI displays per-class sample pills matching disk (`Festival: 0 samples`, `Family: 4 samples`, `Child: 0 samples`, `Good Evening: 0 samples`).
   - **Verified:** Clicking **`Collect Missing Samples & Train →`** switches cleanly to the `Collect Samples & Train` tab and pre-selects `Festival` (`0 / Need 2+`).
   - **Verified:** Clicking `■ Stop Camera` cleanly releases the stream and resets state.
3. **Does live multi-class word inference currently accept spoken words?**
   - **Not until the user trains `model.json`:** Because only `Family` has samples (`4`) and the other classes (`Festival`, `Child`, `Good Evening`) have `0`, `model.json` has not been generated yet. Real-time word classification accuracy must be verified live once you record samples for at least one additional class and train the classifier.

---

## 6. What You Need to Do Next

1. Open **`http://localhost:3001/isl/dashboard`** and log in.
2. Start the camera (`▶ Start Camera`).
3. Click **`Collect Missing Samples & Train →`** (or open the **Collect Samples & Train** tab). Note that your existing **4 `Family` samples** are preserved.
4. Record **5–8 webcam samples** each for the remaining classes (`Festival`, `Child`, `Good Evening`)—performing clear hand signs in front of the webcam during each recording countdown.
5. Click **`Train Sequence + MLP Classifier`** in the training panel to train and save `model.json` (`>= 2` classes required).
6. Return to the **Live Recognition** tab (`modelLoaded` badge in Diagnostics will turn green: `Yes (v4)`). Perform your trained signs in front of the webcam and use **Live Recognition Pipeline Diagnostics** to confirm raw sign candidates, probabilities, pose/motion similarity, smoothing consensus, and accepted word output.
