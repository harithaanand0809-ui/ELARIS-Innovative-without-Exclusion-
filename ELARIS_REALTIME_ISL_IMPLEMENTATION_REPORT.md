# ELARIS – Complete Real-Time ISL Recognition Implementation Report

**Date:** 2026-12-01  
**Workspace:** `c:\Users\HARITHA\Desktop\elaris`  
**Dashboard URLs:** `http://localhost:3001/isl/dashboard` & `http://localhost:3000/isl/dashboard`  
**Backend API URL:** `http://localhost:8787`  

---

## 1. Existing Architecture Inspected

- **Frontend Stack:** React `18.3.1`, TypeScript `5.6.3`, Vite `6.0.1` (`frontend/vite.config.ts` proxying `/api` and `/uploads` to `http://localhost:8787`), React Router `6.28.0`, Axios `1.7.9`, `@mediapipe/tasks-vision` `1.2.3`.
- **Backend Stack:** Node.js + Express `5.0.1`, Mongoose `8.9.0`, `bcryptjs`, `jsonwebtoken`, `googleapis` (`python`/`pip` are not installed on this Windows host).
- **Databases:**
  - Primary ELARIS MongoDB (`MONGODB_URI`, 84 collections including `users`, `isllearnerprofiles`).
  - Dedicated secondary ISL database connection `islAssistConn` (`backend/config/islAssistDb.js`, `127.0.0.1:27017/isl_assist`), containing `isl_signs` (`4` legacy ISLRTC signs: `ISL001 Festival`, `ISL002 Family`, `ISL003 Child`, `ISL004 Good Evening`).
- **Pre-Existing Recognition State Inspected:**
  - Hardcoded 4-class tuple (`SUPPORTED_ISL_SIGNS`) in `frontend/src/utils/islGestureEngine.ts`.
  - Single 2-layer MLP over a compressed `162`-dim phase vector only (no separate static vs dynamic sequence classifier, no Train/Validation/Test separation beyond LOO-CV, no dynamic label creation, no Sentence Builder, no A–Z Drive dictionary integration).
  - `backend/uploads/isl-training/samples.json` held `4` real `Family` webcam samples; `model.json` did not exist.
  - Security gaps: `.gitignore` did not exclude `credentials/`, `.env.*`, `*.pem`, or backups; `islAssistRoutes.js` had no `authenticate` guard; `backend/middleware/auth.js` trusted unsigned `x-user-id` dev header fallback.

---

## 2. Files Created

| File | Responsibility |
|---|---|
| `backend/ml/islSequenceModel.js` | Reproducible v5 Static-Pose MLP + Dynamic-GRU Sequence (BPTT + Adam) + Spatial-Temporal MLP trainer, 3-way stratified Train/Validation/Test splitter, precision/recall/F1, confusion matrix, static/dynamic accuracy breakdowns |
| `backend/models/IslDictionaryEntry.js` | Separate Mongoose model (`isl_assist.isl_dictionary_entries`) storing grouped dictionary words, `variants[]`, `alphabet`, `language`, unique `driveFileId`/`wordLower`, and compound/text indexes |
| `backend/models/IslModelVersion.js` | Lightweight model metadata & evaluation persistence (`isl_assist.isl_model_versions`) without large weight arrays |
| `backend/models/IslRecognitionHistory.js` | Authenticated user recognition & sentence history (`isl_assist.isl_recognition_histories`) |
| `backend/services/islDatasetPipeline.js` | Dataset reader, lowercase word grouper preserving variants, duplicate/quality auditor, MongoDB upserter, and preparation reporter |
| `backend/scripts/prepareIslDataset.js` | CLI entrypoint to execute dataset preparation and idempotent MongoDB dictionary upsert |
| `backend/data/isl-dataset-preparation-report.json` | Persisted preparation & dataset quality summary JSON |
| `backend/backups/pre-isl-v2/*.bak` | Pre-modification backups (`samples.json`, `islAssistController.js`, `islAssistRoutes.js`, `IslSign.js`, `islGestureEngine.ts`, `islAssistService.ts`, `IslDashboardPage.tsx`) |
| `ELARIS_ISL_INTEGRATION_AUDIT.md` | Complete pre-implementation dataset/integration audit |
| `ELARIS_REALTIME_ISL_IMPLEMENTATION_REPORT.md` | This final technical report |

---

## 3. Files Modified

| File | Changes Made |
|---|---|
| `.gitignore` | Excluded `.env`, `.env.*`, `credentials/`, `backups/`, `*.pem`, and `*elaris-isl-reader*.json` |
| `backend/middleware/auth.js` | Added `authenticateStrict` requiring cryptographic Bearer JWT tokens (no unsigned `x-user-id` header fallback) |
| `backend/routes/islAssistRoutes.js` | Applied `authenticateStrict` to label mutations, sample/model training & evaluation mutations, and history; `authenticate` on dictionary reads |
| `backend/controllers/islAssistController.js` | Added HTTP `206` byte-range Drive stream proxy (`streamDictionaryDriveVideo`), paginated dictionary endpoints, word lookup, stats, dynamic label CRUD, sample preview/delete with backup, backend v5 training/evaluation, and history |
| `backend/server.js` | Added structured JSON `404` handler for `/api/*` before React SPA HTML catch-all |
| `frontend/src/utils/islGestureEngine.ts` | Upgraded to dynamic multi-class recognition, explicit `Left Hand`/`Right Hand`/`Both Hands` tracking, `staticHead` vs `gru` dual-pipeline inference, resampled `16 x 46` sequences, and Drive/local reference video landmark extraction |
| `frontend/src/services/islAssistService.ts` | Added typed API methods for dictionary browsing, stats, word matching, dynamic labels, sample append/delete, backend training/evaluation, and recognition history |
| `frontend/src/pages/islPortal/IslDashboardPage.tsx` | Preserved existing theme & modules while adding Handedness + Static/Dynamic status, `Record Static (0.8s)` & `Record Dynamic (1.6s)`, Sample Preview & Delete, `Model Performance` & Confusion Matrix tab, `Recognized Sentence` Builder + inline edit + TTS, Dictionary match card, and paginated A–Z Drive Dictionary browser |
| `frontend/src/pages/islPortal/IslDashboardPage.module.css` | Added responsive styling for Sentence Builder, Sample Preview, Metrics/Confusion Matrix tables, A–Z buttons, and Drive preview iframe modal |

---

## 4. Recognition Model Architecture

### A. Feature Extraction Pipeline (Shared Across Training & Live Inference)
- MediaPipe `HandLandmarker` WASM (`numHands: 2`, GPU delegate with automatic CPU fallback) extracts `21` 3D landmarks per detected Left and Right hand.
- Coordinates are normalized per hand relative to wrist `(0)` and palm scale (`dist3(wrist, middleMCP)`), producing `23` geometric shape + finger extension features per hand (`46` dims total across Left + Right hands).
- Captures:
  1. **Resampled Temporal Sequence (`16 x 46`):** Chronological normalized frame pose sequence (`SEQ_STEPS = 16`).
  2. **Spatial-Temporal Summary Vector (`162` dims):** `Start` / `Middle` / `End` phase poses (`138` dims) + wrist centers, displacement, speed, hand presence ratios, and inter-hand distance deltas (`24` dims) — maintaining compatibility with the preserved `Family` samples.
  3. **Gesture Dynamics & Handedness (`classifyGestureDynamics`):** Classifies `No Hand` / `Left Hand` / `Right Hand` / `Both Hands` and separates `static` holds vs `dynamic` moving strokes.

### B. Separate Static vs Dynamic Classification Models (`v5`)
1. **Static Gesture Pipeline (`staticHead`):** Dedicated 2-layer LeakyReLU MLP trained on standardized `46`-dim mean normalized static hand-pose vectors.
2. **Dynamic Gesture Pipeline (`gru`):** True 1-layer Gated Recurrent Unit (GRU) processing `T`-step frame sequences with BPTT + Adam (`75` epochs, gradient clipping `[-5, 5]`, L2 `0.0015`, mean + final state pooling -> Softmax).
3. **Unified Spatial-Temporal MLP (`w1, b1, w2, b2`):** `162`-dim global pose + trajectory classifier (`140` epochs).
4. **Live Routing & OOD Rejection:**
   - Static windows blend `0.55 * P_static + 0.45 * P_mlp`; dynamic windows blend `0.60 * P_gru + 0.40 * P_mlp`.
   - Rejects unknown/random gestures using dual pose + trajectory cosine similarity (`>= 0.78`), configurable confidence threshold (`0.65` default), top-1 vs top-2 margin (`>= 0.16`), and 4-tick consensus smoothing, outputting `"Sign not recognized. Please try again."` when uncertain.

---

## 5. Dataset Preparation Statistics

Executed `node backend/scripts/prepareIslDataset.js` against `backend/data/isl-discovered-videos.json`:
- **CSV Folder Links Scanned:** `28` CSV rows -> `45` Drive folders (`0` scan errors)
- **Raw Video Records Discovered:** `15,463` (`15,439` `video/mp4`, `24` `video/mpeg`)
- **Grouped Unique Words in MongoDB (`isl_assist.isl_dictionary_entries`):** `15,002` (`13,540` English, `1,462` Hindi)
- **Duplicate / Alternate Sign Groups Preserved:** `449` multi-variant word groups (`461` alternate videos retained inside `variants[]`)
- **Edge Cases Flagged for Manual Review:** `24` `video/mpeg` files, `24` `(1)/(2)` copy filenames, `1` extensionless file (`Mausi`)
- **MediaPipe Reference Video Landmark Extraction (Live Chromium Check):**
  - `Festival` (`ISLRTC 300`, dynamic, two-hand): `11/16` tracked (`5` failed)
  - `Family` (`ISLRTC 300`, dynamic, two-hand): `8/16` tracked (`8` failed)
  - `Child` (`ISLRTC 300`, dynamic, one-hand): `4/16` tracked (`12` failed)
  - `Good Evening` (`ISLRTC 300`, dynamic, one-hand): `12/16` tracked (`4` failed)
  - `Hello` (Google Drive `Hello.mp4` streamed via HTTP `206` proxy, dynamic, one-hand): `8/16` tracked (`8` failed)

---

## 6. Number of Usable Samples per Sign (Current Saved Dataset)

Stored safely in `backend/uploads/isl-training/samples.json` (original data preserved):
- **`Family` (`ISL002`):** `4` live webcam samples (`22–33` hand frames/sample, `0` invalid).
- **`Festival` (`ISL001`), `Child` (`ISL003`), `Good Evening` (`ISL004`), and custom classes:** `0` saved webcam samples yet until recorded by the user.

---

## 7. Training and Validation Metrics

- **Current User Production Model Status (`backend/uploads/isl-training/model.json`):** **`Not trained yet`** (`GET /api/isl-assist/training/model-status` -> `{ trained: false }`). Because only `Family` has saved webcam samples (`4`), recognition quality across multiple classes cannot yet be established on real multi-class user webcam data until at least `2` classes have `>= 2` (recommended `5+`) samples each.
- **Verified v5 Algorithm Unit Test (In-Memory Only, Without Polluting User `samples.json`):**
  Using the `4` real `Family` webcam samples plus `6` synthetic static `HELLO` and `6` synthetic dynamic `YES` sequences (`16` total samples -> Stratified 3-Way Split: `10` Train / `3` Validation / `3` Test):
  - **Train Accuracy:** `100%` (`1.0`, `n = 10`)
  - **Validation Accuracy:** `100%` (`1.0`, `n = 3`)
  - **Test Accuracy:** `100%` (`1.0`, `n = 3`)
  - **Static Accuracy:** `100%` (`n = 1`); **Dynamic Accuracy:** `100%` (`n = 2`)
  - **Confusion Matrix (`[Family, HELLO, YES]`):** `[[1, 0, 0], [0, 1, 0], [0, 0, 1]]`
  - **Per-Class Metrics (Test Split):** Precision `1.0`, Recall `1.0`, F1 `1.0` per synthetic class. *(Verify strictly on real webcam recordings before claiming real-world generalization.)*

---

## 8. Backend APIs

Mounted under `/api/isl-assist` (and `/api/v1/isl-assist`):
- `GET /health` — `isl_assist` MongoDB state (`200`)
- `GET /videos/:filename` — Streams core ISLRTC `.mp4` with HTTP `206` (`Festival.mp4` verified `206`)
- `GET /dictionary` — Paginated `alphabet` (`A–Z`, `0-9`, `Hindi`, `Other`), `language`, and `search` (`200`)
- `GET /dictionary/word/:word` — Matches Drive + local sign (`200` / `404` JSON if absent)
- `GET /dictionary/stats` — Alphabet & language counts (`200`)
- `GET /dictionary/stream/:driveFileId` — Allowlisted Google Drive `.mp4` proxy supporting `Accept-Ranges: bytes` and HTTP `206 Partial Content`
- `GET /signs` — Legacy 4-sign list with search, category, and alphabet filters
- `GET /labels`, `POST /labels` (`authenticateStrict`), `DELETE /labels/:label` (`authenticateStrict`) — Dynamic label registry
- `GET /training/state`, `GET /training/dataset-status`, `POST /training/prepare-dataset` (`authenticateStrict`)
- `POST /training/samples` (`authenticateStrict`), `DELETE /training/samples/:id` (`authenticateStrict`)
- `POST /training/train` (`authenticateStrict`), `GET /training/model-status`, `GET /training/evaluation`, `POST /training/evaluate` (`authenticateStrict`)
- `GET /recognition/history` (`authenticateStrict`), `POST /recognition/history` (`authenticateStrict`)

---

## 9. Frontend Functionality

- **Webcam & Recognition Panel:** `Start Camera`, `Stop Camera`, `Mirror On/Off`, camera permission/error alerts, live `Left Hand` / `Right Hand` / `Both Hands` + `Static Hold` / `Dynamic Motion` indicator, confidence bar + threshold (`55%/65%/75%`) & cooldown (`1.2s/1.8s/2.5s`) controls, `"Sign not recognized. Please try again."` rejection message, Recent Recognized Words chips, and matched Dictionary Reference preview.
- **Scalable Sample Collection & Model Performance:** Dynamic `+ Add Label` / `Remove`, `✋ Record Static (0.8s)`, `🌊 Record Dynamic (1.6s)`, per-sample `👁 Preview` & `🗑 Delete`, `Inspect Reference Videos`, `Train Sequence + MLP Classifier`, and **Model Performance** tab showing Train / Validation / Test / Static / Dynamic metrics + Confusion Matrix.
- **Recognized Sentence Builder:** Positioned below the webcam with `Add Word`, `Undo Last Word`, inline click-to-edit / replace / remove word chips, `Clear Sentence`, `Copy Sentence`, `Speak Sentence` (`window.speechSynthesis`), and anti-repeat cooldown gate.
- **ISL Sign Dictionary (Separate Feature):** A–Z / `0-9` / `Hindi` / `ALL` filter bar + `English`/`Hindi` + search + pagination (`24`/page) + Google Drive `previewUrl` iframe modal with `Alternate Variants`, plus `Core ISLRTC (4)` local player tab.

---

## 10. Verification & Actual Webcam Test Results (Part 13 Matrix)

Honest accounting of all `20` items requested in Part 13:

| # | Test Case | Status | Observed Result / Honest Limitation |
|---|---|---|---|
| 1 | Camera permission & activation | **Passed** | Virtual browser camera activated cleanly (`● Camera Active – Tracking Hands • No Hand Detected`), graceful `NotReadableError` / `Stop Camera` verified |
| 2 | Hand landmark detection (`MediaPipe WASM`) | **Passed** | Extracted 21-point landmarks live across `Festival` (`11/16`), `Family` (`8/16`), `Child` (`4/16`), `Good Evening` (`12/16`), Drive `Hello.mp4` (`8/16`) |
| 3 | Left-hand / Right-hand tracking | **NOT PERFORMED (Physical Webcam)** | Virtual headless camera supplies blank feed without physical left/right hands |
| 4 | Right-hand live gesture tracking | **NOT PERFORMED (Physical Webcam)** | Same as above — requires physical webcam & human hand |
| 5 | Two-hand live gesture tracking | **NOT PERFORMED (Physical Webcam)** | Code verified (`two-hand` detected on `Festival`/`Family` ISLRTC clips); live physical camera untested |
| 6 | Static sign recognition | **NOT PERFORMED (Physical Webcam)** | `staticHead` MLP verified on in-memory unit test (`100%` synthetic split) and UI `Record Static (0.8s)` verified; live physical camera untested |
| 7 | Dynamic sign recognition | **NOT PERFORMED (Physical Webcam)** | `gru` sequence classifier verified on in-memory unit test (`100%` synthetic split) and real dynamic `Family` samples (`4/4` stored); live physical camera untested |
| 8 | Unknown gesture rejection | **Partially Verified (Code + Empty Camera)** | OOD cosine (`< 0.78`), confidence, and margin (`< 0.16`) gates verified in code + `No Hand Detected` state; live unknown physical hand test **NOT PERFORMED** |
| 9 | Confidence threshold UI | **Passed** | Threshold (`55%`/`65%`/`75%`) & Cooldown (`1.2s`/`1.8s`/`2.5s`) selectors rendered & wired to live inference loop |
| 10 | Duplicate prediction prevention | **Verified in Logic** | Consensus streak + label-change/neutral-reset + cooldown implemented; live multi-sign physical timing **NOT PERFORMED** |
| 11–16 | Sentence Builder (`Add`, `Undo`, `Edit`, `Clear`, `Copy`, `Speak`) | **UI & Logic Verified; Live Speech Audio NOT TESTED** | Sentence Builder box & all controls (`+ Add Word`, `Undo Last Word`, `Clear Sentence`, `Copy Sentence`, `Speak Sentence`, inline token editor) verified rendered below webcam (`Sentence Builder Queue`); audio speaker output & physical signing accumulation **NOT TESTED** in headless Chromium |
| 17 | Model & sample persistence across restart | **Passed** | Preserved `4` `Family` samples survived backend restarts (`GET /api/isl-assist/training/state`); `IslModelVersion` schema & disk backups verified |
| 18 | Existing 4-sign training preservation | **Passed** | All 4 `Family` webcam samples (`#1`–`#4`), `👁 Preview`, and `🗑 Delete` controls verified intact; `Festival`–`Good Evening` core UI intact |
| 19 | Dictionary compatibility & lookup | **Passed** | `15,002` A–Z/Hindi words (`H` -> `Hello` Drive preview modal, `Core ISLRTC` `Festival.mp4` `206`), `GET /dictionary/word/Hello` (`200`), missing word (`404`) |
| 20 | Mobile responsiveness (`390x844`) | **Passed** | Verified `overflowCount: 0`, `maxRightEdge = 370.8px <= 390px`, `0` unexpected console errors |

---

## 11. Sentence Builder Test Results

- Rendered directly beneath webcam feed (`webcamBox.y = 520.21`, `sentenceBox.y = 965` on `1280x800`; cleanly stacked on `390x844`).
- Clearly labels isolated-word assembly scope (never claims natural-language grammar translation or invents words).
- Because physical human signing was not available in the headless sandbox, live multi-word webcam chaining (`HELLO HOW ARE YOU`) must be performed by the user with their physical camera after collecting `5+` samples per sign.

---

## 12. Existing Feature Compatibility

- Student/Teacher/Admin/Returning Learner/Skill/ISL Auth (`POST /api/auth/isl/login`, `/register`) unchanged and verified (`200`).
- `isl_assist.isl_signs` (`ISL001`–`ISL004`) untouched and functional (`Festival.mp4` HTTP `206`).
- Dictionary browsing (`isl_dictionary_entries`) remains completely separate from trained recognition classes (`labels.json` / `samples.json` / `model.json`).
- Frontend production build (`npm --prefix frontend run build`) succeeded (`exit code 0`, `316` modules).

---

## 13. Security Changes

1. `.gitignore` now excludes `.env`, `.env.*`, `credentials/`, `backups/`, `*.pem`, and `*elaris-isl-reader*.json` (`git check-ignore -v` verified).
2. Added `authenticateStrict` (`backend/middleware/auth.js`) requiring a verified `Authorization: Bearer <JWT>` token on training, label, evaluation, and history routes (`401 Valid Bearer token authentication required.` verified when sending spoofed `x-user-id` headers without a token).
3. Allowlisted Drive proxy (`streamDictionaryDriveVideo`) validates Drive IDs strictly against MongoDB `isl_dictionary_entries`.
4. **Action Recommended for Owner:** Since `backend/credentials/elaris-isl-reader.json` existed in the shared backend bundle, rotate/revoke that Google Cloud Service Account key in Google Cloud Console and replace the local file outside version control.

---

## 14. Remaining Limitations

1. Only `Family` (`4` samples) currently has saved webcam recordings; record `>= 5` webcam samples across desired classes (`Festival`, `Family`, `Child`, `Good Evening`, `HELLO`, `HOW`, `ARE`, `YOU`, etc.) and click **`Train Sequence + MLP Classifier`** to activate live multi-sign recognition.
2. Live physical-camera accuracy (`static`, `dynamic`, `Left`/`Right`/`Both` hands, lighting/distance variation, cooldown feel, and speaker speech output) awaits testing with your real webcam and voice/speakers.
3. Isolated word recognition builds word sequences (`HELLO HOW ARE YOU`) rather than grammatical NLP sign translation.

---

## 15. Exact Commands to Run the Application

```powershell
# 1. Optional: refresh 15,002 grouped ISL dictionary entries in MongoDB (isl_assist)
node backend/scripts/prepareIslDataset.js

# 2. Start ELARIS backend API server (http://localhost:8787)
node backend/server.js

# 3. In a second terminal, start frontend Vite dev server (port 3001 or 3000)
cd frontend
npm run dev -- --port 3001
```
Then open **`http://localhost:3001/isl/dashboard`**.
