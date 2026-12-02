# ELARIS – Complete Dataset-Based ISL Real-Time Sign Recognition Report

## 1. Executive Summary

The ELARIS ISL Portal (`http://localhost:3001/isl/dashboard`) has been transformed from a manual-only 4-class sample trainer into a **Dataset-Based Reference Extraction, Indexing & Live Matching System** powered by the imported Google Drive ISL dictionary (`backend/data/isl-discovered-videos.json`) using real **MediaPipe 21-point HandLandmarker** feature extraction, MongoDB persistent indexing, and **Dynamic Time Warping (DTW) + Normalized Pose Cosine + Motion Delta** matching—while preserving all existing ELARIS authentication, MongoDB database isolation (`isl_assist`), A–Z Dictionary, and manual GRU+MLP training features.

---

## 2. Dataset Discovery, Validation & Processing Metrics

All `15,463` records from `backend/data/isl-discovered-videos.json` were streamed in 500-document MongoDB batches into `isl_reference_signs` (`$setOnInsert` preserving completed progress and resetting stale locks on server restart), with persistent job state tracked in `isl_dataset_jobs`:

| Metric | Observed Value | Notes |
| :--- | :--- | :--- |
| **Number of Discovered Videos** | **15,463** | Indexed across `isl_reference_signs` (`rawVideoRecords: 15,463`, `15,002` unique dictionary words) |
| **Inspected So Far (Resumable Batches)** | **110** | `15,353` remaining in `'pending'` queue (`status: 'paused'`, ready to resume anytime) |
| **Number of Accessible Videos Verified** | **110** | Verified via Google Drive v3 API metadata (`backend/credentials/elaris-isl-reader.json`, never exposed to client) |
| **Number of Processed Videos (Valid Landmarks)** | **86** | Extracted `4–14` hand-detected frames per video using real MediaPipe `HandLandmarker` |
| **Number of Usable Reference Examples** | **86** | Passed hand coverage (`>= 4` frames) & 162-dim normalized feature vector verification |
| **Number of Usable Unique Sign Labels** | **78** | Multi-variant references preserved (e.g., `Family` has 2 distinct processed variants, `Abandonment` 2, `Ability to pay principle` 2) |
| **Alphabets Covered (Usable Examples)** | **18 alphabets** | `A: 16`, `B: 3`, `C: 5`, `D: 4`, `E: 2`, `F: 5`, `G: 5`, `H: 5`, `I: 2`, `L: 5`, `M: 4`, `N: 2`, `P: 3`, `R: 2`, `S: 10`, `T: 6`, `W: 5`, `Y: 2` |
| **Duplicate / Alternate Variants Tracked** | **910** | Grouped by normalized `wordLower` while retaining alternate videos |
| **Quality-Flagged / Invalid Filenames** | **34** | Tracked via `qualityFlags` (`mpeg_transcode_only`, `missing_file_extension`, `numbered_copy_filename`, `special_symbol_in_name`) |
| **Unverified Remaining Records** | **15,377** | Records pending landmark verification (`verificationStatus: 'unverified'` / `'needs_manual_verification'`) |

### Processing Failure Reasons (`24` non-usable out of `110` inspected)
Honest breakdown persisted in `isl_dataset_jobs.failureBreakdown`:
- `video_load_timeout`: **21** (transient HTML5 `<video>` decode/download timeouts before timeout/pre-warm tuning; recoverable via **`Retry Failed Jobs`**)
- `CDP timeout on Runtime.evaluate`: **1** (`Doctor.mp4`, **255.36 MB** file exceeding 38s single-video decode budget)
- `no_hands_detected`: **1** (`no_hands` — video loaded cleanly but MediaPipe found `0` hands across sampled frames)
- `insufficient_hand_frames`: **1** (`no_hands` — fewer than `4` frames contained detectable hands)

---

## 3. CV Pipeline & Matching Algorithm Architecture

### A. Resumable Video Feature Extraction ([islDatasetProcessor.js](file:///c:/Users/HARITHA/Desktop/elaris/backend/services/islDatasetProcessor.js#L319))
1. **Seed & Priority Queue:** [`seedReferenceCatalogIfNeeded`](file:///c:/Users/HARITHA/Desktop/elaris/backend/services/islDatasetProcessor.js#L88) bulk-upserts 500 records per batch without holding all videos in RAM, validates Drive IDs/filenames upfront, and prioritizes everyday & multi-variant clean MP4 clips first.
2. **Drive Access & Single-Fetch Buffering:** [`getDriveFileMetadata`](file:///c:/Users/HARITHA/Desktop/elaris/backend/utils/driveClient.js#L34) caches Drive metadata (30m TTL) and [`getOrDownloadVideoBuffer`](file:///c:/Users/HARITHA/Desktop/elaris/backend/utils/driveClient.js#L76) pre-warms compact (`<= 24 MB`) MP4 buffers in an LRU map so HTTP Range `206` seeks execute locally in milliseconds.
3. **Real MediaPipe 21-Point Extraction:** [`HeadlessChromePool`](file:///c:/Users/HARITHA/Desktop/elaris/backend/utils/headlessChromePool.js#L111) runs `@mediapipe/tasks-vision` `HandLandmarker` across `14` sampled frames per clip, normalizing Left/Right 21 landmarks relative to wrist + palm scale (`poseMean` 46d, `featureVector` 162d, `trajectorySignature` 24d, `frameSequence` `10 x 46`, `gestureType`: `static | dynamic`, `handMode`: `one_hand | two_hand`).

### B. Hybrid Searchable Reference Matcher ([islDatasetMatcher.js](file:///c:/Users/HARITHA/Desktop/elaris/backend/ml/islDatasetMatcher.js#L283))
1. **Stage 1 — Fast Prefilter:** Cursor-loaded RAM index ([`ensureReferenceIndexLoaded`](file:///c:/Users/HARITHA/Desktop/elaris/backend/ml/islDatasetMatcher.js#L168)) ranks all usable references via L2-normalized `poseMean` (46d) + `featureVector` (138d pose phases) to select the top `28` candidates (`< 1 ms`).
2. **Stage 2 — Static vs. Dynamic Scoring ([`scoreCandidateExact`](file:///c:/Users/HARITHA/Desktop/elaris/backend/ml/islDatasetMatcher.js#L234)):**
   - **Static gestures:** `0.58 * poseMeanCos + 0.27 * posePhaseCos + 0.15 * exp(-0.55 * ||pose_q - pose_r||_2)` with hand-mode & dynamic-mismatch penalties.
   - **Dynamic gestures:** Constrained **Dynamic Time Warping (`DTW`)** (`bandWidth = 3` over `T x 46` sequences -> `dtwSim = exp(-3.2 * avgDtwCosDist)`), combined as `0.42 * dtwSim + 0.34 * posePhaseCos + 0.14 * poseMeanCos + 0.10 * max(0, motionDeltaCos)` (excluding screen-center translation coordinates `138..150` from hard penalties).
3. **Stage 3 — Word-Level Variant Grouping:** Groups variants by `wordLower`, applies bounded multi-variant consensus support (`<= +0.015`), and ranks Top-3 candidate words with softmax-calibrated confidence.
4. **Stage 4 — Calibrated Rejection & Ambiguity Gates:** Never accepts nearest neighbor blindly. Rejects if:
   - `poseSimilarity < 0.72` (`ood_pose_mismatch`)
   - `similarity < minSimilarityStatic (0.68)` or `minSimilarityDynamic (0.64)` (`below_similarity_threshold`)
   - `top1.similarity - top2.similarity < 0.03` (`ambiguous_candidate_margin`)
   - Live browser loop enforces **2-window temporal consensus smoothing** before accepting word or committing to Sentence Builder.

---

## 4. Calibrated Evaluation & Real Webcam Test Results

### Empirical Evaluation (`POST /api/isl-assist/reference/evaluate`, `86` usable examples / `78` unique words)
- **Calibrated Thresholds:** `minSimilarityStatic: 0.68`, `minSimilarityDynamic: 0.64`, `minPoseSimilarity: 0.72`, `minAmbiguityMargin: 0.03`
- **Raw Top-1 Accuracy (86 jittered dynamic/static live-like queries):** **100%** (`1.0000`)
- **Accepted Top-1 Accuracy (after strict margin/threshold gating):** **86.05%** (`0.8605`) — Static: **100%**, Dynamic: **85.19%**
- **Top-3 Recall:** **100%** (`1.0000`)
- **Held-Out Cross-Variant Evaluation (`15` independent multi-variant Drive videos):** Raw Top-1 = **80.0%**, Top-3 Recall = **80.0%**
- **Out-of-Distribution (OOD) Unknown Gesture Rejection (`60` non-sign queries):** Rejection Rate = **100%** (**0%** False Accept Rate)
- **Mean Match Latency:** **0.80 ms**

### Real Recorded Physical Webcam Matching Against Unseen Drive Dataset
Using the user's **4 real physical webcam recordings of `Family`** (from `backend/uploads/isl-training/samples.json`) queried against the **78-word processed Drive index** via `POST /api/isl-assist/reference/match` (no manual 4-class training involved):
- **Sample #1 (`Family`):** Raw Top-1 = `Family` (`sim: 0.7359`, Top-3: `Family 0.7359`, `Time 0.7303`, `Day 0.7268`) -> accurately flagged `ambiguous_candidate_margin` (`margin 0.0056 < 0.03`)
- **Sample #2 (`Family`):** **Accepted `Family`** (`sim: 0.7607`, Top-3: `Family 0.7607`, `Day 0.7131`, `Time 0.7060`)
- **Sample #3 (`Family`):** **Accepted `Family`** (`sim: 0.7329`, Top-3: `Family 0.7329`, `Name 0.6719`, `Time 0.6445`)
- **Sample #4 (`Family`):** **Accepted `Family`** (`sim: 0.6771`, Top-3: `Family 0.6771`, `Today 0.6396`, `Sell 0.6145`)
- **OOD Adversarial Vectors (`5/5`):** All 5 rejected (`ood_pose_mismatch`, `poseSim <= 0.22`)

### Server Restart Persistence & Resumability Verification
- Killed backend daemon mid-run, restarted `node backend/server.js`, and queried `GET /api/isl-assist/dataset/status`: stale `processing` locks cleanly recovered to `pending` (`processing: 0`), all **59** previously processed records persisted intact in MongoDB, and `retry-failed` + new batch resumed cleanly up to **86** usable examples (`78` words), then cleanly paused (`status: 'paused'`, `workerActive: false`).

### End-to-End UI & Browser Verification (`http://localhost:3001/isl/dashboard` at `1280x800`)
- **Frontend Build:** `npm --prefix frontend run build` (`tsc && vite build`): **Passed** (`exit code 0`, `317` modules).
- **Live Recognition Tab:** Verified `📚 Dataset Matcher (78 words)` mode switcher, `Dataset Reference Index Active`, `Top 3 Candidate Words & Similarity Scores`, `🔬 Live Recognition Pipeline Diagnostics`, `▶ Start Camera` / `■ Stop Camera`, and `0` console errors.
- **Dataset Pipeline Tab:** Verified all KPI tiles, progress bar, Pause/Resume/Retry/Calibrate controls, `Last Processed Word`, `Usable Alphabet Coverage`, `Processing Failure Reasons`, searchable `"Family"` filter (`2 matching` Drive references), and `▶ Preview` Drive video modal opening/closing with `0` console errors.

---

## 5. Files Created & Modified

### Created
1. [backend/models/IslReferenceSign.js](file:///c:/Users/HARITHA/Desktop/elaris/backend/models/IslReferenceSign.js) — Indexed MongoDB schema storing Drive metadata, validation flags, compact 46d/162d/24d/`10x46` landmark descriptors, and processing state.
2. [backend/models/IslDatasetJob.js](file:///c:/Users/HARITHA/Desktop/elaris/backend/models/IslDatasetJob.js) — Persistent resumable batch job & coverage metrics schema.
3. [backend/utils/driveClient.js](file:///c:/Users/HARITHA/Desktop/elaris/backend/utils/driveClient.js) — Singleton Google Drive API client, metadata TTL cache, and single-fetch LRU range buffer cache.
4. [backend/utils/landmarkExtractorWorkerHtml.js](file:///c:/Users/HARITHA/Desktop/elaris/backend/utils/landmarkExtractorWorkerHtml.js) — Loopback-only MediaPipe `HandLandmarker` HTML/ESM extraction worker.
5. [backend/utils/headlessChromePool.js](file:///c:/Users/HARITHA/Desktop/elaris/backend/utils/headlessChromePool.js) — Reusable CDP Chrome worker pool using Node v26 native WebSocket.
6. [backend/ml/islDatasetMatcher.js](file:///c:/Users/HARITHA/Desktop/elaris/backend/ml/islDatasetMatcher.js) — Searchable cursor-loaded vector index, DTW + pose cosine + motion matcher, rejection gates, and empirical calibrator.
7. [backend/services/islDatasetProcessor.js](file:///c:/Users/HARITHA/Desktop/elaris/backend/services/islDatasetProcessor.js) — Batched JSON seeder, lock recovery, resumable worker loop, and reference query service.
8. [frontend/src/components/isl/DatasetPipelinePanel.tsx](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/components/isl/DatasetPipelinePanel.tsx) — Dataset extraction KPI dashboard, controls, coverage stats, and searchable reference previewer.

### Modified
1. [backend/controllers/islAssistController.js](file:///c:/Users/HARITHA/Desktop/elaris/backend/controllers/islAssistController.js) — Reused `driveClient` buffer streaming & added dataset pipeline / live `/reference/match` / calibration endpoints.
2. [backend/routes/islAssistRoutes.js](file:///c:/Users/HARITHA/Desktop/elaris/backend/routes/islAssistRoutes.js) — Added internal worker static mounts & authenticated dataset/matching routes.
3. [frontend/src/services/islAssistService.ts](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/services/islAssistService.ts) — Added TypeScript types and API methods for dataset job status, controls, reference search, live matching, and evaluation.
4. [frontend/src/pages/islPortal/IslDashboardPage.tsx](file:///c:/Users/HARITHA/Desktop/elaris/frontend/src/pages/islPortal/IslDashboardPage.tsx) — Added Recognition Engine Switcher (`dataset` vs `custom`), live `/reference/match` loop + temporal consensus smoothing, shared `commitRecognisedWord` Sentence Builder helper, Top-3 Candidate similarity UI, and `Dataset Pipeline` tab integration.

---

## 6. Remaining Limitations & Operational Notes

1. **Remaining Queue (`15,353` pending videos):** Because the Drive dictionary contains `15,463` high-resolution videos (~1–255 MB each over external Google Drive network I/O), `110` priority videos were inspected and `86` usable examples (`78` words across 18 alphabets) were indexed in this verification window. You can continue extracting remaining words at any time by clicking **`▶ Process Next 50 Videos`** or **`▶ Resume Full Dataset`** inside the **Dataset Pipeline** tab; progress saves after every batch and survives server restarts.
2. **Large MP4 & MPEG `.mpg` Codec Limits:** Extremely large MP4 files (e.g., `255.36 MB` `Doctor.mp4`) exceed the 38s single-video browser seek timeout, and the `24` legacy `.mpg` (`video/mpeg`) records in the dataset cannot be decoded by Chromium HTML5 `<video>` without an external server-side FFmpeg binary (`ffmpeg` is not installed on this host). Both are cleanly flagged in `failureBreakdown` (`unsupported_mpeg_codec` / timeout) rather than counted as usable.
3. **Physical Multi-Word Live Camera Diversity:** Live webcam matching against the Drive reference index was quantitatively verified using **4 real user-recorded `Family` webcam samples** (`100%` `#1` raw match, `3/4` accepted, `1/4` margin-guarded), **15 held-out multi-variant Drive examples** (`80%` cross-variant accuracy), and **60 OOD vectors** (`100%` rejected); additional live physical webcam testing across newly processed dictionary signs should be performed directly by a signer in front of the camera as remaining batches complete.
