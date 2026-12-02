# ELARIS – Real-Time Indian Sign Language Recognition & Sentence Builder Implementation Report

**Date:** 2026-12-01  
**Project Root:** `c:\Users\HARITHA\Desktop\elaris`  
**Frontend URLs:** `http://localhost:3001/isl/dashboard` (user Vite server) & `http://localhost:3000/isl/dashboard`  
**Backend API URL:** `http://localhost:8787`  

---

## 1. Files Created

| File | Purpose |
|---|---|
| `backend/ml/islSequenceModel.js` | Reproducible Node.js multi-class GRU Sequence + Spatial-Temporal MLP Ensemble trainer, stratified train/validation splitter, per-class metrics, confusion matrix, and static/dynamic classifier |
| `backend/models/IslDictionaryEntry.js` | Mongoose schema & indexes on `isl_assist.isl_dictionary_entries` (`wordLower`, `alphabet`, `language`, `driveFileId`, `variants[]`) |
| `backend/models/IslModelVersion.js` | Mongoose schema on `isl_assist.isl_model_versions` storing lightweight model version & evaluation metadata (without large weight arrays) |
| `backend/models/IslRecognitionHistory.js` | Mongoose schema on `isl_assist.isl_recognition_histories` tracking authenticated user sign & sentence events |
| `backend/services/islDatasetPipeline.js` | Dataset grouping, duplicate-variant preservation, quality flagging, MongoDB idempotent upsert, and preparation reporting |
| `backend/scripts/prepareIslDataset.js` | Standalone CLI runner for `islDatasetPipeline.js` |
| `backend/data/isl-dataset-preparation-report.json` | Generated dataset quality and landmark-sequence preparation report |
| `backend/backups/pre-isl-v2/*.bak` | Pre-change backups of `samples.json`, `islAssistController.js`, `islAssistRoutes.js`, `IslSign.js`, `islGestureEngine.ts`, `islAssistService.ts`, and `IslDashboardPage.tsx` |
| `ELARIS_ISL_INTEGRATION_AUDIT.md` | Prior audit report of the 15,463-video Drive discovery dataset |
| `ELARIS_ISL_RECOGNITION_IMPLEMENTATION_REPORT.md` | This implementation & verification report |

---

## 2. Files Modified

| File | Summary of Changes |
|---|---|
| `.gitignore` | Added `credentials/`, `backups/`, and `*elaris-isl-reader*.json` so Google service account credentials and pre-edit backups are never tracked |
| `backend/server.js` | Added structured JSON `404` handler for `/api/*` before the React SPA HTML catch-all |
| `backend/routes/islAssistRoutes.js` | Added JWT `authenticate` protection to dictionary, dynamic labels, training, evaluation, and history routes; registered new endpoints while keeping local/Drive stream endpoints intact |
| `backend/controllers/islAssistController.js` | Added paginated A–Z/Hindi dictionary queries, single-word lookup, dictionary stats, allowlisted Drive MP4 stream proxy, dynamic label CRUD, per-sample delete + backup-before-write, backend GRU+MLP training, evaluation, and history endpoints |
| `frontend/src/utils/islGestureEngine.ts` | Upgraded from hardcoded 4-class MLP-only engine to dynamic multi-class GRU Sequence + Spatial-Temporal MLP Ensemble inference, resampled `16 x 46` frame sequence extraction, static vs dynamic + one-hand vs two-hand classification, and Drive/local reference video landmark extraction |
| `frontend/src/services/islAssistService.ts` | Added TypeScript API clients for dictionary pagination/stats/word lookup, dynamic labels, sample curation, backend training/evaluation, and recognition history |
| `frontend/src/pages/islPortal/IslDashboardPage.tsx` | Preserved ELARIS purple/white/orange UI & existing features while adding Hand Detection Status, dynamic multi-class Sample Collection & Label Manager, Model Performance & Confusion Matrix tab, Recognized Sentence Builder (`Add Word`, `Undo Last Word`, `Clear Sentence`, `Copy Sentence`, `Speak Sentence`, inline word correction), Dictionary Reference Lookup on recognition, and separate A–Z/Hindi paginated Drive Dictionary browser |
| `frontend/src/pages/islPortal/IslDashboardPage.module.css` | Added responsive styling for Recognized Sentence Builder, Recent Words pills, Confusion Matrix tables, A–Z alphabet buttons, and Google Drive preview iframe modal |

---

## 3. AI Model Architecture

Because Python (`python`/`pip`) is not installed on this Windows host, the training & evaluation pipeline is built natively in Node.js (`backend/ml/islSequenceModel.js`) paired with real-time browser MediaPipe `HandLandmarker` WASM (`@mediapipe/tasks-vision`) running GPU/CPU delegates in the browser:

1. **Landmark Tracking & Representation (`islGestureEngine.ts`):**
   - Tracks up to `2` hands simultaneously (`21` 3D landmarks per hand).
   - Normalizes each hand relative to wrist position and palm scale (`dist3(wrist, middleMCP)`), computing `23` geometric/extension features per hand (`46` dims total across Left + Right hands).
   - Records two synchronized representations per gesture sample:
     - **Temporal Sequence Tensor (`T x 46`):** Uniformly resampled to `T = 16` chronological frame vectors (and deterministically reconstructs `3` temporal phase steps for legacy `162`-dim samples such as the preserved `Family` webcam samples).
     - **Spatial-Temporal Summary Vector (`162` dims):** `3` temporal phases (`Start`, `Middle`, `End` × `46` dims = `138`) concatenated with `24` normalized wrist trajectory, speed, presence-ratio, and two-hand relative distance features.
   - Automatically classifies motion profile (`static` vs `dynamic`) and handedness (`one_hand` vs `two_hand`) from wrist travel and start-vs-end pose similarity.

2. **Hybrid GRU Sequence + Spatial-Temporal MLP Ensemble (`backend/ml/islSequenceModel.js`):**
   - **Recurrent GRU Branch:** 1-layer Gated Recurrent Unit (update gate $z_t$, reset gate $r_t$, candidate $\tilde{h}_t$, hidden state $h_t$) with hidden state size `min(28, max(16, K*4))`, temporal mean + final hidden pooling, linear projection, and Softmax, trained via Backpropagation Through Time (BPTT) + Adam (`75` epochs) with gradient clipping (`[-5, 5]`) and L2 regularization (`0.0015`).
   - **Spatial-Temporal MLP Branch:** 2-layer standardized LeakyReLU MLP (`162 -> min(48, max(24, K*6)) -> K`) trained with Adam (`140` epochs, L2 `0.002`).
   - **Ensemble & Out-Of-Distribution (OOD) Gate:** Combines calibrated probabilities (`0.55 * P_gru + 0.45 * P_mlp`) and rejects unknown/uncertain gestures unless pose cosine similarity and motion similarity meet threshold (`>= 0.78`), confidence meets threshold (default `>= 0.65`, configurable `0.55`/`0.65`/`0.75`), and top-1 vs top-2 margin `>= 0.16`.

3. **Reproducible Evaluation & Anti-Repeat Smoothing:**
   - Uses deterministic stratified holdout split (`~75%` train / `~25%` unseen validation, preserving `>= 1` validation sample per class).
   - Evaluates strictly on unseen validation samples, producing `trainAccuracy`, `validationAccuracy`, `staticAccuracy`, `dynamicAccuracy`, per-class `precision`/`recall`/`f1Score`/`accuracy`, and the full `K x K` confusion matrix.
   - Live browser inference evaluates sliding windows every `150ms` across a `4`-tick consensus smoother and commits words to **Recognized Sentence** only after `>= 2` stable matching ticks plus label change or neutral reset + configurable cooldown (`1.2s`/`1.8s`/`2.5s`).

---

## 4. Dataset Preparation Results

Running `node backend/scripts/prepareIslDataset.js` against `backend/data/isl-discovered-videos.json` produced:
- **Raw Drive video records read:** `15,463` (`0` scanner errors)
- **Grouped unique word entries:** `15,002` (`13,540` English, `1,462` Hindi)
- **Multi-variant word groups preserved:** `449` (`461` alternate sign variants retained inside `variants[]`, none silently discarded)
- **MongoDB upsert status (`isl_assist.isl_dictionary_entries`):** `15,002` documents synced idempotently with unique `wordLower` & `driveFileId` constraints and `word` text index (`language_override: 'textSearchLangOverride'`)
- **Reference Video Landmark Inspection (Live MediaPipe WASM in Chromium):**
  - `Festival` (local `ISLRTC 300`, dynamic, two-hand): `11/16` frames tracked (`5` failed frames)
  - `Family` (local `ISLRTC 300`, dynamic, two-hand): `8/16` frames tracked (`8` failed frames)
  - `Child` (local `ISLRTC 300`, dynamic, one-hand): `4/16` frames tracked (`12` failed frames)
  - `Good Evening` (local `ISLRTC 300`, dynamic, one-hand): `12/16` frames tracked (`4` failed frames)
  - `Hello` (streamed Drive `.mp4` via `/api/isl-assist/dictionary/stream/1q25_z8OFiFiWlSAKuESn4mw9Cytpxmr3`): `0/16` frames tracked in headless seek test (because the Drive proxy pipes HTTP `200` without byte-range `206` seeking yet; see Section 11).

**Important Dataset Limitation:** The `15,463` Google Drive videos are dictionary/reference clips (~1 studio clip per word, varying durations/angles, `24` `.mpg` files, `449` multi-variant groups). A single reference video cannot generalize to webcam angles and backgrounds alone; learners should collect `>= 5` real webcam samples per added label.

---

## 5. Number of Usable Training Samples per Sign (Current Saved Dataset)

Persisted in `backend/uploads/isl-training/samples.json` (all original samples preserved untouched):
- **`Family` (`ISL002`):** **`4` usable live webcam samples** (`1` classified `static`, `3` classified `dynamic`, `22–33` hand frames per sample, `0` invalid).
- **`Festival`, `Child`, `Good Evening`, and any newly added custom labels:** **`0` webcam samples saved yet** (user must record live webcam samples via `Collect Samples & Train`).

---

## 6. Actual Training and Validation Metrics

- **Active Saved User Model (`backend/uploads/isl-training/model.json`):** Currently **`Not trained yet`** (`GET /api/isl-assist/training/model-status` -> `{ trained: false }`), because only `1` class (`Family`) currently has real webcam samples in `samples.json`, whereas stratified train/validation training explicitly requires **`>= 2` classes with `>= 2` samples each** (no fake accuracy values are fabricated).
- **Verified In-Memory ML Pipeline Unit Test (`node` script using real `Family` webcam samples + 2 synthetic temporal classes `HELLO` [static, 5 samples] & `YES` [dynamic, 5 samples]):**
  - **Model Version Generated:** `v4.0-2026-12-01T16-09-15-864Z`
  - **Split:** `11` train / `3` held-out validation samples across `3` classes (`Family`, `HELLO`, `YES`)
  - **Train Accuracy:** `100%` (`1.0`)
  - **Held-Out Validation Accuracy:** `100%` (`1.0` on `3` validation samples; `staticAccuracy: 1.0`, `dynamicAccuracy: 1.0`)
  - **Confusion Matrix (`[Family, HELLO, YES]`):** `[[1, 0, 0], [0, 1, 0], [0, 0, 1]]`
  - *Caveat:* Synthetic `HELLO`/`YES` vectors in this unit test only verify mathematical convergence, stratified splitting, and evaluation reporting of the GRU+MLP code; real-world accuracy depends strictly on live webcam recordings collected by the user.

---

## 7. API Endpoints

Base path: `/api/isl-assist` (and `/api/v1/isl-assist`). All endpoints below require JWT `authenticate` except health and raw video stream tags:

| Method & Endpoint | Purpose |
|---|---|
| `GET /health` | Checks `isl_assist` MongoDB connectivity |
| `GET /videos/:filename` | Streams core local `.mp4` signs with HTTP `206` range support |
| `GET /dictionary` | Paginated A–Z / `0-9` / `Hindi` / language / search lookup over `15,002` grouped words |
| `GET /dictionary/word/:word` | Fetches single word match + `variants[]` + local sign metadata (`404` JSON if absent) |
| `GET /dictionary/stats` | Aggregated counts by alphabet (`A–Z`, `0-9`, `Hindi`) and language (`English`, `Hindi`) |
| `GET /dictionary/stream/:driveFileId` | Streams allowlisted Drive `.mp4` for MediaPipe reference video inspection |
| `GET /signs` | Legacy 4-sign `isl_signs` lookup (now also supports `?alphabet=`) |
| `GET /labels`, `POST /labels`, `DELETE /labels/:label` | Dynamic sign class registry linked with dictionary matches |
| `GET /training/state`, `GET /training/dataset-status` | Training samples, dynamic labels, static/dynamic breakdown, model & dataset prep report |
| `POST /training/prepare-dataset` | Runs `islDatasetPipeline.js` and syncs MongoDB dictionary |
| `POST /training/samples`, `DELETE /training/samples/:id` | Saves/appends/deletes individual samples (auto-backs up prior `samples.json`) |
| `POST /training/train`, `GET /training/model-status` | Trains GRU+MLP ensemble on stratified split, saves versioned `model.json` & `IslModelVersion` metadata |
| `GET /training/evaluation`, `POST /training/evaluate` | Retrieves or re-runs held-out split evaluation & confusion matrix |
| `GET /recognition/history`, `POST /recognition/history` | Stores & retrieves user-scoped recognition/sentence events |

---

## 8. How to Start the Application

1. Ensure MongoDB (`127.0.0.1:27017/isl_assist` local + `MONGODB_URI` in `.env`) is running.
2. (One-time / whenever CSV/Drive scan changes) Populate/refresh the MongoDB dictionary index:
   ```bash
   node backend/scripts/prepareIslDataset.js
   ```
3. Start the backend server (`http://localhost:8787`):
   ```bash
   node backend/server.js
   ```
4. Start the frontend Vite dev server (port `3000` or `3001`):
   ```bash
   cd frontend && npm run dev
   ```
5. Open `http://localhost:3001/isl/dashboard` (sign in at `/isl/login` if unauthenticated).

---

## 9. How to Add New Sign Labels

1. Open `Live ISL Sign Mirror & Camera Recognition` -> **Collect Samples & Train** tab.
2. Type any new word in **`New label (e.g. HELLO)`** (plus optional meaning) and click **`+ Add Label`** (or click **`📷 Train in Camera`** on any word card inside the A–Z Dictionary).
3. Click the newly added label tile, click **`▶ Start Camera`**, and record **`5+`** live `1.6s` webcam samples across slightly varied angles/distances (using `🗑 Delete` on any weak sample).
4. Repeat for at least `2` sign classes total (for example, `Festival` + `Family` + `HELLO` + `HOW` + `ARE` + `YOU`).
5. Click **`🧠 Train Sequence + MLP Classifier`** to train the GRU + MLP model on the backend and view real held-out accuracy & the confusion matrix under **`Model Performance`**.

---

## 10. Actual Test Results

- **Production Frontend Build (`npm --prefix frontend run build`):** **Passed** (`exit code 0`, `316` modules compiled via `tsc && vite build`).
- **Dataset Pipeline (`node backend/scripts/prepareIslDataset.js`):** **Passed** (`15,463` records grouped into `15,002` unique words imported idempotently into `isl_assist.isl_dictionary_entries`).
- **API Auth & Endpoint Suite (`http://localhost:8787`):** **Passed**
  - Unauthenticated requests to `/dictionary`, `/training/state`, `/training/train`, `/labels` returned HTTP `401`.
  - Unknown `/api/isl-assist/nonexistent-endpoint` returned HTTP `404` JSON.
  - Authenticated `/dictionary?alphabet=H&limit=5` (`524` words -> `200`), `?language=Hindi&alphabet=Hindi` (`1,462` words -> `200`), `/dictionary/word/Hello` (`200`), missing word `/dictionary/word/NonExistentCustomSignXYZ` (`404`), `/dictionary/stats` (`200`), `/labels` (`200`), `/training/dataset-status` (`200`), `/training/model-status` (`200`), `/recognition/history` (`200`), Drive stream proxy `Hello.mp4` (`200 video/mp4`).
- **Live Browser E2E Verification (`http://localhost:3001/isl/dashboard`):** **Passed** (`0` console errors):
  - Stats cards verified (`15,002 Words`, `4 Samples`, `0 Words` Sentence Builder Queue).
  - Virtual webcam start/stop (`▶ Start Camera` -> `● Camera Active – Tracking Hands • No hand detected`) + uncertain/no-hand warning banner verified cleanly.
  - Added & removed dynamic `HELLO` label (`POST 201` / `DELETE 200`), verified `4` preserved `Family` webcam samples with per-sample `Delete` buttons, ran MediaPipe WASM landmark inspection across `Festival`, `Family`, `Child`, `Good Evening`, and Drive `Hello.mp4`.
  - Verified `Recognized Sentence` UI & action controls (`+ Add Word`, `Undo Last Word`, `Clear Sentence`, `Copy Sentence`, `Speak Sentence`) positioned directly below the webcam feed.
  - Verified full A–Z Dictionary (`H` -> `Hello`, Drive `previewUrl` iframe modal) and `Core ISLRTC (4)` (`Festival.mp4` `206`).
  - Mobile `390x844` layout check verified `0` overflowing elements (`maxRightEdge = 370.8px <= 390px`).
- **Tests Not Performable in Headless Sandbox:**
  - Live human physical signing accuracy (`HELLO HOW ARE YOU`), real-time speaker audio verification of `window.speechSynthesis`, and multi-day persistence across physical camera sessions (no physical camera or human signer present in headless browser).

---

## 11. Remaining Limitations

1. **Physical Webcam Dataset Coverage:** Only `Family` currently has real webcam recordings (`4` samples) in `samples.json`. Real multi-sign live recognition (`Festival`, `Family`, `Child`, `Good Evening`, `HELLO`, `HOW`, `ARE`, `YOU`, etc.) becomes active once the user records `>= 2` (recommended `5–10`) real webcam samples per desired sign and clicks **`Train Sequence + MLP Classifier`**.
2. **Drive Reference Stream Seeking (`0/16` in headless check):** `GET /api/isl-assist/dictionary/stream/:driveFileId` currently pipes Drive's stream without HTTP `206` byte-range forwarding, which caused instant `video.currentTime = t` seeks on `Hello.mp4` to decode `0` hand frames in `Inspect Reference Videos`. Adding HTTP `Range` pass-through to Drive media download will improve Drive clip landmark extraction.
3. **Isolated Word Sequences vs Full ISL Grammar:** As required, **Recognized Sentence** concatenates recognized isolated ISL word tokens (`HELLO HOW ARE YOU`) with user editing/correction tools; it is **not** a full continuous sign-to-grammar machine translator (facial non-manual markers, finger-spelling segmentation, and ISL-to-English syntactic reordering are not modeled).
4. **24 `.mpg` Files & Duplicated Words in Drive Dataset:** `.mpg` files rely on Google Drive's `/preview` iframe viewer because browsers do not play `video/mpeg` inside native `<video>`, and `449` duplicate word groups await human curation via the dictionary's Variant switcher.
