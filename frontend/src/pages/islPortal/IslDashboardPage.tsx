import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { resolveApiUrl, resolveBackendUrl } from '../../services/api';
import { SwitcherBar } from '../../components/layout/SwitcherBar';
import {
  DatasetJobState,
  DatasetMatchCandidate,
  DatasetReferenceItem,
  islAssistService,
  IslDictionaryEntry,
  IslDictionaryStats,
  IslSign,
  ReferenceIndexSummary,
} from '../../services/islAssistService';
import { DatasetPipelinePanel } from '../../components/isl/DatasetPipelinePanel';
import {
  classifyGestureDynamics,
  computeSmoothedPrediction,
  DEFAULT_ISL_SIGNS,
  drawHandLandmarksOverlay,
  evaluateLiveRecognitionWindows,
  extractFrameSnapshot,
  extractResampledFrameSequence,
  extractSequenceFeatureVector,
  FEATURE_VECTOR_DIM,
  FrameSnapshot,
  getHandLandmarker,
  inspectReferenceVideoWithLandmarker,
  IslTrainingSample,
  ModelEvaluationReport,
  PredictionResult,
  SignLabelMeta,
  SmoothingEntry,
  TrainedIslModel,
  TrainingProgressInfo,
  validateTrainingSamples,
  VideoInspectionReport,
} from '../../utils/islGestureEngine';
import commonStyles from '../public/DedicatedDashboardCommon.module.css';
import styles from './IslDashboardPage.module.css';

interface VideoAccessibilitySettings {
  playbackSpeed: number;
  captionsEnabled: boolean;
  mirroredCamera: boolean;
  highContrast: boolean;
}

interface ForumPost {
  id: string;
  author: string;
  role: string;
  message: string;
  createdAt: string;
}

type ActiveModalType = 'video' | 'drive_video' | 'lessons' | 'forum' | 'settings' | 'certificates' | null;

interface SentenceWord {
  id: string;
  word: string;
  signId: string;
  confidence: number | null;
  gestureType?: 'static' | 'dynamic';
  alternatives?: Array<{ label: string; signId: string; prob: number }>;
}

interface RecentWordEvent {
  id: string;
  word: string;
  signId: string;
  confidence: number;
  gestureType?: 'static' | 'dynamic';
  at: string;
}

const ALPHABET_BUTTONS = [
  'ALL',
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  '0-9',
  'Hindi',
  'Other',
];

const STORAGE_SAMPLES_KEY = 'elaris_isl_training_samples_v3';
const STORAGE_MODEL_KEY = 'elaris_isl_trained_model_v4';
const STORAGE_LEGACY_MODEL_KEY = 'elaris_isl_trained_model_v3';
const STORAGE_SETTINGS_KEY = 'elaris_isl_settings_v1';
const STORAGE_WATCHED_KEY = 'elaris_isl_watched_signs_v1';
const STORAGE_RECOGNITIONS_KEY = 'elaris_isl_recognition_count_v1';
const STORAGE_FORUM_KEY = 'elaris_isl_forum_posts_v1';
const STORAGE_SENTENCE_KEY = 'elaris_isl_sentence_words_v1';

const DEFAULT_SETTINGS: VideoAccessibilitySettings = {
  playbackSpeed: 1.0,
  captionsEnabled: true,
  mirroredCamera: true,
  highContrast: false,
};

const DEFAULT_FORUM_POSTS: ForumPost[] = [
  {
    id: 'post-1',
    author: 'Kavitha M (Deaf Educator)',
    role: 'ISL Mentor',
    message: 'Welcome to today’s Visual Circle! Practice the 4 core ISLRTC 300 signs (Festival, Family, Child, Good Evening) and try recording samples at two camera distances.',
    createdAt: 'Today, 10:00 AM',
  },
  {
    id: 'post-2',
    author: 'Arjun S',
    role: 'ISL Learner',
    message: 'Slowing playback to 0.75x in Video Settings really helped me see the wrist rotation on Good Evening.',
    createdAt: 'Today, 11:15 AM',
  },
];

export const IslDashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // 1. Dictionary State (read-only from isl_assist.isl_signs)
  const [allSigns, setAllSigns] = useState<IslSign[]>([]);
  const [signs, setSigns] = useState<IslSign[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [totalSignsCount, setTotalSignsCount] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [signsLoading, setSignsLoading] = useState<boolean>(true);
  const [signsError, setSignsError] = useState<string>('');

  // 2. Dashboard Modals & Accessibility Settings State
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [activeVideoSign, setActiveVideoSign] = useState<IslSign | null>(null);
  const [settings, setSettings] = useState<VideoAccessibilitySettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });
  const [watchedSignIds, setWatchedSignIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WATCHED_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [recognitionCount, setRecognitionCount] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_RECOGNITIONS_KEY);
      return saved ? Number(saved) || 0 : 0;
    } catch {
      return 0;
    }
  });
  const [forumPosts, setForumPosts] = useState<ForumPost[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_FORUM_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_FORUM_POSTS;
    } catch {
      return DEFAULT_FORUM_POSTS;
    }
  });
  const [newForumMessage, setNewForumMessage] = useState<string>('');
  const [joinedRoom, setJoinedRoom] = useState<boolean>(false);

  // 3. Camera, MediaPipe & Dynamic Multi-Class + Dataset Matching State
  const [cameraPanelTab, setCameraPanelTab] = useState<'recognize' | 'dataset' | 'train' | 'performance'>('recognize');
  const [recognitionMode, setRecognitionMode] = useState<'dataset' | 'custom'>('dataset');
  const [datasetJob, setDatasetJob] = useState<DatasetJobState | null>(null);
  const [datasetIndexSummary, setDatasetIndexSummary] = useState<ReferenceIndexSummary | null>(null);
  const [datasetWorkerActive, setDatasetWorkerActive] = useState<boolean>(false);
  const [datasetActionBusy, setDatasetActionBusy] = useState<boolean>(false);
  const [datasetCalibrating, setDatasetCalibrating] = useState<boolean>(false);
  const [datasetErrorMsg, setDatasetErrorMsg] = useState<string>('');
  const [datasetCandidates, setDatasetCandidates] = useState<DatasetMatchCandidate[]>([]);
  const [datasetRefs, setDatasetRefs] = useState<DatasetReferenceItem[]>([]);
  const [datasetRefTotal, setDatasetRefTotal] = useState<number>(0);
  const [datasetRefPage, setDatasetRefPage] = useState<number>(1);
  const [datasetRefTotalPages, setDatasetRefTotalPages] = useState<number>(1);
  const [datasetRefStatus, setDatasetRefStatus] = useState<string>('usable');
  const [datasetRefAlphabet, setDatasetRefAlphabet] = useState<string>('ALL');
  const [datasetRefSearch, setDatasetRefSearch] = useState<string>('');
  const [datasetRefLoading, setDatasetRefLoading] = useState<boolean>(false);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [isStartingCamera, setIsStartingCamera] = useState<boolean>(false);
  const [cameraStatusText, setCameraStatusText] = useState<string>('Camera Off');
  const [cameraError, setCameraError] = useState<string>('');
  const [handsDetectedCount, setHandsDetectedCount] = useState<number>(0);
  const [liveHandSummary, setLiveHandSummary] = useState<string>('Waiting for hands');

  const [signLabels, setSignLabels] = useState<SignLabelMeta[]>([...DEFAULT_ISL_SIGNS]);
  const [newLabelInput, setNewLabelInput] = useState<string>('');
  const [newLabelMeaning, setNewLabelMeaning] = useState<string>('');
  const [labelActionMsg, setLabelActionMsg] = useState<string>('');

  const [trainingSamples, setTrainingSamples] = useState<IslTrainingSample[]>(() => {
    try {
      const savedV3 = localStorage.getItem(STORAGE_SAMPLES_KEY);
      if (savedV3) {
        const parsed = JSON.parse(savedV3);
        if (Array.isArray(parsed)) {
          return parsed.filter((s) => Array.isArray(s?.featureVector) && s.featureVector.length === FEATURE_VECTOR_DIM);
        }
      }
      return [];
    } catch {
      return [];
    }
  });
  const [trainedModel, setTrainedModel] = useState<TrainedIslModel | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_MODEL_KEY) || localStorage.getItem(STORAGE_LEGACY_MODEL_KEY);
      if (!saved) return null;
      const parsed: TrainedIslModel = JSON.parse(saved);
      if (
        parsed &&
        parsed.version >= 3 &&
        parsed.inputDim === FEATURE_VECTOR_DIM &&
        Array.isArray(parsed.w1) &&
        Array.isArray(parsed.w2)
      ) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  });
  const [evaluationReport, setEvaluationReport] = useState<ModelEvaluationReport | null>(
    () => trainedModel?.evaluation || null
  );
  const [preparationReport, setPreparationReport] = useState<any>(null);

  const [targetTrainLabel, setTargetTrainLabel] = useState<string>('Festival');
  const [countdownSec, setCountdownSec] = useState<number | null>(null);
  const [isRecordingSample, setIsRecordingSample] = useState<boolean>(false);
  const [recordingFramesCount, setRecordingFramesCount] = useState<number>(0);
  const [isTraining, setIsTraining] = useState<boolean>(false);
  const [trainingProgress, setTrainingProgress] = useState<TrainingProgressInfo | null>(null);
  const [trainingError, setTrainingError] = useState<string>('');
  const [modelNeedsRetrain, setModelNeedsRetrain] = useState<boolean>(false);
  const [trainingFeedback, setTrainingFeedback] = useState<string>('');
  const [inspectingVideos, setInspectingVideos] = useState<boolean>(false);
  const [videoInspectionReports, setVideoInspectionReports] = useState<VideoInspectionReport[]>([]);
  const [previewSampleId, setPreviewSampleId] = useState<string | null>(null);

  // 4. Real-Time Recognition Output, Sentence Builder & Dictionary Match State
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.65);
  const [autoAddSentence, setAutoAddSentence] = useState<boolean>(true);
  const [cooldownMs, setCooldownMs] = useState<number>(1800);
  const [recentWords, setRecentWords] = useState<RecentWordEvent[]>([]);
  const [sentenceWords, setSentenceWords] = useState<SentenceWord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SENTENCE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [editingWordId, setEditingWordId] = useState<string | null>(null);
  const [editingWordValue, setEditingWordValue] = useState<string>('');
  const [sentenceStatusMsg, setSentenceStatusMsg] = useState<string>('');
  const [matchedDictInfo, setMatchedDictInfo] = useState<{
    checkedWord: string;
    found: boolean;
    entry: IslDictionaryEntry | null;
    localSign: IslSign | null;
  } | null>(null);

  // 5. Full 15,002-Word A-Z ISL Dictionary State (separate from webcam recognition)
  const [dictViewMode, setDictViewMode] = useState<'drive_az' | 'core_islrtc'>('drive_az');
  const [dictItems, setDictItems] = useState<IslDictionaryEntry[]>([]);
  const [dictAlphabet, setDictAlphabet] = useState<string>('ALL');
  const [dictLanguage, setDictLanguage] = useState<string>('All');
  const [dictSearch, setDictSearch] = useState<string>('');
  const [dictPage, setDictPage] = useState<number>(1);
  const [dictTotalPages, setDictTotalPages] = useState<number>(1);
  const [dictTotalMatching, setDictTotalMatching] = useState<number>(0);
  const [dictStats, setDictStats] = useState<IslDictionaryStats | null>(null);
  const [dictLoading, setDictLoading] = useState<boolean>(false);
  const [dictError, setDictError] = useState<string>('');
  const [activeDriveEntry, setActiveDriveEntry] = useState<IslDictionaryEntry | null>(null);
  const [activeDriveVariantIdx, setActiveDriveVariantIdx] = useState<number>(0);

  const [prediction, setPrediction] = useState<PredictionResult>({
    recognised: false,
    label: null,
    signId: null,
    confidence: null,
    similarity: null,
    reason: 'model_not_trained',
    scores: {},
  });
  const [showDiagnostics, setShowDiagnostics] = useState<boolean>(true);
  const [pipelineDebug, setPipelineDebug] = useState<{
    handsCount: number;
    landmarksCount: number;
    featureDim: number;
    windowFrames: number;
    modelLoaded: boolean;
    modelVersion: number | null;
    trainedClasses: string[];
    rawLabel: string | null;
    rawConfidence: number | null;
    top3Classes: Array<{ label: string; signId: string; prob: number }>;
    allProbabilities: Record<string, number>;
    poseSimilarity: number | null;
    motionSimilarity: number | null;
    overallSimilarity: number | null;
    rejectionReason: string;
    smoothingStatus: string;
  }>(() => ({
    handsCount: 0,
    landmarksCount: 0,
    featureDim: 0,
    windowFrames: 0,
    modelLoaded: false,
    modelVersion: null,
    trainedClasses: [],
    rawLabel: null,
    rawConfidence: null,
    top3Classes: [],
    allProbabilities: {},
    poseSimilarity: null,
    motionSimilarity: null,
    overallSimilarity: null,
    rejectionReason: 'model_not_trained',
    smoothingStatus: 'Idle (camera off)',
  }));

  // Refs for camera, canvas, MediaPipe loop & rolling frames
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const referenceVideoPlayerRef = useRef<HTMLVideoElement | null>(null);
  const cameraSectionRef = useRef<HTMLElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const lastVideoTsRef = useRef<number>(0);
  const lastInferenceAtRef = useRef<number>(0);
  const lastRecognisedLabelRef = useRef<string | null>(null);
  const rollingBufferRef = useRef<FrameSnapshot[]>([]);
  const recordingBufferRef = useRef<FrameSnapshot[]>([]);
  const smoothingHistoryRef = useRef<SmoothingEntry[]>([]);
  const isRecordingRef = useRef<boolean>(false);
  const mirroredRef = useRef<boolean>(settings.mirroredCamera);
  const samplesRef = useRef<IslTrainingSample[]>(trainingSamples);
  const modelRef = useRef<TrainedIslModel | null>(trainedModel);
  const recognitionModeRef = useRef<'dataset' | 'custom'>(recognitionMode);
  const datasetIndexRef = useRef<ReferenceIndexSummary | null>(datasetIndexSummary);
  const datasetMatchInFlightRef = useRef<boolean>(false);
  const datasetMatchHistoryRef = useRef<Array<{ word: string | null; matched: boolean; similarity: number }>>([]);
  const confidenceThresholdRef = useRef<number>(confidenceThreshold);
  const autoAddSentenceRef = useRef<boolean>(autoAddSentence);
  const cooldownMsRef = useRef<number>(cooldownMs);
  const lastCommittedWordRef = useRef<string | null>(null);
  const lastCommittedAtRef = useRef<number>(0);
  const sawResetSinceCommitRef = useRef<boolean>(true);
  const stableStreakRef = useRef<{ label: string | null; count: number }>({ label: null, count: 0 });

  useEffect(() => {
    confidenceThresholdRef.current = confidenceThreshold;
  }, [confidenceThreshold]);

  useEffect(() => {
    autoAddSentenceRef.current = autoAddSentence;
  }, [autoAddSentence]);

  useEffect(() => {
    cooldownMsRef.current = cooldownMs;
  }, [cooldownMs]);

  useEffect(() => {
    recognitionModeRef.current = recognitionMode;
    smoothingHistoryRef.current = [];
    datasetMatchHistoryRef.current = [];
    lastRecognisedLabelRef.current = null;
    stableStreakRef.current = { label: null, count: 0 };
  }, [recognitionMode]);

  useEffect(() => {
    datasetIndexRef.current = datasetIndexSummary;
  }, [datasetIndexSummary]);

  const loadDatasetStatus = useCallback(async () => {
    try {
      const res = await islAssistService.getDatasetProcessingStatus();
      if (res?.success) {
        setDatasetJob(res.job);
        setDatasetIndexSummary(res.index);
        setDatasetWorkerActive(Boolean(res.workerActive));
        if ((res.index?.usableUniqueWordsCount || 0) < 2 && modelRef.current) {
          setRecognitionMode('custom');
        }
      }
    } catch {
      // ignore initial transient error
    }
  }, []);

  const loadProcessedReferences = useCallback(async () => {
    setDatasetRefLoading(true);
    try {
      const res = await islAssistService.getProcessedReferences({
        page: datasetRefPage,
        limit: 20,
        status: datasetRefStatus,
        alphabet: datasetRefAlphabet,
        search: datasetRefSearch,
      });
      if (res?.success) {
        setDatasetRefs(res.items || []);
        setDatasetRefTotal(res.totalMatching || 0);
        setDatasetRefTotalPages(res.totalPages || 1);
      }
    } catch (err: any) {
      setDatasetErrorMsg(err?.message || 'Unable to load processed reference signs.');
    } finally {
      setDatasetRefLoading(false);
    }
  }, [datasetRefPage, datasetRefStatus, datasetRefAlphabet, datasetRefSearch]);

  useEffect(() => {
    loadDatasetStatus();
  }, [loadDatasetStatus]);

  useEffect(() => {
    if (cameraPanelTab === 'dataset') {
      loadProcessedReferences();
    }
  }, [cameraPanelTab, loadProcessedReferences]);

  useEffect(() => {
    if (!datasetWorkerActive && datasetJob?.status !== 'running' && cameraPanelTab !== 'dataset') {
      return;
    }
    const timer = setInterval(() => {
      loadDatasetStatus();
      if (cameraPanelTab === 'dataset') {
        loadProcessedReferences();
      }
    }, 3500);
    return () => clearInterval(timer);
  }, [datasetWorkerActive, datasetJob?.status, cameraPanelTab, loadDatasetStatus, loadProcessedReferences]);

  const handleStartDatasetBatch = async (maxVideos: number) => {
    setDatasetActionBusy(true);
    setDatasetErrorMsg('');
    try {
      const res = await islAssistService.startDatasetProcessing({ maxVideos, concurrency: 3 });
      if (res?.success) {
        setDatasetJob(res.job);
        setDatasetIndexSummary(res.index);
        setDatasetWorkerActive(true);
      }
    } catch (err: any) {
      setDatasetErrorMsg(err?.response?.data?.error || err?.message || 'Failed to start dataset processing.');
    } finally {
      setDatasetActionBusy(false);
    }
  };

  const handlePauseDataset = async () => {
    setDatasetActionBusy(true);
    try {
      const res = await islAssistService.pauseDatasetProcessing();
      if (res?.success) {
        setDatasetJob(res.job);
        setDatasetIndexSummary(res.index);
        setDatasetWorkerActive(false);
      }
    } catch (err: any) {
      setDatasetErrorMsg(err?.response?.data?.error || err?.message || 'Failed to pause dataset processing.');
    } finally {
      setDatasetActionBusy(false);
    }
  };

  const handleRetryFailedDataset = async () => {
    setDatasetActionBusy(true);
    setDatasetErrorMsg('');
    try {
      const res = await islAssistService.retryFailedDatasetJobs(false);
      if (res?.success) {
        setDatasetJob(res.job);
        setDatasetIndexSummary(res.index);
      }
    } catch (err: any) {
      setDatasetErrorMsg(err?.response?.data?.error || err?.message || 'Failed to retry failed records.');
    } finally {
      setDatasetActionBusy(false);
    }
  };

  const handleCalibrateDataset = async () => {
    setDatasetCalibrating(true);
    setDatasetErrorMsg('');
    try {
      const res = await islAssistService.evaluateDatasetMatcher();
      if (res?.success) {
        setDatasetIndexSummary(res.index);
        await loadDatasetStatus();
      }
    } catch (err: any) {
      setDatasetErrorMsg(err?.response?.data?.error || err?.message || 'Calibration failed.');
    } finally {
      setDatasetCalibrating(false);
    }
  };

  const commitRecognisedWord = useCallback(
    (
      word: string,
      signId: string,
      confidence: number,
      gestureType?: 'static' | 'dynamic',
      topAlternatives?: Array<{ label: string; signId: string; prob: number }>
    ) => {
      if (stableStreakRef.current.label === word) {
        stableStreakRef.current.count += 1;
      } else {
        stableStreakRef.current = { label: word, count: 1 };
      }

      if (lastRecognisedLabelRef.current !== word) {
        lastRecognisedLabelRef.current = word;
        setRecognitionCount((prev) => {
          const next = prev + 1;
          try {
            localStorage.setItem(STORAGE_RECOGNITIONS_KEY, String(next));
          } catch {
            // ignore
          }
          return next;
        });
        setRecentWords((prev) => [
          {
            id: `rw-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            word,
            signId,
            confidence,
            gestureType,
            at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          },
          ...prev.slice(0, 7),
        ]);
      }

      const nowWall = Date.now();
      const isDifferentWord = lastCommittedWordRef.current !== word;
      const cooldownElapsed = nowWall - lastCommittedAtRef.current >= cooldownMsRef.current;
      if (
        autoAddSentenceRef.current &&
        stableStreakRef.current.count >= 2 &&
        (isDifferentWord || (sawResetSinceCommitRef.current && cooldownElapsed))
      ) {
        lastCommittedWordRef.current = word;
        lastCommittedAtRef.current = nowWall;
        sawResetSinceCommitRef.current = false;
        const displayToken = word.toUpperCase();
        setSentenceWords((prev) => [
          ...prev,
          {
            id: `sw-${nowWall}-${Math.random().toString(36).slice(2, 5)}`,
            word: displayToken,
            signId,
            confidence,
            gestureType,
            alternatives: topAlternatives,
          },
        ]);
        islAssistService
          .recordRecognitionEvent({
            eventType: 'sign',
            word: displayToken,
            signId,
            confidence,
            gestureType: gestureType || 'unknown',
          })
          .catch(() => {});
      }
    },
    []
  );

  useEffect(() => {
    modelRef.current = trainedModel;
    const dsSummary = datasetIndexRef.current;
    setPipelineDebug((prev) => ({
      ...prev,
      modelLoaded:
        recognitionModeRef.current === 'dataset'
          ? (dsSummary?.usableUniqueWordsCount || 0) >= 2
          : Boolean(trainedModel),
      modelVersion: trainedModel?.version ?? null,
      trainedClasses: trainedModel?.labels || [],
      rejectionReason:
        recognitionModeRef.current === 'dataset'
          ? (dsSummary?.usableUniqueWordsCount || 0) >= 2
            ? 'awaiting_hands'
            : 'dataset_references_empty (process Drive videos in Dataset Pipeline tab)'
          : trainedModel
          ? prev.rejectionReason === 'model_not_trained'
            ? 'awaiting_hands'
            : prev.rejectionReason
          : 'model_not_trained (model.json not saved yet)',
    }));
  }, [trainedModel, datasetIndexSummary, recognitionMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SENTENCE_KEY, JSON.stringify(sentenceWords));
    } catch {
      // ignore
    }
  }, [sentenceWords]);

  const persistSamples = useCallback((nextSamples: IslTrainingSample[]) => {
    setTrainingSamples(nextSamples);
    samplesRef.current = nextSamples;
    try {
      localStorage.setItem(STORAGE_SAMPLES_KEY, JSON.stringify(nextSamples));
    } catch {
      // ignore
    }
    islAssistService.saveTrainingSamples(nextSamples).catch((err) => {
      console.warn('Could not persist samples to backend:', err);
    });
  }, []);

  const persistModel = useCallback((nextModel: TrainedIslModel | null) => {
    setTrainedModel(nextModel);
    modelRef.current = nextModel;
    try {
      if (nextModel) {
        localStorage.setItem(STORAGE_MODEL_KEY, JSON.stringify(nextModel));
      } else {
        localStorage.removeItem(STORAGE_MODEL_KEY);
      }
    } catch {
      // ignore
    }
    islAssistService.saveTrainedModel(nextModel).catch((err) => {
      console.warn('Could not persist trained model to backend:', err);
    });
  }, []);

  // Load persisted training samples, dynamic labels, trained model & evaluation from backend on mount
  useEffect(() => {
    let active = true;
    islAssistService
      .getTrainingState()
      .then((state) => {
        if (!active || !state?.success) return;
        if (Array.isArray(state.labels) && state.labels.length > 0) {
          setSignLabels(state.labels);
        }
        const serverSamples = Array.isArray(state.samples)
          ? state.samples.filter(
              (s) => Array.isArray(s?.featureVector) && s.featureVector.length === FEATURE_VECTOR_DIM
            )
          : [];
        if (serverSamples.length > 0) {
          setTrainingSamples(serverSamples);
          samplesRef.current = serverSamples;
          try {
            localStorage.setItem(STORAGE_SAMPLES_KEY, JSON.stringify(serverSamples));
          } catch {
            // ignore
          }
        }
        const m = state.model;
        if (
          m &&
          m.version >= 3 &&
          m.inputDim === FEATURE_VECTOR_DIM &&
          Array.isArray(m.w1) &&
          Array.isArray(m.w2)
        ) {
          setTrainedModel(m);
          modelRef.current = m;
          setEvaluationReport(state.evaluation || m.evaluation || null);
          try {
            localStorage.setItem(STORAGE_MODEL_KEY, JSON.stringify(m));
          } catch {
            // ignore
          }
        }
        if (state.preparationReport) {
          setPreparationReport(state.preparationReport);
        }
      })
      .catch(() => {
        // localStorage fallback already loaded
      });
    return () => {
      active = false;
    };
  }, []);

  // Load 15,002-word A-Z Dictionary statistics and paginated entries (separate from webcam recognition)
  useEffect(() => {
    islAssistService
      .getDictionaryStats()
      .then((stats) => {
        if (stats?.success) setDictStats(stats);
      })
      .catch(() => {
        // ignore if stats unavailable
      });
  }, []);

  useEffect(() => {
    if (dictViewMode !== 'drive_az') return;
    let active = true;
    const timer = setTimeout(async () => {
      setDictLoading(true);
      setDictError('');
      try {
        const res = await islAssistService.getDictionary({
          page: dictPage,
          limit: 24,
          alphabet: dictAlphabet,
          language: dictLanguage,
          search: dictSearch,
        });
        if (!active) return;
        setDictItems(res.items || []);
        setDictTotalPages(res.totalPages || 1);
        setDictTotalMatching(res.totalMatching || 0);
      } catch (err: any) {
        if (!active) return;
        setDictError(err?.message || 'Unable to load A-Z ISL Dictionary.');
      } finally {
        if (active) setDictLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [dictViewMode, dictPage, dictAlphabet, dictLanguage, dictSearch]);

  // Lookup matching ISL Dictionary entry whenever a sign is recognised live
  useEffect(() => {
    if (!prediction.recognised || !prediction.label) {
      return;
    }
    const word = prediction.label.trim();
    let active = true;
    islAssistService
      .getDictionaryWord(word)
      .then((res) => {
        if (!active) return;
        setMatchedDictInfo({
          checkedWord: word,
          found: Boolean(res?.found),
          entry: res?.entry || null,
          localSign: res?.localSign || null,
        });
      })
      .catch(() => {
        if (!active) return;
        setMatchedDictInfo({
          checkedWord: word,
          found: false,
          entry: null,
          localSign: null,
        });
      });
    return () => {
      active = false;
    };
  }, [prediction.recognised, prediction.label]);

  useEffect(() => {
    mirroredRef.current = settings.mirroredCamera;
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
    if (referenceVideoPlayerRef.current) {
      referenceVideoPlayerRef.current.playbackRate = settings.playbackSpeed;
    }
  }, [settings]);

  useEffect(() => {
    samplesRef.current = trainingSamples;
    try {
      localStorage.setItem(STORAGE_SAMPLES_KEY, JSON.stringify(trainingSamples));
    } catch {
      // ignore
    }
  }, [trainingSamples]);

  useEffect(() => {
    modelRef.current = trainedModel;
    try {
      if (trainedModel) {
        localStorage.setItem(STORAGE_MODEL_KEY, JSON.stringify(trainedModel));
      } else {
        localStorage.removeItem(STORAGE_MODEL_KEY);
      }
    } catch {
      // ignore
    }
  }, [trainedModel]);

  useEffect(() => {
    if (referenceVideoPlayerRef.current) {
      referenceVideoPlayerRef.current.playbackRate = settings.playbackSpeed;
    }
  }, [activeVideoSign, activeModal, settings.playbackSpeed]);

  // Fetch initial unfiltered catalog once + filtered catalog on search/category change
  useEffect(() => {
    islAssistService
      .getSigns()
      .then((res) => {
        setAllSigns(res.signs || []);
      })
      .catch(() => {
        // handled by filtered query below
      });
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setSignsLoading(true);
      setSignsError('');
      try {
        const data = await islAssistService.getSigns(searchQuery, selectedCategory);
        if (!active) return;
        setSigns(data.signs || []);
        setCategories(data.categories || []);
        setTotalSignsCount(data.totalCount ?? (data.signs?.length || 0));
      } catch (err: any) {
        if (!active) return;
        setSignsError(err?.message || 'Unable to load ISL Sign Dictionary.');
      } finally {
        if (active) setSignsLoading(false);
      }
    }, 160);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, selectedCategory]);

  // Helper: Stop webcam cleanly
  const stopCamera = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    rollingBufferRef.current = [];
    recordingBufferRef.current = [];
    smoothingHistoryRef.current = [];
    isRecordingRef.current = false;
    lastRecognisedLabelRef.current = null;
    setIsRecordingSample(false);
    setRecordingFramesCount(0);
    setCountdownSec(null);
    setCameraActive(false);
    setHandsDetectedCount(0);
    setCameraStatusText('Camera Off');
    setPipelineDebug((prev) => ({
      ...prev,
      handsCount: 0,
      landmarksCount: 0,
      featureDim: 0,
      windowFrames: 0,
      rawLabel: null,
      rawConfidence: null,
      smoothingStatus: 'Idle (camera off)',
    }));
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Start webcam + MediaPipe HandLandmarker real-time loop with progressive constraint & retry fallback
  const startCamera = useCallback(async () => {
    if (isStartingCamera || streamRef.current) return;
    setCameraError('');

    if (typeof window !== 'undefined' && !window.isSecureContext && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      setCameraError('Webcam access requires localhost or HTTPS. Open http://localhost:3001/isl/dashboard.');
      setCameraStatusText('Insecure Origin');
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Webcam API (navigator.mediaDevices.getUserMedia) is not supported in this browser.');
      setCameraStatusText('Unsupported Browser');
      return;
    }

    setIsStartingCamera(true);

    const requestStreamWithFallbacks = async (): Promise<MediaStream> => {
      const constraintProfiles: MediaStreamConstraints[] = [
        { video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }, audio: false },
        { video: { width: { ideal: 640 }, height: { ideal: 480 } }, audio: false },
        { video: true, audio: false },
      ];

      let lastErr: any = null;
      for (const constraints of constraintProfiles) {
        try {
          return await navigator.mediaDevices.getUserMedia(constraints);
        } catch (err: any) {
          lastErr = err;
          if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
            throw err;
          }
          // Brief pause before next fallback / device-id retry on transient lock
          if (err?.name === 'NotReadableError' || err?.name === 'AbortError') {
            await new Promise((r) => setTimeout(r, 300));
          }
        }
      }

      // Final fallback: enumerate explicit videoinput devices and try each one directly
      if (navigator.mediaDevices.enumerateDevices) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cams = devices.filter((d) => d.kind === 'videoinput');
        for (const cam of cams) {
          if (!cam.deviceId) continue;
          try {
            return await navigator.mediaDevices.getUserMedia({
              video: { deviceId: { exact: cam.deviceId } },
              audio: false,
            });
          } catch (devErr: any) {
            lastErr = devErr;
          }
        }
      }

      throw lastErr || new Error('Unable to acquire webcam stream.');
    };

    try {
      setCameraStatusText('Requesting Camera Permission...');
      const stream = await requestStreamWithFallbacks();

      streamRef.current = stream;
      setCameraActive(true);
      setCameraStatusText('Starting Video Preview...');

      const videoEl = videoRef.current;
      if (videoEl) {
        videoEl.srcObject = stream;
        if (videoEl.readyState < 1) {
          await new Promise<void>((resolve) => {
            const done = () => {
              videoEl.removeEventListener('loadedmetadata', done);
              resolve();
            };
            videoEl.addEventListener('loadedmetadata', done);
            setTimeout(done, 1500);
          });
        }
        try {
          await videoEl.play();
        } catch (playErr: any) {
          if (playErr?.name === 'AbortError') {
            await new Promise((r) => setTimeout(r, 120));
            await videoEl.play().catch(() => {});
          } else {
            throw playErr;
          }
        }
      }

      setCameraStatusText('Loading MediaPipe HandLandmarker...');
      let landmarker: Awaited<ReturnType<typeof getHandLandmarker>> | null = null;
      try {
        landmarker = await getHandLandmarker();
      } catch (mpErr: any) {
        // Keep the live webcam feed running even if MediaPipe hits a transient init error
        setCameraError(
          `Webcam preview is active, but MediaPipe HandLandmarker failed to initialize: ${mpErr?.message || 'WASM/WebGL error'}. Refresh or click Start Camera again.`
        );
        setCameraStatusText('Camera Preview Active (Landmarker Error)');
        setIsStartingCamera(false);
        return;
      }

      setCameraStatusText('Camera Active – Tracking Hands');

      const runDetectionFrame = () => {
        if (!streamRef.current || !videoRef.current || !landmarker) return;
        const vid = videoRef.current;
        const canvas = canvasRef.current;

        if (vid.readyState >= 2 && vid.videoWidth > 0 && vid.videoHeight > 0) {
          if (canvas && (canvas.width !== vid.videoWidth || canvas.height !== vid.videoHeight)) {
            canvas.width = vid.videoWidth;
            canvas.height = vid.videoHeight;
          }

          let now = performance.now();
          if (now <= lastVideoTsRef.current) {
            now = lastVideoTsRef.current + 1;
          }
          lastVideoTsRef.current = now;

          let result: any = null;
          try {
            result = landmarker.detectForVideo(vid, now);
          } catch {
            rafIdRef.current = requestAnimationFrame(runDetectionFrame);
            return;
          }

          const detectedCount = result.landmarks?.length || 0;
          setHandsDetectedCount(detectedCount);

          if (canvas) {
            drawHandLandmarksOverlay(canvas, result, mirroredRef.current);
          }

          const snap = extractFrameSnapshot(result, now);
          if (snap) {
            rollingBufferRef.current.push(snap);
            if (isRecordingRef.current) {
              recordingBufferRef.current.push(snap);
              setRecordingFramesCount(recordingBufferRef.current.length);
            }
          }

          // Keep rolling window to recent 2.2 seconds for dynamic multi-phase signs
          rollingBufferRef.current = rollingBufferRef.current.filter((f) => now - f.timestampMs <= 2200);

          if (rollingBufferRef.current.length > 0 && detectedCount > 0) {
            const latestWindow = rollingBufferRef.current.filter((f) => now - f.timestampMs <= 1100);
            const dyn = classifyGestureDynamics(latestWindow.length >= 4 ? latestWindow : rollingBufferRef.current);
            const handText = `${dyn.handednessLabel} • ${
              dyn.gestureType === 'static' ? 'Static Hold' : 'Dynamic Motion'
            }`;
            setLiveHandSummary(handText);
          } else {
            setLiveHandSummary('No Hand Detected');
          }

          // Periodic continuous inference every 150ms when not actively recording a training sample
          if (!isRecordingRef.current && now - lastInferenceAtRef.current >= 150) {
            lastInferenceAtRef.current = now;
            const currentMode = recognitionModeRef.current;
            const currentModel = modelRef.current;
            const currentSamples = samplesRef.current;
            const dsIndex = datasetIndexRef.current;
            const threshold = confidenceThresholdRef.current;
            const recentWindow1200 = rollingBufferRef.current.filter((f) => now - f.timestampMs <= 1200);
            const hasWindowSpan =
              recentWindow1200.length >= 6 &&
              recentWindow1200[recentWindow1200.length - 1].timestampMs - recentWindow1200[0].timestampMs >= 500;
            const liveFeatureVec = hasWindowSpan ? extractSequenceFeatureVector(recentWindow1200) : null;
            const liveFeatureDim = liveFeatureVec?.length ?? 0;

            if (currentMode === 'dataset') {
              const usableWords = dsIndex?.usableUniqueWordsCount || 0;
              const usableExamples = dsIndex?.usableExamplesCount || 0;

              if (usableWords < 2) {
                datasetMatchHistoryRef.current = [];
                lastRecognisedLabelRef.current = null;
                sawResetSinceCommitRef.current = true;
                stableStreakRef.current = { label: null, count: 0 };
                setPrediction({
                  recognised: false,
                  label: null,
                  signId: null,
                  confidence: null,
                  similarity: null,
                  reason: 'model_not_trained',
                  scores: {},
                });
                setPipelineDebug({
                  handsCount: detectedCount,
                  landmarksCount: detectedCount * 21,
                  featureDim: liveFeatureDim,
                  windowFrames: recentWindow1200.length,
                  modelLoaded: false,
                  modelVersion: null,
                  trainedClasses: [],
                  rawLabel: null,
                  rawConfidence: null,
                  top3Classes: [],
                  allProbabilities: {},
                  poseSimilarity: null,
                  motionSimilarity: null,
                  overallSimilarity: null,
                  rejectionReason: `dataset_references_insufficient (${usableWords} usable words, need >=2 — run Dataset Pipeline)`,
                  smoothingStatus: 'Paused until >=2 dictionary words are processed',
                });
              } else if (!hasWindowSpan || !liveFeatureVec) {
                if (rollingBufferRef.current.filter((f) => now - f.timestampMs <= 500).length === 0) {
                  datasetMatchHistoryRef.current = [];
                  sawResetSinceCommitRef.current = true;
                  stableStreakRef.current = { label: null, count: 0 };
                }
                lastRecognisedLabelRef.current = null;
                setPrediction({
                  recognised: false,
                  label: null,
                  signId: null,
                  confidence: null,
                  similarity: null,
                  reason: 'no_hand_detected',
                  scores: {},
                });
                setPipelineDebug({
                  handsCount: detectedCount,
                  landmarksCount: detectedCount * 21,
                  featureDim: liveFeatureDim,
                  windowFrames: recentWindow1200.length,
                  modelLoaded: true,
                  modelVersion: null,
                  trainedClasses: [`${usableWords} Dataset Words (${usableExamples} refs)`],
                  rawLabel: null,
                  rawConfidence: null,
                  top3Classes: [],
                  allProbabilities: {},
                  poseSimilarity: null,
                  motionSimilarity: null,
                  overallSimilarity: null,
                  rejectionReason:
                    detectedCount === 0
                      ? 'no_hand_detected'
                      : `buffering_window (${recentWindow1200.length}/6 frames, hold sign for >=0.5s)`,
                  smoothingStatus: `0/2 windows (${recentWindow1200.length} frames buffered)`,
                });
              } else if (!datasetMatchInFlightRef.current) {
                datasetMatchInFlightRef.current = true;
                const liveSeq = extractResampledFrameSequence(recentWindow1200, 10);
                const dyn = classifyGestureDynamics(recentWindow1200);
                islAssistService
                  .matchLiveGestureWithDataset({
                    featureVector: liveFeatureVec,
                    frameSequence: liveSeq,
                    gestureType: dyn.gestureType,
                    handMode: dyn.handMode,
                  })
                  .then((matchRes) => {
                    if (!streamRef.current) return;
                    const nextHist = [
                      ...datasetMatchHistoryRef.current.slice(-1),
                      {
                        word: matchRes.matched ? matchRes.word : null,
                        matched: Boolean(matchRes.matched),
                        similarity: matchRes.similarity || 0,
                      },
                    ];
                    datasetMatchHistoryRef.current = nextHist;
                    const topWord = matchRes.word || matchRes.rawTopWord || null;
                    const agreeVotes =
                      matchRes.matched && topWord
                        ? nextHist.filter((h) => h.matched && h.word?.toLowerCase() === topWord.toLowerCase()).length
                        : 0;
                    const requiredVotes = nextHist.length >= 2 && (matchRes.similarity || 0) < 0.86 ? 2 : 1;
                    const accepted = Boolean(matchRes.matched && topWord && agreeVotes >= requiredVotes);

                    const topAlts = (matchRes.candidates || []).map((c) => ({
                      label: c.word,
                      signId: c.driveFileId,
                      prob: c.similarity,
                    }));
                    const scoreMap: Record<string, number> = {};
                    for (const c of matchRes.candidates || []) {
                      scoreMap[c.word] = c.similarity;
                    }
                    setDatasetCandidates(matchRes.candidates || []);

                    const finalRejection = accepted
                      ? 'accepted'
                      : matchRes.matched
                      ? 'smoothing_consensus_pending'
                      : matchRes.rejectionReason;

                    setPrediction({
                      recognised: accepted,
                      label: accepted ? topWord : null,
                      signId: accepted ? matchRes.candidates?.[0]?.driveFileId || 'ISL_DATASET' : null,
                      confidence: accepted ? Math.max(matchRes.similarity, matchRes.confidence) : null,
                      similarity: matchRes.similarity ?? null,
                      gestureType: matchRes.gestureType || dyn.gestureType,
                      reason: accepted ? 'matched' : 'uncertain',
                      scores: scoreMap,
                      topAlternatives: topAlts,
                    });

                    setPipelineDebug({
                      handsCount: detectedCount,
                      landmarksCount: detectedCount * 21,
                      featureDim: liveFeatureDim,
                      windowFrames: recentWindow1200.length,
                      modelLoaded: true,
                      modelVersion: null,
                      trainedClasses: [`${matchRes.usableUniqueWordsCount} Dataset Words (${matchRes.usableExamplesCount} refs)`],
                      rawLabel: matchRes.rawTopWord || null,
                      rawConfidence: matchRes.similarity ?? null,
                      top3Classes: topAlts,
                      allProbabilities: scoreMap,
                      poseSimilarity: matchRes.poseSimilarity ?? null,
                      motionSimilarity: matchRes.motionSimilarity ?? null,
                      overallSimilarity: matchRes.similarity ?? null,
                      rejectionReason: finalRejection,
                      smoothingStatus: `${agreeVotes}/${requiredVotes} windows agreed (${nextHist.length} buffered, ${matchRes.latencyMs}ms)`,
                    });

                    if (accepted && topWord) {
                      commitRecognisedWord(
                        topWord,
                        matchRes.candidates?.[0]?.driveFileId || 'ISL_DATASET',
                        Math.max(matchRes.similarity, matchRes.confidence),
                        matchRes.gestureType || dyn.gestureType,
                        topAlts
                      );
                    } else {
                      lastRecognisedLabelRef.current = null;
                      sawResetSinceCommitRef.current = true;
                      stableStreakRef.current = { label: null, count: 0 };
                    }
                  })
                  .catch(() => {
                    // ignore transient network blip on live match frame
                  })
                  .finally(() => {
                    datasetMatchInFlightRef.current = false;
                  });
              }
            } else if (!currentModel) {
              smoothingHistoryRef.current = [];
              lastRecognisedLabelRef.current = null;
              sawResetSinceCommitRef.current = true;
              stableStreakRef.current = { label: null, count: 0 };
              const noModelReason =
                detectedCount === 0
                  ? 'model_not_trained (model.json missing & no hands in frame)'
                  : 'model_not_trained (model.json missing — record >= 2 classes & train)';
              setPrediction({
                recognised: false,
                label: null,
                signId: null,
                confidence: null,
                similarity: null,
                reason: 'model_not_trained',
                scores: {},
              });
              setPipelineDebug({
                handsCount: detectedCount,
                landmarksCount: detectedCount * 21,
                featureDim: liveFeatureDim,
                windowFrames: recentWindow1200.length,
                modelLoaded: false,
                modelVersion: null,
                trainedClasses: [],
                rawLabel: null,
                rawConfidence: null,
                top3Classes: [],
                allProbabilities: {},
                poseSimilarity: null,
                motionSimilarity: null,
                overallSimilarity: null,
                rejectionReason: noModelReason,
                smoothingStatus: hasWindowSpan
                  ? 'Paused (pipeline stops before model inference: model.json not loaded)'
                  : `Buffering hand window (${recentWindow1200.length}/6 frames, waiting for >=0.5s window)`,
              });
            } else if (!hasWindowSpan) {
              if (rollingBufferRef.current.filter((f) => now - f.timestampMs <= 500).length === 0) {
                smoothingHistoryRef.current = [];
                sawResetSinceCommitRef.current = true;
                stableStreakRef.current = { label: null, count: 0 };
              }
              lastRecognisedLabelRef.current = null;
              setPrediction({
                recognised: false,
                label: null,
                signId: null,
                confidence: null,
                similarity: null,
                reason: 'no_hand_detected',
                scores: {},
              });
              setPipelineDebug({
                handsCount: detectedCount,
                landmarksCount: detectedCount * 21,
                featureDim: liveFeatureDim,
                windowFrames: recentWindow1200.length,
                modelLoaded: true,
                modelVersion: currentModel.version,
                trainedClasses: currentModel.labels,
                rawLabel: null,
                rawConfidence: null,
                top3Classes: [],
                allProbabilities: {},
                poseSimilarity: null,
                motionSimilarity: null,
                overallSimilarity: null,
                rejectionReason:
                  detectedCount === 0
                    ? 'no_hand_detected'
                    : `buffering_window (${recentWindow1200.length}/6 frames, hold sign for >=0.5s)`,
                smoothingStatus: `0/2 windows (${recentWindow1200.length} frames buffered)`,
              });
            } else {
              const bestRaw = evaluateLiveRecognitionWindows(
                rollingBufferRef.current,
                now,
                currentModel,
                currentSamples,
                threshold
              );

              if (bestRaw) {
                const nextEntry: SmoothingEntry = {
                  scores: bestRaw.scores,
                  similarity: bestRaw.similarity ?? 0,
                  matchedLabel: bestRaw.recognised ? bestRaw.label : null,
                  classSimilarities: bestRaw.classSimilarities,
                  poseSimilarities: bestRaw.poseSimilarities,
                  motionSimilarities: bestRaw.motionSimilarities,
                  gestureType: bestRaw.gestureType,
                };
                smoothingHistoryRef.current = [...smoothingHistoryRef.current.slice(-3), nextEntry];
                const smoothed = computeSmoothedPrediction(smoothingHistoryRef.current, currentModel, threshold);
                setPrediction(smoothed);

                const diag = smoothed.diagnostics || bestRaw.diagnostics;
                setPipelineDebug({
                  handsCount: detectedCount,
                  landmarksCount: detectedCount * 21,
                  featureDim: diag?.featureDim || liveFeatureDim || FEATURE_VECTOR_DIM,
                  windowFrames: recentWindow1200.length,
                  modelLoaded: true,
                  modelVersion: currentModel.version,
                  trainedClasses: currentModel.labels,
                  rawLabel: diag?.rawLabel ?? null,
                  rawConfidence: diag?.rawConfidence ?? null,
                  top3Classes: smoothed.topAlternatives || bestRaw.topAlternatives || [],
                  allProbabilities: smoothed.scores || bestRaw.scores || {},
                  poseSimilarity: diag?.poseSimilarity ?? null,
                  motionSimilarity: diag?.motionSimilarity ?? null,
                  overallSimilarity: diag?.overallSimilarity ?? null,
                  rejectionReason: diag?.rejectionReason || (smoothed.recognised ? 'accepted' : smoothed.reason),
                  smoothingStatus: diag?.smoothingStatus || `${smoothingHistoryRef.current.length} windows buffered`,
                });

                if (smoothed.recognised && smoothed.label && smoothed.confidence !== null) {
                  commitRecognisedWord(
                    smoothed.label,
                    smoothed.signId || '',
                    smoothed.confidence,
                    smoothed.gestureType,
                    smoothed.topAlternatives
                  );
                } else {
                  lastRecognisedLabelRef.current = null;
                  sawResetSinceCommitRef.current = true;
                  stableStreakRef.current = { label: null, count: 0 };
                }
              }
            }
          }
        }

        rafIdRef.current = requestAnimationFrame(runDetectionFrame);
      };

      rafIdRef.current = requestAnimationFrame(runDetectionFrame);
    } catch (err: any) {
      stopCamera();
      let friendly = 'Unable to access webcam.';
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        friendly = 'Camera permission denied. Please grant webcam permission in your browser and click Start Camera again.';
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        friendly = 'No camera device found on this machine.';
      } else if (err?.name === 'NotReadableError') {
        friendly = 'Your webcam is currently busy in another application.';
      } else if (err?.message) {
        friendly = err.message;
      }
      setCameraError(friendly);
      setCameraStatusText('Camera Error');
    } finally {
      setIsStartingCamera(false);
    }
  }, [isStartingCamera, stopCamera]);

  // Record a live static (0.8s) or dynamic (1.6s) webcam training sample for `targetTrainLabel`
  const handleRecordWebcamSample = async (mode: 'static' | 'dynamic' = 'dynamic') => {
    if (!cameraActive || !streamRef.current) {
      setTrainingFeedback('Start the camera first before recording live samples.');
      return;
    }
    if (isRecordingSample || countdownSec !== null) return;

    setTrainingFeedback('');
    for (const c of [3, 2, 1]) {
      if (!streamRef.current) {
        setCountdownSec(null);
        return;
      }
      setCountdownSec(c);
      await new Promise((r) => setTimeout(r, 550));
    }
    setCountdownSec(null);

    if (!streamRef.current) return;

    const captureMs = mode === 'static' ? 850 : 1600;
    recordingBufferRef.current = [];
    setRecordingFramesCount(0);
    isRecordingRef.current = true;
    setIsRecordingSample(true);

    await new Promise((r) => setTimeout(r, captureMs));

    isRecordingRef.current = false;
    setIsRecordingSample(false);
    setRecordingFramesCount(0);

    if (!streamRef.current) {
      recordingBufferRef.current = [];
      return;
    }

    const captured = [...recordingBufferRef.current];
    recordingBufferRef.current = [];

    if (captured.length < 4) {
      setTrainingFeedback(
        `Only ${captured.length} hand-landmark frame(s) captured for "${targetTrainLabel}". Ensure your hands stay visible inside the camera frame during capture and try again.`
      );
      return;
    }

    const seqVec = extractSequenceFeatureVector(captured);
    const frameSeq = extractResampledFrameSequence(captured);
    const { handMode } = classifyGestureDynamics(captured);
    const gestureType: 'static' | 'dynamic' = mode;
    if (!seqVec || !frameSeq) {
      setTrainingFeedback('Could not compute landmark sequence vector. Please try again.');
      return;
    }

    const signMeta = signLabels.find((s) => s.label === targetTrainLabel);
    const cleanSignId =
      signMeta?.signId || `CUSTOM_${targetTrainLabel.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
    const newSample: IslTrainingSample = {
      id: `SMP-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: targetTrainLabel,
      signId: cleanSignId,
      source: 'webcam',
      featureVector: seqVec,
      frameSequence: frameSeq,
      gestureType,
      handMode,
      frameCount: captured.length,
      handDetectedFrames: captured.length,
      recordedAt: new Date().toISOString(),
    };

    const nextSamples = [...samplesRef.current, newSample];
    persistSamples(nextSamples);
    setTrainingError('');
    if (modelRef.current) {
      setModelNeedsRetrain(true);
    }
    setTrainingFeedback(
      `Saved ${gestureType} (${handMode.replace('_', '-')}) webcam sample for "${targetTrainLabel}" (${captured.length} hand frames captured).${
        modelRef.current ? ' Click "Train Sequence + MLP Classifier" to retrain.' : ''
      }`
    );
  };

  // Add a custom dynamic sign class label (not restricted to 4 classes)
  const handleAddSignLabel = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newLabelInput.trim();
    if (!trimmed) {
      setLabelActionMsg('Enter a sign label (e.g. HELLO, HOW, ARE, YOU).');
      return;
    }
    setLabelActionMsg('');
    try {
      const res = await islAssistService.addLabel({
        label: trimmed,
        meaning: newLabelMeaning.trim() || trimmed,
      });
      if (Array.isArray(res.labels)) {
        setSignLabels(res.labels);
      }
      setTargetTrainLabel(res.label.label);
      setNewLabelInput('');
      setNewLabelMeaning('');
      setLabelActionMsg(
        res.dictionaryMatch
          ? `Added "${res.label.label}" and linked Drive dictionary video (${res.dictionaryMatch.folderName}).`
          : `Added custom webcam class "${res.label.label}" (no exact dictionary video found; collect webcam samples below).`
      );
      islAssistService.getLabels().then((r) => setSignLabels(r.labels || [])).catch(() => {});
    } catch (err: any) {
      setLabelActionMsg(err?.message || 'Could not add sign label.');
    }
  };

  const handleDeleteSignLabel = async (lbl: string) => {
    try {
      const res = await islAssistService.deleteLabel(lbl);
      setSignLabels(res.labels || []);
      if (targetTrainLabel === lbl) {
        setTargetTrainLabel(res.labels?.[0]?.label || 'Festival');
      }
      setLabelActionMsg(`Removed label "${lbl}".`);
    } catch (err: any) {
      setLabelActionMsg(err?.message || 'Cannot remove default label.');
    }
  };

  const handleDeleteSampleById = async (sampleId: string) => {
    try {
      const res = await islAssistService.deleteTrainingSample(sampleId);
      const nextSamples = Array.isArray(res.samples)
        ? res.samples
        : samplesRef.current.filter((s) => s.id !== sampleId);
      setTrainingSamples(nextSamples);
      samplesRef.current = nextSamples;
      try {
        localStorage.setItem(STORAGE_SAMPLES_KEY, JSON.stringify(nextSamples));
      } catch {
        // ignore
      }
      if (modelRef.current) setModelNeedsRetrain(true);
      setTrainingFeedback(`Deleted sample ${sampleId}.`);
    } catch {
      const nextSamples = samplesRef.current.filter((s) => s.id !== sampleId);
      persistSamples(nextSamples);
      if (modelRef.current) setModelNeedsRetrain(true);
      setTrainingFeedback(`Removed sample ${sampleId}.`);
    }
  };

  // Inspect core local ISLRTC videos AND any selected label's Drive MP4 video (via stream proxy)
  const handleInspectReferenceVideos = async (alsoSeedBaseline: boolean) => {
    const signList = allSigns.length > 0 ? allSigns : signs;
    const matchedTargets: Array<{ label: string; signId: string; videoUrl: string }> =
      DEFAULT_ISL_SIGNS.map((meta) => {
        const dbSign = signList.find((s) => s.sign_id === meta.signId || s.sign_name === meta.label);
        return {
          label: meta.label,
          signId: meta.signId,
          videoUrl: resolveBackendUrl(dbSign?.video_url) || resolveApiUrl(`/api/isl-assist/videos/${meta.label.replace(' ', '_')}.mp4`),
        };
      });

    // Also include selected custom label if it has an accessible Drive .mp4 entry
    const currentMeta = signLabels.find((m) => m.label === targetTrainLabel);
    if (
      currentMeta?.dictionaryMatch?.driveFileId &&
      currentMeta.dictionaryMatch.mimeType !== 'video/mpeg' &&
      !matchedTargets.some((t) => t.label.toLowerCase() === currentMeta.label.toLowerCase())
    ) {
      matchedTargets.push({
        label: currentMeta.label,
        signId: currentMeta.signId,
        videoUrl: resolveApiUrl(`/api/isl-assist/dictionary/stream/${encodeURIComponent(currentMeta.dictionaryMatch.driveFileId)}`),
      });
    }

    setInspectingVideos(true);
    setTrainingError('');
    setTrainingFeedback(`Extracting real MediaPipe 21-point landmarks across ${matchedTargets.length} reference video(s)...`);

    try {
      const reports: VideoInspectionReport[] = [];
      const newBaselineSamples: IslTrainingSample[] = [];

      for (const item of matchedTargets) {
        const rep = await inspectReferenceVideoWithLandmarker(item.videoUrl, item.label, item.signId, 16);
        reports.push(rep);
        if (alsoSeedBaseline && rep.featureVector) {
          newBaselineSamples.push({
            id: `REF-${item.signId}-${Date.now().toString().slice(-4)}`,
            label: item.label,
            signId: item.signId,
            source: 'reference_video',
            featureVector: rep.featureVector,
            frameSequence: rep.frameSequence || undefined,
            gestureType: rep.gestureType,
            handMode: rep.handMode,
            frameCount: rep.framesSampled,
            handDetectedFrames: rep.framesWithHands,
            recordedAt: new Date().toISOString(),
          });
        }
      }

      setVideoInspectionReports(reports);

      if (alsoSeedBaseline && newBaselineSamples.length > 0) {
        const withoutMatchingRef = samplesRef.current.filter(
          (s) => !(s.source === 'reference_video' && newBaselineSamples.some((n) => n.label === s.label))
        );
        const merged = [...withoutMatchingRef, ...newBaselineSamples];
        persistSamples(merged);
        if (modelRef.current) setModelNeedsRetrain(true);
        setTrainingFeedback(
          `Extracted landmarks for ${newBaselineSamples.length} reference video(s). Limitation: 1 dictionary clip per word cannot capture webcam angle/lighting variation — collect 3–5+ live webcam samples per sign too.`
        );
      } else {
        setTrainingFeedback(
          'Landmark extraction audit complete (static vs dynamic motion & hand-tracking coverage shown below).'
        );
      }
    } catch (err: any) {
      setTrainingError(err?.message || 'Failed to extract landmarks from reference videos.');
    } finally {
      setInspectingVideos(false);
    }
  };

  const handleTrainClassifier = async () => {
    if (isTraining) return;
    setTrainingError('');
    setTrainingFeedback('');

    const validation = validateTrainingSamples(samplesRef.current, signLabels);
    if (!validation.isValidForTraining) {
      setTrainingError(validation.validationError || 'Cannot train classifier: insufficient valid samples.');
      return;
    }

    setIsTraining(true);
    setTrainingProgress({ epoch: 10, totalEpochs: 140, percent: 25, loss: 0, accuracy: 0 });

    try {
      const res = await islAssistService.trainClassifier(samplesRef.current);
      setTrainingProgress({
        epoch: 140,
        totalEpochs: 140,
        percent: 100,
        loss: res.model.finalLoss,
        accuracy: res.evaluation.validationAccuracy,
      });

      smoothingHistoryRef.current = [];
      setTrainedModel(res.model);
      modelRef.current = res.model;
      setEvaluationReport(res.evaluation);
      setModelNeedsRetrain(false);
      try {
        localStorage.setItem(STORAGE_MODEL_KEY, JSON.stringify(res.model));
      } catch {
        // ignore
      }

      setTrainingFeedback(
        `Trained & saved ${res.model.labels.length}-class GRU + MLP Ensemble (${res.model.modelVersion}) on ${res.evaluation.trainCount} train / ${res.evaluation.validationCount} unseen validation samples. Validation Accuracy: ${Math.round(res.evaluation.validationAccuracy * 100)}%.`
      );
      islAssistService.getTrainingState().then((st) => {
        if (st.preparationReport) setPreparationReport(st.preparationReport);
      }).catch(() => {});
    } catch (err: any) {
      setTrainingError(err?.message || 'Training failed due to invalid or insufficient landmark data.');
    } finally {
      setIsTraining(false);
    }
  };

  const handleEvaluateModelNow = async () => {
    try {
      const res = await islAssistService.evaluateModel();
      if (res.evaluation) {
        setEvaluationReport(res.evaluation);
        setTrainingFeedback(
          `Re-evaluated saved model on ${res.evaluation.evaluatedSamples} held-out samples: ${Math.round(res.evaluation.validationAccuracy * 100)}% accuracy.`
        );
      }
    } catch (err: any) {
      setTrainingError(err?.message || 'Failed to evaluate saved model.');
    }
  };

  const handleResetModelOnly = () => {
    smoothingHistoryRef.current = [];
    persistModel(null);
    setEvaluationReport(null);
    setTrainingProgress(null);
    setModelNeedsRetrain(false);
    setPrediction({
      recognised: false,
      label: null,
      signId: null,
      confidence: null,
      similarity: null,
      reason: 'model_not_trained',
      scores: {},
    });
    setTrainingFeedback('Trained model cleared. Your collected samples are preserved — click "Train Sequence + MLP Classifier" to retrain.');
  };

  const handleUndoLastForLabel = () => {
    const idx = [...samplesRef.current].reverse().findIndex((s) => s.label === targetTrainLabel);
    if (idx === -1) {
      setTrainingFeedback(`No samples to remove for "${targetTrainLabel}".`);
      return;
    }
    const actualIdx = samplesRef.current.length - 1 - idx;
    const removed = samplesRef.current[actualIdx];
    handleDeleteSampleById(removed.id);
  };

  const handleClearSamples = () => {
    if (!window.confirm('Clear all locally recorded ISL training samples and reset the trained classifier?')) return;
    smoothingHistoryRef.current = [];
    persistSamples([]);
    persistModel(null);
    setEvaluationReport(null);
    setTrainingProgress(null);
    setModelNeedsRetrain(false);
    setTrainingError('');
    setPrediction({
      recognised: false,
      label: null,
      signId: null,
      confidence: null,
      similarity: null,
      reason: 'model_not_trained',
      scores: {},
    });
    setTrainingFeedback('Cleared all local training samples and reset the trained model.');
  };

  const handleExportDataset = () => {
    const blob = new Blob([JSON.stringify(trainingSamples, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `elaris_isl_samples_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportDataset = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        throw new Error('Invalid sample dataset JSON format.');
      }
      const validSamples: IslTrainingSample[] = parsed.filter(
        (s) =>
          s &&
          typeof s.label === 'string' &&
          s.label.trim().length > 0 &&
          Array.isArray(s.featureVector) &&
          s.featureVector.length === FEATURE_VECTOR_DIM
      );
      if (validSamples.length === 0) {
        throw new Error(`No valid ${FEATURE_VECTOR_DIM}-dim ISL samples found in the selected file.`);
      }
      const merged = [...samplesRef.current, ...validSamples];
      persistSamples(merged);
      setTrainingError('');
      if (modelRef.current) {
        setModelNeedsRetrain(true);
      }
      setTrainingFeedback(
        `Imported ${validSamples.length} labelled sample(s). Click "Train Sequence + MLP Classifier" to train the model.`
      );
    } catch (err: any) {
      setTrainingError(err?.message || 'Could not import JSON samples file.');
    } finally {
      e.target.value = '';
    }
  };

  // Sentence Builder Actions
  const handleAddCurrentWordToSentence = () => {
    if (!prediction.recognised || !prediction.label) return;
    const upper = prediction.label.toUpperCase();
    lastCommittedWordRef.current = prediction.label;
    lastCommittedAtRef.current = Date.now();
    sawResetSinceCommitRef.current = false;
    setSentenceWords((prev) => [
      ...prev,
      {
        id: `sw-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        word: upper,
        signId: prediction.signId || '',
        confidence: prediction.confidence,
        gestureType: prediction.gestureType,
        alternatives: prediction.topAlternatives,
      },
    ]);
    setSentenceStatusMsg(`Added "${upper}" to sentence.`);
  };

  const handleUndoSentenceWord = () => {
    setSentenceWords((prev) => prev.slice(0, -1));
    setEditingWordId(null);
    setSentenceStatusMsg('Removed last word.');
  };

  const handleClearSentence = () => {
    setSentenceWords([]);
    setEditingWordId(null);
    lastCommittedWordRef.current = null;
    setSentenceStatusMsg('Sentence cleared.');
  };

  const handleCopySentence = async () => {
    const text = sentenceWords.map((w) => w.word).join(' ').trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setSentenceStatusMsg(`Copied "${text}" to clipboard.`);
    } catch {
      setSentenceStatusMsg(`Sentence ready to copy: ${text}`);
    }
  };

  const handleSpeakSentence = () => {
    const text = sentenceWords.map((w) => w.word).join(' ').trim();
    if (!text) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSentenceStatusMsg('Speech synthesis is not supported in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.toLowerCase());
    utter.lang = 'en-IN';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
    setSentenceStatusMsg(`Speaking "${text}"...`);
    islAssistService
      .recordRecognitionEvent({ eventType: 'sentence', sentenceText: text })
      .catch(() => {});
  };

  const handleSaveEditedToken = (id: string, replacementWord: string) => {
    const clean = replacementWord.trim().toUpperCase();
    if (!clean) return;
    setSentenceWords((prev) => prev.map((t) => (t.id === id ? { ...t, word: clean } : t)));
    setEditingWordId(null);
    setEditingWordValue('');
    setSentenceStatusMsg(`Updated word to "${clean}".`);
  };

  const handleRemoveToken = (id: string) => {
    setSentenceWords((prev) => prev.filter((t) => t.id !== id));
    setEditingWordId(null);
  };

  // Helper: Open Reference Sign Video Player Modal (Local ISLRTC or Google Drive)
  const openSignVideoModal = (sign?: IslSign) => {
    const sourceList = allSigns.length > 0 ? allSigns : signs;
    const chosen = sign || sourceList[0] || null;
    setActiveVideoSign(chosen);
    setActiveModal('video');

    if (chosen?.sign_id && !watchedSignIds.includes(chosen.sign_id)) {
      const updated = [...watchedSignIds, chosen.sign_id];
      setWatchedSignIds(updated);
      try {
        localStorage.setItem(STORAGE_WATCHED_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
    }
  };

  const openDriveVideoModal = (entry: IslDictionaryEntry) => {
    setActiveDriveEntry(entry);
    setActiveDriveVariantIdx(0);
    setActiveModal('drive_video');
  };

  // Helper: Jump to Sign Mirror section & focus target sign (adds dynamically if new!)
  const openSignMirrorFor = async (label?: string) => {
    if (label) {
      const exists = signLabels.some((m) => m.label.toLowerCase() === label.toLowerCase());
      if (!exists) {
        try {
          const res = await islAssistService.addLabel({ label });
          if (Array.isArray(res.labels)) setSignLabels(res.labels);
        } catch {
          // ignore if duplicate
        }
      }
      setTargetTrainLabel(label);
    }
    cameraSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePostForumMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForumMessage.trim()) return;
    const newPost: ForumPost = {
      id: `post-${Date.now()}`,
      author: user?.name || 'ISL Scholar',
      role: 'ISL Learner',
      message: newForumMessage.trim(),
      createdAt: 'Just now',
    };
    const nextPosts = [newPost, ...forumPosts];
    setForumPosts(nextPosts);
    setNewForumMessage('');
    try {
      localStorage.setItem(STORAGE_FORUM_KEY, JSON.stringify(nextPosts));
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    stopCamera();
    logout();
    navigate('/isl/login');
  };

  const sampleValidation = useMemo(
    () => validateTrainingSamples(trainingSamples, signLabels),
    [trainingSamples, signLabels]
  );
  const classCounts = sampleValidation.classCounts;
  const selectedLabelSamples = useMemo(
    () => trainingSamples.filter((s) => s.label === targetTrainLabel),
    [trainingSamples, targetTrainLabel]
  );

  const dictionarySignsForModal = allSigns.length > 0 ? allSigns : signs;

  // Lookup full MongoDB record (`isl_assist.isl_signs`) for the currently predicted sign
  const recognisedDbSign = useMemo(() => {
    if (!prediction.recognised || !prediction.label) return null;
    const pool = allSigns.length > 0 ? allSigns : signs;
    return (
      pool.find(
        (s) =>
          s.sign_id === prediction.signId ||
          s.sign_name.toLowerCase() === prediction.label!.toLowerCase()
      ) || null
    );
  }, [prediction, allSigns, signs]);

  return (
    <div className={`${commonStyles.dashboardWrapper} ${settings.highContrast ? styles.highContrast : ''}`} style={{ backgroundColor: '#F8F6FC' }}>
      <SwitcherBar />
      {/* TOP NAVIGATION BAR */}
      <header className={commonStyles.topNavBar} style={{ borderBottomColor: '#EDE9FE' }}>
        <div className={commonStyles.navBrandArea}>
          <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={commonStyles.navLogo} />
          <div
            className={commonStyles.portalTitlePill}
            style={{ background: '#F3EEFF', color: '#5B16A8', border: '1px solid #D8B4FE' }}
          >
            <span>🤟</span>
            <span>ISL Portal &bull; Indian Sign Language</span>
          </div>
        </div>

        <div className={commonStyles.navUserArea}>
          <div className={commonStyles.userInfoBox}>
            <span className={commonStyles.userName}>{user?.name || 'ISL Scholar'}</span>
            <span className={commonStyles.userRoleBadge}>
              ID: {user?.studentId || user?.portalLearnerId || 'ISL-2026-ACTIVE'} &bull; ISL Learner
            </span>
          </div>
          <button
            type="button"
            className={commonStyles.logoutBtn}
            style={{ background: '#F3EEFF', borderColor: '#D8B4FE', color: '#5B16A8' }}
            onClick={handleLogout}
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* MAIN DASHBOARD CONTENT */}
      <main className={commonStyles.mainContent}>
        {/* WELCOME BANNER */}
        <section className={`${commonStyles.welcomeBanner} ${styles.purpleBanner}`}>
          <div className={commonStyles.bannerText}>
            <div
              className={commonStyles.bannerBadge}
              style={{ background: 'rgba(255, 255, 255, 0.16)', border: '1px solid #D8B4FE' }}
            >
              <span>🤟</span>
              <span>Visual Accessible Learning Active</span>
            </div>
            <h1 className={commonStyles.bannerTitle}>வணக்கம் / Welcome, {user?.name || 'Scholar'}!</h1>
            <p className={commonStyles.bannerSubtitle}>
              Explore verified Indian Sign Language reference videos from ISLRTC 300 and practice real-time hand-landmark sign recognition using your webcam.
            </p>
          </div>
          <div className={commonStyles.bannerVisual}>🤟</div>
        </section>

        {/* STATS OVERVIEW */}
        <section className={commonStyles.statsRow}>
          <div className={commonStyles.statCard} style={{ borderColor: '#EDE9FE' }}>
            <div className={commonStyles.statIconBox} style={{ background: '#F3EEFF', color: '#5B16A8' }}>
              📖
            </div>
            <div>
              <div className={commonStyles.statValue}>
                {dictStats ? `${dictStats.totalUniqueWords.toLocaleString()} Words` : `${totalSignsCount || 4} Signs`}
              </div>
              <div className={commonStyles.statLabel}>ISL Assist Dictionary</div>
            </div>
          </div>

          <div className={commonStyles.statCard} style={{ borderColor: '#EDE9FE' }}>
            <div className={commonStyles.statIconBox} style={{ background: '#FAF5FF', color: '#7C3AED' }}>
              🪞
            </div>
            <div>
              <div className={commonStyles.statValue}>
                {(datasetIndexSummary?.usableUniqueWordsCount || 0) >= 2
                  ? `${datasetIndexSummary?.usableUniqueWordsCount.toLocaleString()} Sign Words`
                  : trainedModel
                  ? evaluationReport?.validationAccuracy != null
                    ? `${Math.round(evaluationReport.validationAccuracy * 100)}% Val`
                    : `${Math.round(trainedModel.trainAccuracy * 100)}% Train`
                  : `${sampleValidation.validSamples.length} Samples`}
              </div>
              <div className={commonStyles.statLabel}>
                {(datasetIndexSummary?.usableUniqueWordsCount || 0) >= 2
                  ? `${datasetIndexSummary?.usableExamplesCount.toLocaleString()} Processed Refs`
                  : trainedModel
                  ? `${trainedModel.labels.length}-Class Sequence Model`
                  : `${signLabels.length}-Label Recogniser`}
              </div>
            </div>
          </div>

          <div className={commonStyles.statCard} style={{ borderColor: '#EDE9FE' }}>
            <div className={commonStyles.statIconBox} style={{ background: '#F3EEFF', color: '#5B16A8' }}>
              💬
            </div>
            <div>
              <div className={commonStyles.statValue}>{sentenceWords.length} Words</div>
              <div className={commonStyles.statLabel}>Sentence Builder Queue</div>
            </div>
          </div>

          <div className={commonStyles.statCard} style={{ borderColor: '#EDE9FE' }}>
            <div className={commonStyles.statIconBox} style={{ background: '#FAF5FF', color: '#7C3AED' }}>
              ⚙️
            </div>
            <div>
              <div className={commonStyles.statValue}>{settings.playbackSpeed}x</div>
              <div className={commonStyles.statLabel}>
                Captions {settings.captionsEnabled ? 'On' : 'Off'} &bull; {settings.mirroredCamera ? 'Mirrored' : 'Normal'}
              </div>
            </div>
          </div>
        </section>

        {/* REAL-TIME CAMERA & MEDIAPIPE ISL RECOGNITION LAB */}
        <section
          ref={cameraSectionRef}
          id="isl-camera-section"
          className={styles.cameraCard}
          aria-label="Real-Time Camera ISL Recognition"
        >
          <div className={styles.cameraHeader}>
            <div className={styles.cameraTitleWrap}>
              <h2 className={styles.cameraTitle}>📷 Live ISL Sign Mirror &amp; Camera Recognition</h2>
              <span
                className={`${styles.statusPill} ${
                  cameraError ? styles.statusPillError : cameraActive ? styles.statusPillActive : ''
                }`}
              >
                {cameraActive
                  ? `● ${cameraStatusText} • ${liveHandSummary}`
                  : cameraError
                  ? '⚠ Camera Error'
                  : '○ Camera Off'}
              </span>
            </div>

            <div className={styles.tabBar}>
              <button
                type="button"
                className={`${styles.tabBtn} ${cameraPanelTab === 'recognize' ? styles.tabBtnActive : ''}`}
                onClick={() => setCameraPanelTab('recognize')}
              >
                Live Recognition
              </button>
              <button
                type="button"
                className={`${styles.tabBtn} ${cameraPanelTab === 'dataset' ? styles.tabBtnActive : ''}`}
                onClick={() => setCameraPanelTab('dataset')}
              >
                Dataset Pipeline ({datasetIndexSummary?.usableUniqueWordsCount || 0})
              </button>
              <button
                type="button"
                className={`${styles.tabBtn} ${cameraPanelTab === 'train' ? styles.tabBtnActive : ''}`}
                onClick={() => setCameraPanelTab('train')}
              >
                Collect Samples &amp; Train ({trainingSamples.length})
              </button>
              <button
                type="button"
                className={`${styles.tabBtn} ${cameraPanelTab === 'performance' ? styles.tabBtnActive : ''}`}
                onClick={() => setCameraPanelTab('performance')}
              >
                Model Performance
              </button>
            </div>
          </div>

          {cameraError && (
            <div
              role="alert"
              style={{
                padding: '12px 16px',
                borderRadius: '12px',
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#B91C1C',
                fontSize: '0.84rem',
                fontWeight: 600,
              }}
            >
              {cameraError}
            </div>
          )}

          <div className={styles.cameraGrid}>
            {/* LEFT: WEBCAM FEED + LANDMARK OVERLAY + RECOGNITION READOUT */}
            <div className={styles.viewportBox}>
              <div className={styles.videoStage}>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`${styles.webcamVideo} ${settings.mirroredCamera ? styles.mirrored : ''}`}
                  style={{ opacity: cameraActive ? 1 : 0 }}
                />
                <canvas ref={canvasRef} className={styles.landmarkCanvas} />

                {!cameraActive && (
                  <div className={styles.cameraPlaceholder}>
                    <div style={{ fontSize: '2.8rem' }}>📷</div>
                    <div style={{ fontWeight: 800, fontSize: '1rem', color: '#FFFFFF' }}>
                      Webcam Feed Inactive
                    </div>
                    <div style={{ fontSize: '0.82rem', maxWidth: '340px', lineHeight: 1.45 }}>
                      Click <strong>Start Camera</strong> to grant webcam permission, view live MediaPipe 21-point hand tracking, and recognise ISL signs from the processed dictionary reference index.
                    </div>
                  </div>
                )}

                {countdownSec !== null && (
                  <div className={styles.countdownOverlay}>
                    <div>Get ready to sign &ldquo;{targetTrainLabel}&rdquo;</div>
                    <div className={styles.countdownNumber}>{countdownSec}</div>
                  </div>
                )}

                {isRecordingSample && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '12px',
                      left: '12px',
                      background: '#DC2626',
                      color: '#FFFFFF',
                      padding: '5px 12px',
                      borderRadius: '9999px',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      zIndex: 5,
                    }}
                  >
                    ● Recording 1.6s Sample ({targetTrainLabel}) &bull; {recordingFramesCount} frames
                  </div>
                )}
              </div>

              <div className={styles.cameraControls}>
                <button
                  type="button"
                  className={styles.primaryPurpleBtn}
                  onClick={startCamera}
                  disabled={cameraActive || isStartingCamera}
                >
                  {isStartingCamera ? '⏳ Starting Camera...' : '▶ Start Camera'}
                </button>
                <button
                  type="button"
                  className={styles.stopDangerBtn}
                  onClick={stopCamera}
                  disabled={!cameraActive}
                >
                  ■ Stop Camera
                </button>
                <button
                  type="button"
                  className={styles.secondaryPurpleBtn}
                  onClick={() =>
                    setSettings((prev) => ({ ...prev, mirroredCamera: !prev.mirroredCamera }))
                  }
                >
                  🪞 Mirror: {settings.mirroredCamera ? 'On' : 'Off'}
                </button>
              </div>

              {/* LIVE RECOGNITION OUTPUT PANEL */}
              <div
                aria-live="polite"
                className={`${styles.recognitionBox} ${
                  cameraActive && prediction.recognised
                    ? styles.recognitionMatched
                    : cameraActive && prediction.reason === 'uncertain'
                    ? styles.recognitionUncertain
                    : ''
                }`}
              >
                <span className={styles.recognitionLabel}>Real-Time Recognition Output</span>

                {!cameraActive ? (
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1rem', color: '#35106F' }}>
                      No sign recognised yet
                    </div>
                    <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#475569' }}>
                      Click <strong>Start Camera</strong> to detect your hands and recognise trained ISL signs ({signLabels.map((s) => s.label).join(', ')}).
                    </p>
                  </div>
                ) : prediction.recognised && prediction.label ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <h3 className={styles.recognitionWord} style={{ color: '#35106F' }}>
                        🤟 Recognized Sign:{' '}
                        <span style={{ color: '#5B16A8' }}>
                          {(recognisedDbSign?.sign_name || prediction.label).toUpperCase()}
                        </span>
                      </h3>
                      <span className={styles.signCategoryPill}>
                        {prediction.gestureType === 'static' ? 'Static Hold' : 'Dynamic Sequence'}
                      </span>
                    </div>

                    <div
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid #DDD6FE',
                        borderRadius: '10px',
                        padding: '10px 12px',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                        gap: '8px',
                        fontSize: '0.84rem',
                        color: '#1E0A3C',
                      }}
                    >
                      <div>
                        <strong style={{ color: '#5B16A8' }}>Meaning:</strong>{' '}
                        {recognisedDbSign?.meaning || prediction.label}
                      </div>
                      <div>
                        <strong style={{ color: '#5B16A8' }}>Sign ID:</strong>{' '}
                        {recognisedDbSign?.sign_id || prediction.signId}
                      </div>
                      <div>
                        <strong style={{ color: '#5B16A8' }}>Category:</strong>{' '}
                        {recognisedDbSign?.category || 'Custom / Conversational'}
                      </div>
                    </div>

                    {prediction.confidence !== null && (
                      <div className={styles.confidenceRow} style={{ marginTop: '2px' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#35106F' }}>
                          Confidence: {Math.round(prediction.confidence * 100)}%
                        </span>
                        <div className={styles.confidenceTrack}>
                          <div
                            className={styles.confidenceFill}
                            style={{ width: `${Math.round(prediction.confidence * 100)}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Connected Dictionary Match (separate from recognition model) */}
                    <div
                      style={{
                        background: '#FAF8FF',
                        border: '1px solid #DDD6FE',
                        borderRadius: '10px',
                        padding: '8px 10px',
                        fontSize: '0.78rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      {matchedDictInfo && matchedDictInfo.checkedWord.toLowerCase() === prediction.label.toLowerCase() && matchedDictInfo.found ? (
                        <>
                          <span style={{ color: '#35106F' }}>
                            📖 <strong>Dictionary Reference:</strong> {matchedDictInfo.entry?.word || matchedDictInfo.localSign?.sign_name}
                            {matchedDictInfo.entry?.folderName ? ` (${matchedDictInfo.entry.folderName})` : ''}
                          </span>
                          <button
                            type="button"
                            className={styles.secondaryPurpleBtn}
                            style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                            onClick={() => {
                              if (matchedDictInfo.localSign?.video_available) {
                                openSignVideoModal(matchedDictInfo.localSign);
                              } else if (matchedDictInfo.entry) {
                                openDriveVideoModal(matchedDictInfo.entry);
                              }
                            }}
                          >
                            ▶ Watch Reference
                          </button>
                        </>
                      ) : (
                        <span style={{ color: '#64748B' }}>
                          📖 Dictionary Lookup: No matching reference clip found for &ldquo;{prediction.label}&rdquo; (custom webcam-trained sign).
                        </span>
                      )}
                    </div>
                  </div>
                ) : prediction.reason === 'uncertain' ? (
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1rem', color: '#B45309' }}>
                      Sign not recognized. Please try again.
                    </div>
                    <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                      {prediction.diagnostics?.rawLabel ? (
                        <>
                          Raw top candidate: <strong>{prediction.diagnostics.rawLabel}</strong> (
                          {Math.round((prediction.diagnostics.rawConfidence ?? 0) * 100)}% prob,{' '}
                          {Math.round((prediction.diagnostics.poseSimilarity ?? 0) * 100)}% pose similarity) —{' '}
                          rejected by <code>{prediction.diagnostics.rejectionReason}</code>.
                        </>
                      ) : (
                        <>Confidence was below {Math.round(confidenceThreshold * 100)}%. Perform a trained sign clearly in front of the camera.</>
                      )}
                    </p>
                  </div>
                ) : prediction.reason === 'model_not_trained' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ fontWeight: 800, fontSize: '1rem', color: '#35106F' }}>
                      No sign recognised yet — Model Not Trained
                    </div>
                    {handsDetectedCount === 0 && (
                      <p
                        role="status"
                        style={{
                          margin: 0,
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          color: '#B45309',
                          background: '#FFFBEB',
                          border: '1px solid #FDE68A',
                          borderRadius: '8px',
                          padding: '6px 10px',
                        }}
                      >
                        ⚠ No hand detected — raise one or both hands clearly in front of the webcam.
                      </p>
                    )}
                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#475569' }}>
                      Landmarks &amp; features are extracted live, but no trained <code>model.json</code> exists yet (minimum 2 sign classes required).
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                      {signLabels.map((lbl) => {
                        const count = classCounts[lbl.label] || 0;
                        const ready = count >= 2;
                        return (
                          <span
                            key={lbl.label}
                            style={{
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: '999px',
                              border: `1px solid ${ready ? '#A7F3D0' : '#FDE68A'}`,
                              background: ready ? '#ECFDF5' : '#FFFBEB',
                              color: ready ? '#047857' : '#B45309',
                            }}
                          >
                            {lbl.label}: {count} sample{count === 1 ? '' : 's'}
                          </span>
                        );
                      })}
                      <button
                        type="button"
                        className={styles.secondaryPurpleBtn}
                        style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                        onClick={() => {
                          const firstMissing = signLabels.find((l) => (classCounts[l.label] || 0) < 2);
                          if (firstMissing) setTargetTrainLabel(firstMissing.label);
                          setCameraPanelTab('train');
                        }}
                      >
                        Collect Missing Samples &amp; Train →
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1rem', color: '#35106F' }}>
                      No sign recognised yet
                    </div>
                    {handsDetectedCount === 0 ? (
                      <p
                        role="status"
                        style={{
                          margin: '6px 0 0',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          color: '#B45309',
                          background: '#FFFBEB',
                          border: '1px solid #FDE68A',
                          borderRadius: '8px',
                          padding: '6px 10px',
                        }}
                      >
                        ⚠ No hand detected — raise one or both hands clearly in front of the webcam.
                      </p>
                    ) : (
                      <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#64748B' }}>
                        Hand Detection: <strong>{liveHandSummary}</strong> — perform a trained sign smoothly.
                      </p>
                    )}
                  </div>
                )}

                {/* Hand Detection Status & Recent Recognized Words */}
                <div style={{ borderTop: '1px solid #EDE9FE', paddingTop: '8px', marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ fontSize: '0.76rem', color: '#475569', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                    <span>
                      <strong>Hand Detection:</strong> {cameraActive ? liveHandSummary : 'Camera Inactive'}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span>
                        <strong>Recent Recognised:</strong> {recentWords.length === 0 ? 'None yet' : `${recentWords.length} recent`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowDiagnostics((v) => !v)}
                        style={{
                          background: '#F5F3FF',
                          border: '1px solid #C4B5FD',
                          color: '#5B16A8',
                          borderRadius: '6px',
                          padding: '2px 8px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {showDiagnostics ? '▾ Hide Diagnostics' : '▸ Pipeline Diagnostics'}
                      </button>
                    </div>
                  </div>
                  {recentWords.length > 0 && (
                    <div className={styles.recentWordsRow}>
                      {recentWords.map((rw) => (
                        <span key={rw.id} className={styles.recentWordPill}>
                          {rw.word.toUpperCase()} ({Math.round(rw.confidence * 100)}%)
                        </span>
                      ))}
                    </div>
                  )}

                  {showDiagnostics && (
                    <div
                      data-testid="isl-pipeline-diagnostics"
                      style={{
                        marginTop: '4px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        background: '#FAF8FF',
                        border: '1px solid #DDD6FE',
                        fontSize: '0.75rem',
                        color: '#1E0A3C',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                        <strong style={{ color: '#35106F', fontSize: '0.78rem' }}>
                          🔬 Live Recognition Pipeline Diagnostics
                        </strong>
                        <span
                          style={{
                            fontWeight: 800,
                            padding: '1px 8px',
                            borderRadius: '999px',
                            fontSize: '0.7rem',
                            background: pipelineDebug.modelLoaded ? '#ECFDF5' : '#FEF2F2',
                            color: pipelineDebug.modelLoaded ? '#047857' : '#B91C1C',
                            border: `1px solid ${pipelineDebug.modelLoaded ? '#A7F3D0' : '#FECACA'}`,
                          }}
                        >
                          Model Loaded:{' '}
                          {recognitionMode === 'dataset'
                            ? pipelineDebug.modelLoaded
                              ? `Dataset DB (${datasetIndexSummary?.usableUniqueWordsCount || 0} words / ${datasetIndexSummary?.usableExamplesCount || 0} refs)`
                              : 'Dataset DB (no usable refs yet)'
                            : pipelineDebug.modelLoaded
                            ? `Yes (v${pipelineDebug.modelVersion ?? '?'})`
                            : 'No (model.json missing)'}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))',
                          gap: '6px 10px',
                        }}
                      >
                        <div>
                          <strong style={{ color: '#5B16A8' }}>Detected Hand Count:</strong>{' '}
                          <span>{pipelineDebug.handsCount}</span>
                        </div>
                        <div>
                          <strong style={{ color: '#5B16A8' }}>Landmark Count:</strong>{' '}
                          <span>{pipelineDebug.landmarksCount} pts ({pipelineDebug.handsCount} × 21)</span>
                        </div>
                        <div>
                          <strong style={{ color: '#5B16A8' }}>Feature Vector Dim:</strong>{' '}
                          <span>{pipelineDebug.featureDim}d (expected {FEATURE_VECTOR_DIM}d)</span>
                        </div>
                        <div>
                          <strong style={{ color: '#5B16A8' }}>Raw Predicted Sign:</strong>{' '}
                          <span>{pipelineDebug.rawLabel ? pipelineDebug.rawLabel.toUpperCase() : 'None'}</span>
                        </div>
                        <div>
                          <strong style={{ color: '#5B16A8' }}>Confidence Score:</strong>{' '}
                          <span>
                            {pipelineDebug.rawConfidence !== null
                              ? `${Math.round(pipelineDebug.rawConfidence * 100)}% (min ${Math.round(confidenceThreshold * 100)}%)`
                              : 'N/A'}
                          </span>
                        </div>
                        <div>
                          <strong style={{ color: '#5B16A8' }}>Pose / Motion Sim:</strong>{' '}
                          <span>
                            {pipelineDebug.poseSimilarity !== null
                              ? `${Math.round(pipelineDebug.poseSimilarity * 100)}% pose / ${Math.round((pipelineDebug.motionSimilarity ?? 0) * 100)}% motion`
                              : 'N/A'}
                          </span>
                        </div>
                      </div>

                      <div>
                        <strong style={{ color: '#5B16A8' }}>Rejection Reason:</strong>{' '}
                        <code style={{ background: '#EDE9FE', padding: '1px 5px', borderRadius: '4px', color: '#35106F' }}>
                          {pipelineDebug.rejectionReason}
                        </code>
                      </div>

                      <div>
                        <strong style={{ color: '#5B16A8' }}>Temporal Smoothing:</strong>{' '}
                        <span>{pipelineDebug.smoothingStatus}</span>
                      </div>

                      <div>
                        <strong style={{ color: '#5B16A8' }}>Top 3 Predicted Classes:</strong>{' '}
                        {pipelineDebug.top3Classes.length > 0 ? (
                          <span>
                            {pipelineDebug.top3Classes
                              .map((alt, idx) => `#${idx + 1} ${alt.label} (${(alt.prob * 100).toFixed(1)}%)`)
                              .join(' • ')}
                          </span>
                        ) : (
                          <span style={{ color: '#64748B' }}>Unavailable until model is trained</span>
                        )}
                      </div>

                      <div>
                        <strong style={{ color: '#5B16A8' }}>Class Probabilities:</strong>{' '}
                        {Object.keys(pipelineDebug.allProbabilities).length > 0 ? (
                          <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '6px', marginLeft: '4px' }}>
                            {Object.entries(pipelineDebug.allProbabilities)
                              .sort((a, b) => b[1] - a[1])
                              .map(([cls, prob]) => (
                                <span
                                  key={cls}
                                  style={{
                                    background: '#FFFFFF',
                                    border: '1px solid #DDD6FE',
                                    borderRadius: '6px',
                                    padding: '1px 6px',
                                  }}
                                >
                                  {cls}: {(prob * 100).toFixed(1)}%
                                </span>
                              ))}
                          </span>
                        ) : (
                          <span style={{ color: '#64748B' }}>
                            None (trained classes: {pipelineDebug.trainedClasses.length > 0 ? pipelineDebug.trainedClasses.join(', ') : '0'})
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* RECOGNIZED SENTENCE BUILDER (DIRECTLY BELOW WEBCAM FEED) */}
              <div className={styles.sentenceCard} aria-label="Recognized Sentence Builder">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#35106F' }}>
                      ✍️ Recognized Sentence
                    </h3>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
                      Assembles stable isolated word predictions (not continuous grammar translation). Click any word chip to correct or replace it.
                    </div>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', fontWeight: 700, color: '#5B16A8', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={autoAddSentence}
                      onChange={(e) => setAutoAddSentence(e.target.checked)}
                      style={{ accentColor: '#5B16A8' }}
                    />
                    Auto-add stable words ({cooldownMs / 1000}s cooldown)
                  </label>
                </div>

                <div className={styles.sentenceOutputArea} role="region" aria-live="polite">
                  {sentenceWords.length === 0 ? (
                    <span style={{ color: '#94A3B8', fontSize: '0.88rem', fontWeight: 600 }}>
                      Perform a sign cleanly (or click &ldquo;Add Word&rdquo;) to start building a sentence — e.g. HELLO HOW ARE YOU
                    </span>
                  ) : (
                    <>
                      <div className={styles.sentenceTextBanner} style={{ width: '100%' }}>
                        {sentenceWords.map((t) => t.word).join(' ')}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', width: '100%' }}>
                        {sentenceWords.map((token) =>
                          editingWordId === token.id ? (
                            <div
                              key={token.id}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                background: '#FFF7ED',
                                border: '1.5px solid #EA580C',
                                borderRadius: '10px',
                                padding: '4px 8px',
                              }}
                            >
                              <input
                                type="text"
                                aria-label="Edit recognized word"
                                value={editingWordValue}
                                onChange={(e) => setEditingWordValue(e.target.value)}
                                style={{
                                  width: '110px',
                                  border: '1px solid #D8B4FE',
                                  borderRadius: '6px',
                                  padding: '3px 6px',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                }}
                              />
                              <button
                                type="button"
                                className={styles.primaryPurpleBtn}
                                style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                                onClick={() => handleSaveEditedToken(token.id, editingWordValue)}
                              >
                                Save
                              </button>
                              {token.alternatives &&
                                token.alternatives
                                  .filter((alt) => alt.label.toUpperCase() !== token.word)
                                  .slice(0, 2)
                                  .map((alt) => (
                                    <button
                                      key={alt.label}
                                      type="button"
                                      className={styles.secondaryPurpleBtn}
                                      style={{ padding: '2px 7px', fontSize: '0.68rem' }}
                                      onClick={() => handleSaveEditedToken(token.id, alt.label)}
                                    >
                                      {alt.label.toUpperCase()}
                                    </button>
                                  ))}
                              <button
                                type="button"
                                className={styles.stopDangerBtn}
                                style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                                onClick={() => handleRemoveToken(token.id)}
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <button
                              key={token.id}
                              type="button"
                              className={styles.sentenceToken}
                              title="Click to edit or replace word"
                              onClick={() => {
                                setEditingWordId(token.id);
                                setEditingWordValue(token.word);
                              }}
                            >
                              <span>{token.word}</span>
                              {token.confidence !== null && (
                                <span style={{ fontSize: '0.68rem', opacity: 0.78 }}>
                                  {Math.round(token.confidence * 100)}%
                                </span>
                              )}
                            </button>
                          )
                        )}
                      </div>
                    </>
                  )}
                </div>

                <div className={styles.sentenceControlsRow}>
                  <button
                    type="button"
                    className={styles.primaryPurpleBtn}
                    onClick={handleAddCurrentWordToSentence}
                    disabled={!prediction.recognised || !prediction.label}
                  >
                    + Add Word
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryPurpleBtn}
                    onClick={handleUndoSentenceWord}
                    disabled={sentenceWords.length === 0}
                  >
                    ↩ Undo Last Word
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryPurpleBtn}
                    onClick={handleClearSentence}
                    disabled={sentenceWords.length === 0}
                  >
                    🗑 Clear Sentence
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryPurpleBtn}
                    onClick={handleCopySentence}
                    disabled={sentenceWords.length === 0}
                  >
                    📋 Copy Sentence
                  </button>
                  <button
                    type="button"
                    className={styles.orangeAccentBtn}
                    onClick={handleSpeakSentence}
                    disabled={sentenceWords.length === 0}
                  >
                    🔊 Speak Sentence
                  </button>
                </div>

                {sentenceStatusMsg && (
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#5B16A8' }} role="status">
                    {sentenceStatusMsg}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: RECOGNITION STATUS / DATASET PIPELINE / TRAINING / PERFORMANCE */}
            <div className={styles.panelCard}>
              {cameraPanelTab === 'recognize' ? (
                <>
                  {/* Engine Mode Switcher: Dataset Dictionary Matcher vs Custom Sequence Classifier */}
                  <div
                    style={{
                      background: '#FAF8FF',
                      border: '1px solid #DDD6FE',
                      borderRadius: '10px',
                      padding: '8px 10px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#35106F' }}>
                      Recognition Engine:
                    </span>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => setRecognitionMode('dataset')}
                        className={recognitionMode === 'dataset' ? styles.primaryPurpleBtn : styles.secondaryPurpleBtn}
                        style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                      >
                        📚 Dataset Matcher ({datasetIndexSummary?.usableUniqueWordsCount || 0} words)
                      </button>
                      <button
                        type="button"
                        onClick={() => setRecognitionMode('custom')}
                        className={recognitionMode === 'custom' ? styles.primaryPurpleBtn : styles.secondaryPurpleBtn}
                        style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                      >
                        🎓 Custom GRU+MLP ({trainedModel?.labels.length || signLabels.length})
                      </button>
                    </div>
                  </div>

                  {recognitionMode === 'dataset' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div
                        style={{
                          background: '#F3EEFF',
                          border: '1px solid #C084FC',
                          borderRadius: '10px',
                          padding: '10px 12px',
                          fontSize: '0.78rem',
                          color: '#35106F',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                          <strong>✓ Dataset Reference Index Active</strong>
                          <span>
                            Processed Videos: <strong>{datasetJob?.processedCount ?? 0}</strong> /{' '}
                            {(datasetJob?.totalDiscovered ?? 15463).toLocaleString()}
                          </span>
                        </div>
                        <div style={{ color: '#475569', fontSize: '0.75rem' }}>
                          Usable Sign Labels: <strong>{datasetIndexSummary?.usableUniqueWordsCount ?? 0}</strong> &bull; Usable Examples:{' '}
                          <strong>{datasetIndexSummary?.usableExamplesCount ?? 0}</strong> &bull; Mode: DTW + Pose Cosine + Motion Delta
                        </div>
                      </div>

                      <div
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #DDD6FE',
                          borderRadius: '10px',
                          padding: '10px 12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        <strong style={{ fontSize: '0.8rem', color: '#35106F' }}>
                          Top 3 Candidate Words &amp; Similarity Scores
                        </strong>
                        {datasetCandidates.length > 0 ? (
                          datasetCandidates.map((cand, idx) => (
                            <div
                              key={cand.driveFileId + idx}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '5px 8px',
                                borderRadius: '8px',
                                background:
                                  idx === 0 && prediction.recognised ? '#ECFDF5' : '#FAF8FF',
                                border: `1px solid ${
                                  idx === 0 && prediction.recognised ? '#A7F3D0' : '#EDE9FE'
                                }`,
                                fontSize: '0.76rem',
                              }}
                            >
                              <span>
                                <strong>#{idx + 1} {cand.word.toUpperCase()}</strong>{' '}
                                <span style={{ color: '#64748B' }}>({cand.gestureType})</span>
                              </span>
                              <span style={{ fontWeight: 800, color: '#5B16A8' }}>
                                Sim {(cand.similarity * 100).toFixed(1)}% &bull; Pose {(cand.poseSimilarity * 100).toFixed(0)}% &bull; DTW {(cand.dtwSimilarity * 100).toFixed(0)}%
                              </span>
                            </div>
                          ))
                        ) : (
                          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                            {cameraActive
                              ? 'Raise your hands clearly in front of the webcam to match against processed dictionary signs.'
                              : 'Start camera to stream live hand landmarks against processed dictionary reference signs.'}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <h3 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 800, color: '#35106F' }}>
                          {signLabels.length} Configured Sign Classes &amp; Model Status
                        </h3>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748B', lineHeight: 1.45 }}>
                          Recognition combines MediaPipe 21-point two-hand landmarks, a Recurrent GRU sequence branch, and a Spatial-Temporal MLP with strict OOD rejection.
                        </p>
                      </div>

                      {trainedModel ? (
                        <div
                          style={{
                            background: '#F3EEFF',
                            border: '1px solid #C084FC',
                            borderRadius: '10px',
                            padding: '10px 12px',
                            fontSize: '0.78rem',
                            color: '#35106F',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '8px',
                          }}
                        >
                          <div>
                            <strong>✓ {trainedModel.modelVersion || `v${trainedModel.version}`} Active</strong> ({trainedModel.labels.length} classes &bull; {trainedModel.totalSamples} samples &bull; Loss {trainedModel.finalLoss.toFixed(3)}
                            {evaluationReport?.validationAccuracy != null ? ` • Val ${Math.round(evaluationReport.validationAccuracy * 100)}%` : ''})
                            {modelNeedsRetrain && <span style={{ color: '#B45309', fontWeight: 700 }}> — Retrain recommended</span>}
                          </div>
                          <button
                            type="button"
                            className={styles.secondaryPurpleBtn}
                            style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                            onClick={handleResetModelOnly}
                          >
                            Reset
                          </button>
                        </div>
                      ) : (
                        <div className={styles.infoNotice}>
                          <strong>Model Not Trained Yet:</strong> Collect at least 2 valid samples per sign (5+ recommended) for 2+ classes in <strong>Collect Samples &amp; Train</strong> and click <strong>Train Sequence + MLP Classifier</strong>.
                        </div>
                      )}
                    </>
                  )}

                  {/* Threshold & Cooldown Config */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', fontSize: '0.76rem', color: '#35106F' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                      Threshold:
                      <select
                        value={confidenceThreshold}
                        onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                        style={{ padding: '3px 8px', borderRadius: '8px', border: '1px solid #D8B4FE', fontWeight: 700 }}
                      >
                        <option value={0.55}>55% (Sensitive)</option>
                        <option value={0.65}>65% (Balanced)</option>
                        <option value={0.75}>75% (Strict)</option>
                      </select>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                      Cooldown:
                      <select
                        value={cooldownMs}
                        onChange={(e) => setCooldownMs(Number(e.target.value))}
                        style={{ padding: '3px 8px', borderRadius: '8px', border: '1px solid #D8B4FE', fontWeight: 700 }}
                      >
                        <option value={1200}>1.2s</option>
                        <option value={1800}>1.8s</option>
                        <option value={2500}>2.5s</option>
                      </select>
                    </label>
                  </div>

                  <div className={styles.classGrid}>
                    {signLabels.map((item) => {
                      const count = classCounts[item.label] || 0;
                      const prob = prediction.scores[item.label];
                      const statCnt = sampleValidation.staticCounts[item.label] || 0;
                      const dynCnt = sampleValidation.dynamicCounts[item.label] || 0;
                      return (
                        <div
                          key={item.label}
                          className={`${styles.classChip} ${
                            prediction.recognised && prediction.label === item.label ? styles.classChipSelected : ''
                          }`}
                        >
                          <div className={styles.classChipTop}>
                            <span>{item.label}</span>
                            <span style={{ fontSize: '0.7rem', color: '#5B16A8' }}>{item.signId}</span>
                          </div>
                          <div className={styles.classSampleMeta}>
                            Samples: {count} ({statCnt}S / {dynCnt}D) {count >= 5 ? '✓' : ''}
                          </div>
                          {cameraActive && trainedModel && typeof prob === 'number' && (
                            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#5B16A8' }}>
                              Score: {Math.round(prob * 100)}%
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={styles.primaryPurpleBtn}
                      onClick={() => setCameraPanelTab('dataset')}
                    >
                      📚 Manage Dataset Pipeline
                    </button>
                    <button
                      type="button"
                      className={styles.secondaryPurpleBtn}
                      onClick={() => setCameraPanelTab('train')}
                    >
                      🎓 Collect Samples &amp; Train
                    </button>
                    <button
                      type="button"
                      className={styles.secondaryPurpleBtn}
                      onClick={() => setCameraPanelTab('performance')}
                    >
                      📊 View Model Performance
                    </button>
                    <button
                      type="button"
                      className={styles.secondaryPurpleBtn}
                      onClick={() => openSignVideoModal()}
                    >
                      ▶ Watch Reference Videos
                    </button>
                  </div>
                </>
              ) : cameraPanelTab === 'dataset' ? (
                <DatasetPipelinePanel
                  job={datasetJob}
                  indexSummary={datasetIndexSummary}
                  workerActive={datasetWorkerActive}
                  references={datasetRefs}
                  refTotal={datasetRefTotal}
                  refPage={datasetRefPage}
                  refTotalPages={datasetRefTotalPages}
                  refStatusFilter={datasetRefStatus}
                  refAlphabetFilter={datasetRefAlphabet}
                  refSearch={datasetRefSearch}
                  refLoading={datasetRefLoading}
                  actionBusy={datasetActionBusy}
                  calibrating={datasetCalibrating}
                  errorMsg={datasetErrorMsg}
                  onStartBatch={handleStartDatasetBatch}
                  onPause={handlePauseDataset}
                  onRetryFailed={handleRetryFailedDataset}
                  onCalibrate={handleCalibrateDataset}
                  onFilterChange={(patch) => {
                    if (patch.status !== undefined) setDatasetRefStatus(patch.status);
                    if (patch.alphabet !== undefined) setDatasetRefAlphabet(patch.alphabet);
                    if (patch.search !== undefined) setDatasetRefSearch(patch.search);
                    if (patch.page !== undefined) setDatasetRefPage(patch.page);
                  }}
                  onPreviewVideo={(item) =>
                    openDriveVideoModal({
                      word: item.word,
                      wordLower: item.wordLower,
                      alphabet: item.alphabet,
                      language: item.language,
                      originalFileName: item.originalFileName,
                      folderName: item.folderName,
                      driveFileId: item.driveFileId,
                      mimeType: item.mimeType,
                      videoUrl: `https://drive.google.com/file/d/${item.driveFileId}/view`,
                      previewUrl: `https://drive.google.com/file/d/${item.driveFileId}/preview`,
                      variantCount: item.variantGroupSize || 1,
                      isDuplicateVariant: Boolean(item.isDuplicateVariant),
                      needsManualVerification: item.verificationStatus === 'needs_manual_verification',
                      qualityFlags: item.qualityFlags || [],
                      variants: [],
                    })
                  }
                />
              ) : cameraPanelTab === 'train' ? (
                <>
                  <div>
                    <h3 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 800, color: '#35106F' }}>
                      Dynamic Sample Collection &amp; Sequence Training
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748B', lineHeight: 1.45 }}>
                      Add any sign label (e.g. HELLO, HOW, ARE, YOU), record webcam samples, delete weak samples, and train the GRU + MLP model.
                    </p>
                  </div>

                  {/* Add Custom Sign Label Bar */}
                  <form onSubmit={handleAddSignLabel} style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                    <input
                      type="text"
                      aria-label="New sign label"
                      placeholder="New label (e.g. HELLO)"
                      value={newLabelInput}
                      onChange={(e) => setNewLabelInput(e.target.value)}
                      style={{
                        flex: '1 1 130px',
                        padding: '7px 12px',
                        borderRadius: '9999px',
                        border: '1.5px solid #D8B4FE',
                        fontSize: '0.78rem',
                      }}
                    />
                    <input
                      type="text"
                      aria-label="Optional sign meaning"
                      placeholder="Meaning (optional)"
                      value={newLabelMeaning}
                      onChange={(e) => setNewLabelMeaning(e.target.value)}
                      style={{
                        flex: '1 1 120px',
                        padding: '7px 12px',
                        borderRadius: '9999px',
                        border: '1.5px solid #EDE9FE',
                        fontSize: '0.78rem',
                      }}
                    />
                    <button type="submit" className={styles.orangeAccentBtn} style={{ padding: '7px 14px', fontSize: '0.76rem' }}>
                      + Add Label
                    </button>
                  </form>
                  {labelActionMsg && (
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#5B16A8' }}>{labelActionMsg}</div>
                  )}

                  {/* Dynamic Class Selector */}
                  <div className={styles.classGrid}>
                    {signLabels.map((item) => {
                      const count = classCounts[item.label] || 0;
                      const selected = targetTrainLabel === item.label;
                      return (
                        <div
                          key={item.label}
                          className={`${styles.classChip} ${selected ? styles.classChipSelected : ''}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => setTargetTrainLabel(item.label)}
                        >
                          <div className={styles.classChipTop}>
                            <span>{item.label}</span>
                            <span>{count}</span>
                          </div>
                          <div className={styles.classSampleMeta} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>{count >= 5 ? '✓ Ready' : count >= 2 ? 'Trainable' : `Need ${2 - count}+`}</span>
                            {!item.isDefault && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteSignLabel(item.label);
                                }}
                                style={{ background: 'none', border: 'none', color: '#B91C1C', cursor: 'pointer', fontSize: '0.7rem', fontWeight: 800 }}
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {!cameraActive && (
                    <div className={styles.infoNotice} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span>Start the camera first to record live webcam samples.</span>
                      <button
                        type="button"
                        className={styles.primaryPurpleBtn}
                        style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                        onClick={startCamera}
                        disabled={cameraActive || isStartingCamera}
                      >
                        {isStartingCamera ? '⏳ Starting...' : '▶ Start Camera'}
                      </button>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    <button
                      type="button"
                      className={styles.secondaryPurpleBtn}
                      onClick={() => handleRecordWebcamSample('static')}
                      disabled={!cameraActive || isRecordingSample || countdownSec !== null || isTraining}
                    >
                      {isRecordingSample
                        ? `⏺ Recording (${recordingFramesCount} frames)...`
                        : countdownSec !== null
                        ? `Starting in ${countdownSec}...`
                        : `✋ Record Static (0.8s)`}
                    </button>
                    <button
                      type="button"
                      className={styles.primaryPurpleBtn}
                      onClick={() => handleRecordWebcamSample('dynamic')}
                      disabled={!cameraActive || isRecordingSample || countdownSec !== null || isTraining}
                    >
                      {isRecordingSample
                        ? `⏺ Recording (${recordingFramesCount} frames)...`
                        : countdownSec !== null
                        ? `Starting in ${countdownSec}...`
                        : `🌊 Record Dynamic (1.6s)`}
                    </button>
                    <button
                      type="button"
                      className={styles.primaryPurpleBtn}
                      onClick={handleTrainClassifier}
                      disabled={trainingSamples.length < 4 || isTraining}
                    >
                      {isTraining
                        ? `⏳ Training (${trainingProgress?.percent || 0}%)...`
                        : trainedModel && !modelNeedsRetrain
                        ? '🔄 Retrain Sequence Classifier'
                        : '🧠 Train Sequence + MLP Classifier'}
                    </button>
                    <button
                      type="button"
                      className={styles.secondaryPurpleBtn}
                      onClick={handleUndoLastForLabel}
                      disabled={(classCounts[targetTrainLabel] || 0) === 0 || isTraining}
                    >
                      ↩ Undo Last ({targetTrainLabel})
                    </button>
                  </div>

                  {/* Sample List, Preview & Delete Controls for Selected Label */}
                  <div
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #DDD6FE',
                      borderRadius: '10px',
                      padding: '10px 12px',
                      fontSize: '0.76rem',
                      color: '#334155',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                      <strong style={{ color: '#35106F' }}>
                        {targetTrainLabel} Samples ({selectedLabelSamples.length}) &bull; Total Valid: {sampleValidation.validSamples.length}
                      </strong>
                      {sampleValidation.invalidCount > 0 && (
                        <span style={{ color: '#B91C1C', fontWeight: 700 }}>
                          {sampleValidation.invalidCount} invalid excluded
                        </span>
                      )}
                    </div>
                    {selectedLabelSamples.length > 0 && (
                      <div style={{ display: 'grid', gap: '4px', maxHeight: '165px', overflowY: 'auto' }}>
                        {selectedLabelSamples.map((smp, idx) => {
                          const isPreviewOpen = previewSampleId === smp.id;
                          return (
                            <div key={smp.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              <div className={styles.sampleItemRow}>
                                <span>
                                  #{idx + 1} &bull; {smp.source === 'reference_video' ? 'Ref Video' : 'Webcam'} &bull;{' '}
                                  {smp.gestureType || 'dynamic'} &bull; {smp.handDetectedFrames}/{smp.frameCount} hands
                                </span>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                  <button
                                    type="button"
                                    onClick={() => setPreviewSampleId(isPreviewOpen ? null : smp.id)}
                                    style={{ background: 'none', border: 'none', color: '#5B16A8', fontWeight: 800, cursor: 'pointer', fontSize: '0.72rem' }}
                                  >
                                    {isPreviewOpen ? 'Hide' : '👁 Preview'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSampleById(smp.id)}
                                    style={{ background: 'none', border: 'none', color: '#DC2626', fontWeight: 800, cursor: 'pointer', fontSize: '0.72rem' }}
                                  >
                                    🗑 Delete
                                  </button>
                                </div>
                              </div>
                              {isPreviewOpen && (
                                <div style={{ background: '#F3EEFF', border: '1px solid #D8B4FE', borderRadius: '8px', padding: '6px 10px', fontSize: '0.71rem', color: '#35106F' }}>
                                  <div>
                                    <strong>Sample ID:</strong> {smp.id} &bull; <strong>Mode:</strong> {smp.handMode || 'unknown'} &bull; <strong>Recorded:</strong> {new Date(smp.recordedAt).toLocaleString()}
                                  </div>
                                  <div>
                                    <strong>Sequence Shape:</strong> {smp.frameSequence ? `${smp.frameSequence.length}x46 frames` : '3 temporal phases'} &bull; <strong>Feature Vector:</strong> {smp.featureVector.length}-dim normalized landmarks
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {isTraining && trainingProgress && (
                    <div
                      role="status"
                      style={{
                        background: '#F3EEFF',
                        border: '1px solid #C084FC',
                        borderRadius: '10px',
                        padding: '10px 12px',
                        fontSize: '0.78rem',
                        color: '#35106F',
                      }}
                    >
                      <div style={{ fontWeight: 800, marginBottom: '6px' }}>
                        Training GRU Sequence + Spatial-Temporal MLP on Backend... ({trainingProgress.percent}%)
                      </div>
                      <div className={styles.confidenceTrack}>
                        <div className={styles.confidenceFill} style={{ width: `${trainingProgress.percent}%` }} />
                      </div>
                    </div>
                  )}

                  {trainingError && (
                    <div
                      role="alert"
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        background: '#FEF2F2',
                        border: '1px solid #FECACA',
                        color: '#B91C1C',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                      }}
                    >
                      ⚠ {trainingError}
                    </div>
                  )}

                  {trainingFeedback && (
                    <div className={styles.infoNotice} role="status" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div>{trainingFeedback}</div>
                      {trainedModel && !isTraining && !modelNeedsRetrain && (
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className={styles.primaryPurpleBtn}
                            style={{ padding: '5px 12px', fontSize: '0.74rem' }}
                            onClick={() => setCameraPanelTab('recognize')}
                          >
                            ▶ Switch to Live Recognition
                          </button>
                          <button
                            type="button"
                            className={styles.secondaryPurpleBtn}
                            style={{ padding: '5px 12px', fontSize: '0.74rem' }}
                            onClick={() => setCameraPanelTab('performance')}
                          >
                            📊 View Validation Metrics
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Reference Video Landmark Extraction & Dataset Preparation Pipeline */}
                  <div style={{ borderTop: '1px solid #EDE9FE', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#35106F' }}>
                      Reference Video Landmark Pipeline &amp; Dataset Quality
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      <button
                        type="button"
                        className={styles.secondaryPurpleBtn}
                        onClick={() => handleInspectReferenceVideos(false)}
                        disabled={inspectingVideos}
                      >
                        {inspectingVideos ? 'Extracting Landmarks...' : '🔍 Inspect Reference Videos'}
                      </button>
                      <button
                        type="button"
                        className={styles.secondaryPurpleBtn}
                        onClick={() => handleInspectReferenceVideos(true)}
                        disabled={inspectingVideos}
                      >
                        📥 Extract Reference Landmarks
                      </button>
                    </div>

                    {videoInspectionReports.length > 0 && (
                      <div style={{ display: 'grid', gap: '6px', marginTop: '4px' }}>
                        {videoInspectionReports.map((rep) => (
                          <div
                            key={rep.signId + rep.label}
                            style={{
                              background: '#FFFFFF',
                              border: '1px solid #EDE9FE',
                              borderRadius: '8px',
                              padding: '6px 10px',
                              fontSize: '0.74rem',
                              color: '#334155',
                              display: 'flex',
                              justifyContent: 'space-between',
                              gap: '8px',
                              flexWrap: 'wrap',
                            }}
                          >
                            <strong>{rep.label} ({rep.gestureType}, {rep.handMode.replace('_', '-')})</strong>
                            <span>
                              Hands: {rep.framesWithHands}/{rep.framesSampled} (Failed: {rep.failedFrames})
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderTop: '1px solid #EDE9FE', paddingTop: '10px' }}>
                    <button
                      type="button"
                      className={styles.secondaryPurpleBtn}
                      onClick={handleExportDataset}
                      disabled={trainingSamples.length === 0}
                    >
                      ⬇ Export Samples JSON
                    </button>
                    <button
                      type="button"
                      className={styles.secondaryPurpleBtn}
                      onClick={() => importInputRef.current?.click()}
                    >
                      ⬆ Import Samples JSON
                    </button>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept="application/json,.json"
                      style={{ display: 'none' }}
                      onChange={handleImportDataset}
                    />
                    {trainedModel && (
                      <button
                        type="button"
                        className={styles.secondaryPurpleBtn}
                        onClick={handleResetModelOnly}
                      >
                        ↺ Reset Model
                      </button>
                    )}
                    <button
                      type="button"
                      className={styles.stopDangerBtn}
                      style={{ padding: '7px 14px', fontSize: '0.78rem' }}
                      onClick={handleClearSamples}
                      disabled={trainingSamples.length === 0 && !trainedModel}
                    >
                      🗑 Clear All
                    </button>
                  </div>
                </>
              ) : (
                /* MODEL PERFORMANCE & CONFUSION MATRIX TAB */
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#35106F' }}>
                        📊 Model Performance &amp; Validation Metrics
                      </h3>
                      <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#64748B' }}>
                        {evaluationReport ? `${evaluationReport.architecture} • ${evaluationReport.modelVersion}` : 'Train at least 2 classes with >=2 samples each to compute real metrics.'}
                      </p>
                    </div>
                    {trainedModel && (
                      <button
                        type="button"
                        className={styles.secondaryPurpleBtn}
                        style={{ padding: '5px 12px', fontSize: '0.74rem' }}
                        onClick={handleEvaluateModelNow}
                      >
                        🔄 Re-Evaluate Split
                      </button>
                    )}
                  </div>

                  {evaluationReport ? (
                    <>
                      {evaluationReport.dataSufficiencyNotice && (
                        <div className={styles.infoNotice} style={{ fontSize: '0.75rem' }}>
                          <strong>Data Sufficiency Note:</strong> {evaluationReport.dataSufficiencyNotice}
                        </div>
                      )}
                      <div className={styles.metricsGrid}>
                        <div className={styles.metricTile}>
                          <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#5B16A8' }}>
                            {Math.round((evaluationReport.trainAccuracy ?? 0) * 100)}%
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                            Train Accuracy ({evaluationReport.trainCount || 0})
                          </div>
                        </div>
                        <div className={styles.metricTile}>
                          <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#EA580C' }}>
                            {Math.round(evaluationReport.validationAccuracy * 100)}%
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                            Validation Acc ({evaluationReport.validationCount || 0})
                          </div>
                        </div>
                        <div className={styles.metricTile}>
                          <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#16A34A' }}>
                            {evaluationReport.testAccuracy != null ? `${Math.round(evaluationReport.testAccuracy * 100)}%` : 'N/A'}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                            Test Acc ({evaluationReport.testCount || 0})
                          </div>
                        </div>
                        <div className={styles.metricTile}>
                          <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#35106F' }}>
                            {evaluationReport.staticAccuracy != null ? `${Math.round(evaluationReport.staticAccuracy * 100)}%` : 'N/A'}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>Static Signs</div>
                        </div>
                        <div className={styles.metricTile}>
                          <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#35106F' }}>
                            {evaluationReport.dynamicAccuracy != null ? `${Math.round(evaluationReport.dynamicAccuracy * 100)}%` : 'N/A'}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>Dynamic Signs</div>
                        </div>
                      </div>

                      <div className={styles.confusionTableWrap}>
                        <table className={styles.confusionTable}>
                          <thead>
                            <tr>
                              <th>Class</th>
                              <th>Val Support</th>
                              <th>Accuracy</th>
                              <th>Precision</th>
                              <th>Recall</th>
                              <th>F1</th>
                            </tr>
                          </thead>
                          <tbody>
                            {evaluationReport.perClassMetrics.map((row) => (
                              <tr key={row.label}>
                                <td style={{ fontWeight: 700, textAlign: 'left' }}>{row.label}</td>
                                <td>{row.support}</td>
                                <td>{Math.round(row.accuracy * 100)}%</td>
                                <td>{Math.round(row.precision * 100)}%</td>
                                <td>{Math.round(row.recall * 100)}%</td>
                                <td>{Math.round(row.f1Score * 100)}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {evaluationReport.confusionMatrix && (
                        <div>
                          <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#35106F', marginBottom: '4px' }}>
                            Validation Confusion Matrix (Rows = Actual, Columns = Predicted)
                          </div>
                          <div className={styles.confusionTableWrap}>
                            <table className={styles.confusionTable}>
                              <thead>
                                <tr>
                                  <th>Actual \ Pred</th>
                                  {evaluationReport.confusionMatrix.labels.map((lbl) => (
                                    <th key={lbl}>{lbl}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {evaluationReport.confusionMatrix.labels.map((actualLbl, rIdx) => (
                                  <tr key={actualLbl}>
                                    <th style={{ textAlign: 'left' }}>{actualLbl}</th>
                                    {evaluationReport.confusionMatrix.matrix[rIdx].map((cell, cIdx) => (
                                      <td
                                        key={cIdx}
                                        style={{
                                          fontWeight: rIdx === cIdx ? 800 : 500,
                                          background: rIdx === cIdx && cell > 0 ? '#F3EEFF' : '#FFFFFF',
                                        }}
                                      >
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className={styles.infoNotice}>
                      No evaluation metrics generated yet. Collect at least 2 samples per class for 2+ classes and click <strong>Train Sequence + MLP Classifier</strong>.
                    </div>
                  )}

                  {preparationReport && (
                    <div style={{ fontSize: '0.74rem', color: '#475569', background: '#FAF8FF', border: '1px solid #EDE9FE', borderRadius: '10px', padding: '10px' }}>
                      <strong>Dataset Preparation Summary:</strong> {preparationReport.sourceDataset?.rawVideoRecords?.toLocaleString() || '15,463'} Drive videos grouped into {preparationReport.sourceDataset?.groupedUniqueWords?.toLocaleString() || '15,002'} unique dictionary words ({preparationReport.sourceDataset?.multiVariantWordGroups || 449} multi-variant groups preserved). Saved landmark sequences: {trainingSamples.length}.
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        {/* TWO COLUMN GRID (EXISTING MODULES & ACCESSIBILITY PROFILE — ALL BUTTONS FUNCTIONAL) */}
        <div className={commonStyles.gridTwoSection}>
          {/* LEFT: ISL Video Lessons & Interactive Avatar Mirror */}
          <div className={styles.purpleCard}>
            <div className={commonStyles.cardHeaderRow} style={{ borderBottomColor: '#F3EEFF' }}>
              <h2 className={commonStyles.cardTitle} style={{ color: '#35106F' }}>
                <span>🤟</span>
                <span>Active ISL Visual Modules</span>
              </h2>
              <button
                type="button"
                className={commonStyles.cardActionLink}
                style={{ background: 'none', border: 'none', color: '#5B16A8', padding: 0 }}
                onClick={() => setActiveModal('lessons')}
              >
                Browse All Lessons &rarr;
              </button>
            </div>

            <div className={commonStyles.itemList}>
              <div className={commonStyles.interactiveItem} style={{ background: '#FAF8FF', borderColor: '#EDE9FE' }}>
                <div className={commonStyles.itemLeft}>
                  <span className={commonStyles.itemIcon}>🧏</span>
                  <div>
                    <h3 className={commonStyles.itemTitle}>ISL Foundational Vocabulary: ISLRTC 300 Signs</h3>
                    <p className={commonStyles.itemDesc}>
                      4 Verified Reference Signs &bull; Playback Speed: {settings.playbackSpeed}x &bull; Subtitles: {settings.captionsEnabled ? 'On' : 'Off'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className={commonStyles.itemActionBtn}
                  style={{ background: 'linear-gradient(135deg, #5B16A8, #7C3AED)', color: '#FFF' }}
                  onClick={() => openSignVideoModal()}
                >
                  Watch Sign Video
                </button>
              </div>

              <div className={commonStyles.interactiveItem} style={{ background: '#FAF8FF', borderColor: '#EDE9FE' }}>
                <div className={commonStyles.itemLeft}>
                  <span className={commonStyles.itemIcon}>🪞</span>
                  <div>
                    <h3 className={commonStyles.itemTitle}>Real-Time AI Sign Mirror: Hand Landmark Practice Lab</h3>
                    <p className={commonStyles.itemDesc}>
                      MediaPipe 21-point webcam tracking &amp; 4-class sign recognition
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className={commonStyles.itemActionBtn}
                  style={{ background: '#F3EEFF', color: '#5B16A8', border: '1px solid #D8B4FE' }}
                  onClick={() => openSignMirrorFor()}
                >
                  Open Sign Mirror
                </button>
              </div>

              <div className={commonStyles.interactiveItem} style={{ background: '#FAF8FF', borderColor: '#EDE9FE' }}>
                <div className={commonStyles.itemLeft}>
                  <span className={commonStyles.itemIcon}>💬</span>
                  <div>
                    <h3 className={commonStyles.itemTitle}>Inclusive Classroom Live Circle: Deaf Educator Forum</h3>
                    <p className={commonStyles.itemDesc}>
                      Weekly video exchange &amp; bilingual sign discussions ({forumPosts.length} posts)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className={commonStyles.itemActionBtn}
                  style={{ background: joinedRoom ? '#5B16A8' : '#F3EEFF', color: joinedRoom ? '#FFF' : '#5B16A8', border: '1px solid #D8B4FE' }}
                  onClick={() => {
                    setJoinedRoom(true);
                    setActiveModal('forum');
                  }}
                >
                  {joinedRoom ? 'Open Room' : 'Join Room'}
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Visual Settings & Accessibility Profile */}
          <div className={styles.purpleCard}>
            <div className={commonStyles.cardHeaderRow} style={{ borderBottomColor: '#F3EEFF' }}>
              <h2 className={commonStyles.cardTitle} style={{ color: '#35106F' }}>
                <span>⚙️</span>
                <span>Visual Accessibility Profile</span>
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ background: '#FAF8FF', border: '1px solid #EDE9FE', borderRadius: '12px', padding: '14px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#5B16A8' }}>
                  🎥 Sign Speed &amp; Video Quality
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '4px', lineHeight: 1.4 }}>
                  Playback Speed: {settings.playbackSpeed}x &bull; Captions: {settings.captionsEnabled ? 'Enabled' : 'Off'} &bull; Mirrored Camera: {settings.mirroredCamera ? 'Active' : 'Off'}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal('settings')}
                  style={{
                    marginTop: '10px',
                    padding: '6px 14px',
                    borderRadius: '20px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #5B16A8, #7C3AED)',
                    color: '#FFF',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Adjust Video Settings
                </button>
              </div>

              <div style={{ background: '#F3EEFF', border: '1px solid #D8B4FE', borderRadius: '12px', padding: '14px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#35106F' }}>
                  🤟 ISL Certification Progression
                </div>
                <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '4px', lineHeight: 1.4 }}>
                  Dictionary Watched: {watchedSignIds.length}/{totalSignsCount || 4} Signs &bull; Live Recognitions: {recognitionCount}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal('certificates')}
                  style={{
                    marginTop: '10px',
                    padding: '6px 14px',
                    borderRadius: '20px',
                    border: '1px solid #C084FC',
                    background: '#FFF',
                    color: '#5B16A8',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  View Certificate Milestones
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ISL ASSIST SIGN DICTIONARY SECTION (SEPARATE FROM WEBCAM RECOGNITION) */}
        <section className={styles.purpleCard} aria-label="ISL Assist Sign Dictionary">
          <div className={commonStyles.cardHeaderRow} style={{ flexWrap: 'wrap', gap: '12px', borderBottomColor: '#F3EEFF' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h2 className={commonStyles.cardTitle} style={{ color: '#35106F' }}>
                <span>📖</span>
                <span>ISL Sign Dictionary</span>
              </h2>
              <span
                style={{
                  background: '#F3EEFF',
                  color: '#5B16A8',
                  border: '1px solid #D8B4FE',
                  borderRadius: '9999px',
                  padding: '3px 10px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                {dictViewMode === 'drive_az'
                  ? `${dictTotalMatching.toLocaleString()} / ${dictStats?.totalUniqueWords?.toLocaleString() || '15,002'} Words`
                  : `${signs.length} of ${totalSignsCount} Core Signs`}
              </span>
            </div>

            <div className={styles.tabBar}>
              <button
                type="button"
                className={`${styles.tabBtn} ${dictViewMode === 'drive_az' ? styles.tabBtnActive : ''}`}
                onClick={() => setDictViewMode('drive_az')}
              >
                A–Z Dictionary ({dictStats?.totalUniqueWords?.toLocaleString() || '15,002'})
              </button>
              <button
                type="button"
                className={`${styles.tabBtn} ${dictViewMode === 'core_islrtc' ? styles.tabBtnActive : ''}`}
                onClick={() => setDictViewMode('core_islrtc')}
              >
                Core ISLRTC ({totalSignsCount || 4})
              </button>
            </div>
          </div>

          {dictViewMode === 'drive_az' ? (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {['All', 'English', 'Hindi'].map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      className={dictLanguage === lang ? styles.primaryPurpleBtn : styles.secondaryPurpleBtn}
                      style={{ padding: '5px 12px', fontSize: '0.74rem' }}
                      onClick={() => {
                        setDictLanguage(lang);
                        setDictPage(1);
                      }}
                    >
                      {lang}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '8px', flex: '1 1 260px', justifyContent: 'flex-end' }}>
                  <input
                    type="search"
                    aria-label="Search full ISL dictionary"
                    placeholder="Search 15,002 ISL words (e.g. Hello, Water, Family)..."
                    value={dictSearch}
                    onChange={(e) => {
                      setDictSearch(e.target.value);
                      setDictPage(1);
                    }}
                    style={{
                      width: '100%',
                      maxWidth: '340px',
                      padding: '8px 14px',
                      borderRadius: '9999px',
                      border: '1.5px solid #D8B4FE',
                      fontSize: '0.82rem',
                      color: '#1E0A3C',
                      background: '#FAF8FF',
                      outline: 'none',
                    }}
                  />
                  {(dictSearch || dictAlphabet !== 'ALL' || dictLanguage !== 'All') && (
                    <button
                      type="button"
                      className={styles.secondaryPurpleBtn}
                      style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                      onClick={() => {
                        setDictSearch('');
                        setDictAlphabet('ALL');
                        setDictLanguage('All');
                        setDictPage(1);
                      }}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* A–Z Alphabet Selector */}
              <div className={styles.alphabetBar} aria-label="Dictionary alphabet filter">
                {ALPHABET_BUTTONS.map((alpha) => (
                  <button
                    key={alpha}
                    type="button"
                    className={`${styles.alphaBtn} ${dictAlphabet === alpha ? styles.alphaBtnActive : ''}`}
                    onClick={() => {
                      setDictAlphabet(alpha);
                      setDictPage(1);
                    }}
                  >
                    {alpha}
                  </button>
                ))}
              </div>

              {dictLoading ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#64748B', fontSize: '0.88rem' }}>
                  Loading ISL dictionary words...
                </div>
              ) : dictError ? (
                <div role="alert" style={{ padding: '14px', borderRadius: '12px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', fontSize: '0.84rem' }}>
                  {dictError}
                </div>
              ) : dictItems.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', background: '#FAF8FF', borderRadius: '12px', border: '1px dashed #D8B4FE', color: '#64748B' }}>
                  No ISL dictionary words found for filter &ldquo;{dictSearch || dictAlphabet}&rdquo;.
                </div>
              ) : (
                <>
                  <div className={styles.dictionaryGrid}>
                    {dictItems.map((entry) => (
                      <div key={entry.driveFileId} className={styles.signCard}>
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '8px', flexWrap: 'wrap' }}>
                            <span className={styles.signCategoryPill}>{entry.folderName || entry.alphabet}</span>
                            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748B' }}>
                              {entry.language} {entry.variantCount > 1 ? `• ${entry.variantCount} variants` : ''}
                            </span>
                          </div>
                          <h3 className={commonStyles.itemTitle} style={{ fontSize: '1.02rem', color: '#1E0A3C' }}>
                            🤟 {entry.word}
                          </h3>
                          <p className={commonStyles.itemDesc} style={{ fontSize: '0.76rem', color: '#475569', marginTop: '4px' }}>
                            File: {entry.originalFileName} ({entry.mimeType})
                          </p>
                        </div>

                        <div className={styles.signCardActions}>
                          <button
                            type="button"
                            className={styles.primaryPurpleBtn}
                            style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                            onClick={() => openDriveVideoModal(entry)}
                          >
                            ▶ Watch Sign Video
                          </button>
                          <button
                            type="button"
                            className={styles.secondaryPurpleBtn}
                            style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                            onClick={() => {
                              setCameraPanelTab('train');
                              openSignMirrorFor(entry.word);
                            }}
                          >
                            📷 Train in Camera
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pagination */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', borderTop: '1px solid #EDE9FE', paddingTop: '12px' }}>
                    <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 600 }}>
                      Page {dictPage} of {dictTotalPages} ({dictTotalMatching.toLocaleString()} matching words)
                    </span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        className={styles.secondaryPurpleBtn}
                        disabled={dictPage <= 1}
                        onClick={() => setDictPage((p) => Math.max(1, p - 1))}
                      >
                        ← Previous
                      </button>
                      <button
                        type="button"
                        className={styles.secondaryPurpleBtn}
                        disabled={dictPage >= dictTotalPages}
                        onClick={() => setDictPage((p) => Math.min(dictTotalPages, p + 1))}
                      >
                        Next →
                      </button>
                    </div>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                {categories.length > 0 && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {['All', ...categories].map((cat) => {
                      const isActive = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          style={{
                            padding: '5px 12px',
                            borderRadius: '9999px',
                            border: isActive ? '1px solid #5B16A8' : '1px solid #DDD6FE',
                            background: isActive ? '#5B16A8' : '#FAF8FF',
                            color: isActive ? '#FFFFFF' : '#5B16A8',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                )}

                <input
                  type="search"
                  aria-label="Search ISL signs"
                  placeholder="Search core ISLRTC signs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    maxWidth: '300px',
                    padding: '7px 12px',
                    borderRadius: '9999px',
                    border: '1.5px solid #D8B4FE',
                    fontSize: '0.82rem',
                  }}
                />
              </div>

              {signsLoading ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#64748B', fontSize: '0.88rem' }}>
                  Loading ISL signs...
                </div>
              ) : signsError ? (
                <div style={{ padding: '14px 16px', borderRadius: '12px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', fontSize: '0.84rem', fontWeight: 600 }}>
                  {signsError}
                </div>
              ) : signs.length === 0 ? (
                <div style={{ padding: '28px 16px', textAlign: 'center', borderRadius: '12px', background: '#FAF8FF', border: '1px dashed #D8B4FE', color: '#64748B', fontSize: '0.86rem' }}>
                  No ISL signs matched &ldquo;{searchQuery || selectedCategory}&rdquo;.
                </div>
              ) : (
                <div className={styles.dictionaryGrid}>
                  {signs.map((sign) => (
                    <div key={sign._id || sign.sign_id} className={styles.signCard}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '8px', marginBottom: '10px' }}>
                          <span className={styles.signCategoryPill}>{sign.category}</span>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B' }}>
                            {sign.sign_id}
                          </span>
                        </div>

                        <h3 className={commonStyles.itemTitle} style={{ fontSize: '1.05rem', color: '#1E0A3C' }}>
                          🤟 {sign.sign_name}
                        </h3>
                        <p className={commonStyles.itemDesc} style={{ fontSize: '0.82rem', color: '#475569', marginTop: '4px' }}>
                          <strong>Meaning:</strong> {sign.meaning}
                        </p>
                        {sign.source && (
                          <div style={{ fontSize: '0.72rem', color: '#5B16A8', fontWeight: 600, marginTop: '6px' }}>
                            Source: {sign.source}
                          </div>
                        )}
                      </div>

                      <div className={styles.signCardActions}>
                        <button
                          type="button"
                          className={styles.primaryPurpleBtn}
                          style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                          onClick={() => openSignVideoModal(sign)}
                          disabled={!sign.video_available}
                        >
                          ▶ Watch Sign Video
                        </button>
                        <button
                          type="button"
                          className={styles.secondaryPurpleBtn}
                          style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                          onClick={() => {
                            setCameraPanelTab('train');
                            openSignMirrorFor(sign.sign_name);
                          }}
                        >
                          📷 Practice Sign
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {/* 1B. GOOGLE DRIVE DICTIONARY VIDEO PLAYER MODAL */}
      {activeModal === 'drive_video' && activeDriveEntry && (
        <div className={styles.modalBackdrop} onClick={() => setActiveModal(null)}>
          <div className={styles.modalDialog} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Google Drive ISL Dictionary Player">
            <div className={styles.modalHeader}>
              <div>
                <h2 className={styles.modalTitle}>
                  🎬 {activeDriveEntry.word} ({activeDriveEntry.language})
                </h2>
                <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>
                  Folder: <strong>{(activeDriveEntry.variants?.[activeDriveVariantIdx] || activeDriveEntry).folderName}</strong> &bull; File:{' '}
                  <strong>{(activeDriveEntry.variants?.[activeDriveVariantIdx] || activeDriveEntry).originalFileName}</strong>
                </div>
              </div>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setActiveModal(null)} aria-label="Close drive video modal">
                ✕
              </button>
            </div>

            <iframe
              key={(activeDriveEntry.variants?.[activeDriveVariantIdx] || activeDriveEntry).previewUrl}
              src={(activeDriveEntry.variants?.[activeDriveVariantIdx] || activeDriveEntry).previewUrl}
              title={`ISL Sign Preview: ${activeDriveEntry.word}`}
              className={styles.driveIframeEl}
              allow="autoplay; encrypted-media"
            />

            {activeDriveEntry.variants && activeDriveEntry.variants.length > 1 && (
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#5B16A8' }}>Alternate Variants ({activeDriveEntry.variants.length}):</span>
                {activeDriveEntry.variants.map((v, vIdx) => (
                  <button
                    key={v.driveFileId}
                    type="button"
                    className={activeDriveVariantIdx === vIdx ? styles.primaryPurpleBtn : styles.secondaryPurpleBtn}
                    style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                    onClick={() => setActiveDriveVariantIdx(vIdx)}
                  >
                    Variant {vIdx + 1} ({v.folderName})
                  </button>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <button
                type="button"
                className={styles.secondaryPurpleBtn}
                onClick={() => {
                  const w = activeDriveEntry.word;
                  setActiveModal(null);
                  setCameraPanelTab('train');
                  openSignMirrorFor(w);
                }}
              >
                📷 Collect Webcam Samples for &ldquo;{activeDriveEntry.word}&rdquo;
              </button>
              <a
                href={(activeDriveEntry.variants?.[activeDriveVariantIdx] || activeDriveEntry).videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.primaryPurpleBtn}
                style={{ textDecoration: 'none' }}
              >
                ↗ Open in Google Drive
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 1. REFERENCE SIGN VIDEO PLAYER MODAL */}
      {activeModal === 'video' && (
        <div className={styles.modalBackdrop} onClick={() => setActiveModal(null)}>
          <div className={styles.modalDialog} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="ISL Sign Video Player">
            <div className={styles.modalHeader}>
              <div>
                <h2 className={styles.modalTitle}>
                  🎬 {activeVideoSign?.sign_name || 'ISL Sign'} ({activeVideoSign?.sign_id || 'ISL'})
                </h2>
                <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>
                  Category: <strong>{activeVideoSign?.category}</strong> &bull; Meaning: <strong>{activeVideoSign?.meaning}</strong> &bull; Speed: <strong>{settings.playbackSpeed}x</strong>
                </div>
              </div>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setActiveModal(null)} aria-label="Close video modal">
                ✕
              </button>
            </div>

            {activeVideoSign?.video_url ? (
              <video
                key={activeVideoSign.video_url}
                ref={referenceVideoPlayerRef}
                src={resolveBackendUrl(activeVideoSign.video_url)}
                controls
                autoPlay
                playsInline
                className={styles.videoPlayerEl}
              />
            ) : (
              <div style={{ padding: '32px', textAlign: 'center', background: '#FAF8FF', borderRadius: '12px', color: '#64748B' }}>
                Reference video file is unavailable.
              </div>
            )}

            {settings.captionsEnabled && activeVideoSign && (
              <div className={styles.captionBox}>
                <span>
                  [ISL Caption] Sign: <strong>{activeVideoSign.sign_name}</strong> — Meaning: {activeVideoSign.meaning} ({activeVideoSign.category})
                </span>
                <span style={{ fontSize: '0.74rem', opacity: 0.85 }}>{activeVideoSign.source || 'ISLRTC 300'}</span>
              </div>
            )}

            {/* Quick Switcher for All 4 Signs */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5B16A8' }}>Switch Sign Video:</span>
              {dictionarySignsForModal.map((s) => (
                <button
                  key={s.sign_id}
                  type="button"
                  className={activeVideoSign?.sign_id === s.sign_id ? styles.primaryPurpleBtn : styles.secondaryPurpleBtn}
                  style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                  onClick={() => openSignVideoModal(s)}
                >
                  {s.sign_name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. BROWSE ALL LESSONS MODAL */}
      {activeModal === 'lessons' && (
        <div className={styles.modalBackdrop} onClick={() => setActiveModal(null)}>
          <div className={styles.modalDialog} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="All ISL Visual Lessons">
            <div className={styles.modalHeader}>
              <div>
                <h2 className={styles.modalTitle}>📚 All ISL Visual Lessons &amp; Reference Modules</h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748B' }}>
                  Select any ISLRTC 300 lesson to watch the reference sign video or practice in the Sign Mirror.
                </p>
              </div>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setActiveModal(null)} aria-label="Close lessons modal">
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {dictionarySignsForModal.map((s) => (
                <div
                  key={s.sign_id}
                  style={{
                    background: '#FAF8FF',
                    border: '1px solid #EDE9FE',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, color: '#1E0A3C', fontSize: '0.94rem' }}>
                      {s.sign_id}: {s.sign_name}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                      Category: {s.category} &bull; Meaning: {s.meaning} &bull; {watchedSignIds.includes(s.sign_id) ? '✓ Watched' : 'Unwatched'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      className={styles.primaryPurpleBtn}
                      style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                      onClick={() => openSignVideoModal(s)}
                    >
                      ▶ Watch Video
                    </button>
                    <button
                      type="button"
                      className={styles.secondaryPurpleBtn}
                      style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                      onClick={() => {
                        setActiveModal(null);
                        setCameraPanelTab('train');
                        openSignMirrorFor(s.sign_name);
                      }}
                    >
                      Practice
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. DEAF EDUCATOR LIVE CIRCLE FORUM MODAL */}
      {activeModal === 'forum' && (
        <div className={styles.modalBackdrop} onClick={() => setActiveModal(null)}>
          <div className={styles.modalDialog} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Deaf Educator Live Circle">
            <div className={styles.modalHeader}>
              <div>
                <h2 className={styles.modalTitle}>💬 Inclusive Classroom Live Circle &amp; Forum</h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748B' }}>
                  You have joined the ISL Visual Circle. Share sign practice notes and questions with peers and Deaf educators.
                </p>
              </div>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setActiveModal(null)} aria-label="Close forum modal">
                ✕
              </button>
            </div>

            <form onSubmit={handlePostForumMessage} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="Share a sign practice question or tip..."
                value={newForumMessage}
                onChange={(e) => setNewForumMessage(e.target.value)}
                style={{
                  flex: '1 1 260px',
                  padding: '9px 14px',
                  borderRadius: '9999px',
                  border: '1.5px solid #D8B4FE',
                  fontSize: '0.84rem',
                  outline: 'none',
                }}
              />
              <button type="submit" className={styles.primaryPurpleBtn}>
                Post Note
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {forumPosts.map((post) => (
                <div
                  key={post.id}
                  style={{
                    background: '#FAF8FF',
                    border: '1px solid #EDE9FE',
                    borderRadius: '12px',
                    padding: '12px 14px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700, color: '#5B16A8' }}>
                    <span>{post.author} ({post.role})</span>
                    <span style={{ color: '#64748B', fontWeight: 600 }}>{post.createdAt}</span>
                  </div>
                  <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#1E293B', lineHeight: 1.45 }}>
                    {post.message}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. VIDEO & ACCESSIBILITY SETTINGS MODAL */}
      {activeModal === 'settings' && (
        <div className={styles.modalBackdrop} onClick={() => setActiveModal(null)}>
          <div className={styles.modalDialog} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Video and Accessibility Settings">
            <div className={styles.modalHeader}>
              <div>
                <h2 className={styles.modalTitle}>⚙️ Video &amp; Visual Accessibility Settings</h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748B' }}>
                  Changes apply immediately to the reference video player and live camera mirror.
                </p>
              </div>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setActiveModal(null)} aria-label="Close settings modal">
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#35106F', marginBottom: '8px' }}>
                  Sign Video Playback Speed
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {[0.5, 0.75, 1.0, 1.25].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      className={settings.playbackSpeed === spd ? styles.primaryPurpleBtn : styles.secondaryPurpleBtn}
                      onClick={() => setSettings((prev) => ({ ...prev, playbackSpeed: spd }))}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', fontWeight: 600, color: '#1E0A3C', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={settings.captionsEnabled}
                  onChange={(e) => setSettings((prev) => ({ ...prev, captionsEnabled: e.target.checked }))}
                  style={{ accentColor: '#5B16A8' }}
                />
                Always show synchronized sign captions in Video Player
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', fontWeight: 600, color: '#1E0A3C', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={settings.mirroredCamera}
                  onChange={(e) => setSettings((prev) => ({ ...prev, mirroredCamera: e.target.checked }))}
                  style={{ accentColor: '#5B16A8' }}
                />
                Mirror live webcam preview horizontally
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', fontWeight: 600, color: '#1E0A3C', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={settings.highContrast}
                  onChange={(e) => setSettings((prev) => ({ ...prev, highContrast: e.target.checked }))}
                  style={{ accentColor: '#5B16A8' }}
                />
                High-contrast purple borders
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className={styles.primaryPurpleBtn} onClick={() => setActiveModal(null)}>
                Save &amp; Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. CERTIFICATE MILESTONES MODAL */}
      {activeModal === 'certificates' && (
        <div className={styles.modalBackdrop} onClick={() => setActiveModal(null)}>
          <div className={styles.modalDialog} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="ISL Certificate Milestones">
            <div className={styles.modalHeader}>
              <div>
                <h2 className={styles.modalTitle}>🏅 ISL Visual Communicator Milestones</h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748B' }}>
                  Track your progress across the 4 ISLRTC 300 dictionary signs and live Sign Mirror practice.
                </p>
              </div>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setActiveModal(null)} aria-label="Close certificates modal">
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              <div style={{ background: '#FAF8FF', border: '1px solid #EDE9FE', borderRadius: '12px', padding: '12px 14px' }}>
                <div style={{ fontWeight: 800, color: '#35106F', fontSize: '0.9rem' }}>
                  1. Dictionary Reference Exploration ({watchedSignIds.length}/{totalSignsCount || 4})
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '4px' }}>
                  Watch all 4 ISLRTC 300 sign videos (Festival, Family, Child, Good Evening).
                </div>
              </div>

              <div style={{ background: '#FAF8FF', border: '1px solid #EDE9FE', borderRadius: '12px', padding: '12px 14px' }}>
                <div style={{ fontWeight: 800, color: '#35106F', fontSize: '0.9rem' }}>
                  2. 4-Class Sign Model Training ({trainedModel?.readyClasses || 0}/4 Classes Ready)
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '4px' }}>
                  Record at least 5 webcam samples per sign and train the MediaPipe classifier.
                </div>
              </div>

              <div style={{ background: '#FAF8FF', border: '1px solid #EDE9FE', borderRadius: '12px', padding: '12px 14px' }}>
                <div style={{ fontWeight: 800, color: '#35106F', fontSize: '0.9rem' }}>
                  3. Live Camera Sign Practice ({recognitionCount} Recognitions Logged)
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '4px' }}>
                  Perform signs in front of your webcam with confident landmark recognition.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
