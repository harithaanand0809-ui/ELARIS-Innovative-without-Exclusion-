import api from './api';
import {
  IslTrainingSample,
  ModelEvaluationReport,
  SignLabelMeta,
  TrainedIslModel,
} from '../utils/islGestureEngine';

export interface IslSign {
  _id: string;
  sign_id: string;
  sign_name: string;
  meaning: string;
  category: string;
  video_file?: string;
  video_available?: boolean;
  video_url?: string | null;
  source?: string;
  verification_status?: string;
  media_status?: string;
}

export interface IslSignsResponse {
  success: boolean;
  count: number;
  totalCount: number;
  categories: string[];
  signs: IslSign[];
}

export interface DictionaryVariant {
  driveFileId: string;
  originalFileName: string;
  folderName: string;
  folderId: string;
  mimeType: string;
  videoUrl: string;
  previewUrl: string;
  modifiedTime?: string | null;
  needsManualVerification?: boolean;
  qualityFlags?: string[];
}

export interface IslDictionaryEntry {
  _id?: string;
  word: string;
  wordLower: string;
  alphabet: string;
  language: 'English' | 'Hindi';
  originalFileName: string;
  folderName: string;
  driveFileId: string;
  mimeType: string;
  videoUrl: string;
  previewUrl: string;
  variantCount: number;
  isDuplicateVariant: boolean;
  needsManualVerification: boolean;
  qualityFlags: string[];
  variants: DictionaryVariant[];
}

export interface IslDictionaryResponse {
  success: boolean;
  page: number;
  limit: number;
  totalMatching: number;
  totalPages: number;
  totalDictionaryWords: number;
  totalRawVideos: number;
  items: IslDictionaryEntry[];
}

export interface IslDictionaryStats {
  success: boolean;
  totalUniqueWords: number;
  totalVideos: number;
  alphabetCounts: Record<string, number>;
  languageCounts: Record<string, number>;
  datasetReportSummary?: {
    generatedAt: string;
    multiVariantWordGroups: number;
    mpegTranscodeOnlyCount: number;
  } | null;
}

export interface IslTrainingStateResponse {
  success: boolean;
  samples: IslTrainingSample[];
  labels: SignLabelMeta[];
  model: TrainedIslModel | null;
  evaluation: ModelEvaluationReport | null;
  preparationReport?: any;
}

export interface IslRecognitionHistoryItem {
  _id?: string;
  eventType: 'sign' | 'sentence';
  word?: string;
  signId?: string;
  confidence?: number | null;
  gestureType?: string;
  sentenceText?: string;
  createdAt?: string;
}

export interface DatasetJobState {
  jobKey: string;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'error';
  totalDiscovered: number;
  seededCount: number;
  pendingCount: number;
  processingCount: number;
  accessibleCount: number;
  processedCount: number;
  failedCount: number;
  noHandsCount: number;
  usableExamplesCount: number;
  usableUniqueWordsCount: number;
  unverifiedCount: number;
  duplicateVariantsCount: number;
  invalidFilenameCount: number;
  lastProcessedWord: string;
  lastProcessedFileId: string;
  lastError: string;
  failureBreakdown: Record<string, number>;
  alphabetCoverage: Record<string, { totalVideos: number; processedVideos: number; usableExamples: number }>;
  languageCoverage: Record<string, { totalVideos: number; usableExamples: number }>;
  calibrationSummary?: any;
  batchSize?: number;
  concurrency?: number;
  startedAt?: string | null;
  completedAt?: string | null;
  updatedAt?: string | null;
}

export interface ReferenceIndexSummary {
  loaded: boolean;
  usableExamplesCount: number;
  usableUniqueWordsCount: number;
  config: {
    minPoseSimilarity: number;
    minSimilarityStatic: number;
    minSimilarityDynamic: number;
    minAmbiguityMargin: number;
    calibrated: boolean;
    calibratedAt?: string | null;
  };
}

export interface DatasetReferenceItem {
  _id: string;
  driveFileId: string;
  word: string;
  wordLower: string;
  alphabet: string;
  language: 'English' | 'Hindi';
  originalFileName: string;
  folderName: string;
  mimeType: string;
  accessible: boolean | null;
  fileSizeBytes: number;
  durationMs: number;
  gestureType: 'static' | 'dynamic' | null;
  handMode: 'one_hand' | 'two_hand' | null;
  framesSampled: number;
  framesWithHands: number;
  handCoverageRatio: number;
  verificationStatus: string;
  qualityFlags: string[];
  status: 'pending' | 'processing' | 'processed' | 'no_hands' | 'failed';
  failureReason: string | null;
  usableForRecognition: boolean;
  isDuplicateVariant: boolean;
  variantGroupSize: number;
  lastProcessedAt?: string | null;
}

export interface DatasetMatchCandidate {
  word: string;
  alphabet: string;
  language: 'English' | 'Hindi';
  driveFileId: string;
  gestureType: 'static' | 'dynamic';
  verificationStatus: string;
  similarity: number;
  poseSimilarity: number;
  dtwSimilarity: number;
  motionSimilarity: number;
  confidence: number;
  variantMatches: number;
}

export interface DatasetMatchResponse {
  success: boolean;
  matched: boolean;
  word: string | null;
  rawTopWord: string | null;
  confidence: number;
  rawConfidence: number;
  similarity: number;
  poseSimilarity: number;
  dtwSimilarity: number;
  motionSimilarity: number;
  margin: number;
  gestureType: 'static' | 'dynamic';
  rejectionReason: string;
  thresholdsApplied?: {
    requiredSimilarity: number;
    minPoseSimilarity: number;
    minAmbiguityMargin: number;
  };
  candidates: DatasetMatchCandidate[];
  usableExamplesCount: number;
  usableUniqueWordsCount: number;
  latencyMs: number;
}

export const islAssistService = {
  getSigns: async (search?: string, category?: string, alphabet?: string): Promise<IslSignsResponse> => {
    const params: Record<string, string> = {};
    if (search && search.trim()) params.search = search.trim();
    if (category && category !== 'All') params.category = category;
    if (alphabet && alphabet !== 'ALL') params.alphabet = alphabet;

    const res = await api.get<IslSignsResponse>('/isl-assist/signs', { params });
    return res.data;
  },

  getDictionary: async (params: {
    page?: number;
    limit?: number;
    alphabet?: string;
    language?: string;
    search?: string;
  }): Promise<IslDictionaryResponse> => {
    const res = await api.get<IslDictionaryResponse>('/isl-assist/dictionary', { params });
    return res.data;
  },

  getDictionaryWord: async (word: string) => {
    const res = await api.get<{
      success: boolean;
      found: boolean;
      word: string;
      localSign: IslSign | null;
      entry: IslDictionaryEntry | null;
    }>(`/isl-assist/dictionary/word/${encodeURIComponent(word)}`);
    return res.data;
  },

  getDictionaryStats: async (): Promise<IslDictionaryStats> => {
    const res = await api.get<IslDictionaryStats>('/isl-assist/dictionary/stats');
    return res.data;
  },

  getLabels: async (): Promise<{ success: boolean; labels: SignLabelMeta[] }> => {
    const res = await api.get<{ success: boolean; labels: SignLabelMeta[] }>('/isl-assist/labels');
    return res.data;
  },

  addLabel: async (payload: { label: string; meaning?: string; category?: string; signId?: string }) => {
    const res = await api.post<{
      success: boolean;
      label: SignLabelMeta;
      dictionaryMatch: IslDictionaryEntry | null;
      labels: SignLabelMeta[];
    }>('/isl-assist/labels', payload);
    return res.data;
  },

  deleteLabel: async (label: string) => {
    const res = await api.delete<{ success: boolean; labels: SignLabelMeta[] }>(
      `/isl-assist/labels/${encodeURIComponent(label)}`
    );
    return res.data;
  },

  getTrainingState: async (): Promise<IslTrainingStateResponse> => {
    const res = await api.get<IslTrainingStateResponse>('/isl-assist/training/state');
    return res.data;
  },

  getDatasetStatus: async () => {
    const res = await api.get('/isl-assist/training/dataset-status');
    return res.data;
  },

  prepareDataset: async () => {
    const res = await api.post('/isl-assist/training/prepare-dataset');
    return res.data;
  },

  saveTrainingSamples: async (samples: IslTrainingSample[]) => {
    const res = await api.post<{ success: boolean; count: number; samples: IslTrainingSample[] }>(
      '/isl-assist/training/samples',
      { samples }
    );
    return res.data;
  },

  appendTrainingSample: async (sample: IslTrainingSample) => {
    const res = await api.post<{ success: boolean; count: number; samples: IslTrainingSample[] }>(
      '/isl-assist/training/samples',
      { sample }
    );
    return res.data;
  },

  deleteTrainingSample: async (id: string) => {
    const res = await api.delete<{ success: boolean; count: number; samples: IslTrainingSample[] }>(
      `/isl-assist/training/samples/${encodeURIComponent(id)}`
    );
    return res.data;
  },

  trainClassifier: async (samples?: IslTrainingSample[]) => {
    const res = await api.post<{
      success: boolean;
      message: string;
      model: TrainedIslModel;
      evaluation: ModelEvaluationReport;
    }>('/isl-assist/training/train', samples ? { samples } : {});
    return res.data;
  },

  saveTrainedModel: async (model: TrainedIslModel | null): Promise<void> => {
    await api.post('/isl-assist/training/model', { model });
  },

  getEvaluation: async () => {
    const res = await api.get<{ success: boolean; hasEvaluation: boolean; evaluation: ModelEvaluationReport | null }>(
      '/isl-assist/training/evaluation'
    );
    return res.data;
  },

  evaluateModel: async () => {
    const res = await api.post<{ success: boolean; evaluation: ModelEvaluationReport }>(
      '/isl-assist/training/evaluate'
    );
    return res.data;
  },

  getRecognitionHistory: async () => {
    const res = await api.get<{ success: boolean; items: IslRecognitionHistoryItem[] }>(
      '/isl-assist/recognition/history'
    );
    return res.data;
  },

  recordRecognitionEvent: async (payload: Omit<IslRecognitionHistoryItem, '_id' | 'createdAt'>) => {
    const res = await api.post('/isl-assist/recognition/history', payload);
    return res.data;
  },

  getDatasetProcessingStatus: async () => {
    const res = await api.get<{
      success: boolean;
      job: DatasetJobState;
      index: ReferenceIndexSummary;
      workerActive: boolean;
    }>('/isl-assist/dataset/status');
    return res.data;
  },

  startDatasetProcessing: async (payload: { maxVideos?: number; concurrency?: number } = {}) => {
    const res = await api.post<{
      success: boolean;
      job: DatasetJobState;
      index: ReferenceIndexSummary;
    }>('/isl-assist/dataset/start', payload);
    return res.data;
  },

  pauseDatasetProcessing: async () => {
    const res = await api.post<{
      success: boolean;
      job: DatasetJobState;
      index: ReferenceIndexSummary;
    }>('/isl-assist/dataset/pause');
    return res.data;
  },

  retryFailedDatasetJobs: async (includeNoHands = false) => {
    const res = await api.post<{
      success: boolean;
      retriedCount: number;
      job: DatasetJobState;
      index: ReferenceIndexSummary;
    }>('/isl-assist/dataset/retry-failed', { includeNoHands });
    return res.data;
  },

  getProcessedReferences: async (params: {
    page?: number;
    limit?: number;
    status?: string;
    alphabet?: string;
    search?: string;
  } = {}) => {
    const res = await api.get<{
      success: boolean;
      page: number;
      limit: number;
      totalMatching: number;
      totalPages: number;
      items: DatasetReferenceItem[];
    }>('/isl-assist/dataset/references', { params });
    return res.data;
  },

  getReferenceSummary: async () => {
    const res = await api.get<{
      success: boolean;
      index: ReferenceIndexSummary;
      job: DatasetJobState | null;
    }>('/isl-assist/reference/summary');
    return res.data;
  },

  matchLiveGestureWithDataset: async (payload: {
    featureVector: number[];
    frameSequence?: number[][] | null;
    poseMean?: number[] | null;
    gestureType?: 'static' | 'dynamic';
    handMode?: 'one_hand' | 'two_hand';
  }): Promise<DatasetMatchResponse> => {
    const res = await api.post<DatasetMatchResponse>('/isl-assist/reference/match', payload);
    return res.data;
  },

  evaluateDatasetMatcher: async () => {
    const res = await api.post<{
      success: boolean;
      calibrationSummary: any;
      index: ReferenceIndexSummary;
    }>('/isl-assist/reference/evaluate');
    return res.data;
  },
};
