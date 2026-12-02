import React from 'react';
import {
  DatasetJobState,
  DatasetReferenceItem,
  ReferenceIndexSummary,
} from '../../services/islAssistService';
import styles from '../../pages/islPortal/IslDashboardPage.module.css';

interface DatasetPipelinePanelProps {
  job: DatasetJobState | null;
  indexSummary: ReferenceIndexSummary | null;
  workerActive: boolean;
  references: DatasetReferenceItem[];
  refTotal: number;
  refPage: number;
  refTotalPages: number;
  refStatusFilter: string;
  refAlphabetFilter: string;
  refSearch: string;
  refLoading: boolean;
  actionBusy: boolean;
  calibrating: boolean;
  errorMsg: string;
  onStartBatch: (maxVideos: number) => void;
  onPause: () => void;
  onRetryFailed: () => void;
  onCalibrate: () => void;
  onFilterChange: (patch: { status?: string; alphabet?: string; search?: string; page?: number }) => void;
  onPreviewVideo: (item: DatasetReferenceItem) => void;
}

const ALPHABETS = [
  'ALL', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'Hindi', '0-9',
];

export const DatasetPipelinePanel: React.FC<DatasetPipelinePanelProps> = ({
  job,
  indexSummary,
  workerActive,
  references,
  refTotal,
  refPage,
  refTotalPages,
  refStatusFilter,
  refAlphabetFilter,
  refSearch,
  refLoading,
  actionBusy,
  calibrating,
  errorMsg,
  onStartBatch,
  onPause,
  onRetryFailed,
  onCalibrate,
  onFilterChange,
  onPreviewVideo,
}) => {
  const totalDiscovered = job?.totalDiscovered || 0;
  const completedTotal = (job?.processedCount || 0) + (job?.failedCount || 0) + (job?.noHandsCount || 0);
  const progressPct = totalDiscovered > 0 ? Math.min(100, Math.round((completedTotal / totalDiscovered) * 100)) : 0;
  const isRunning = workerActive || job?.status === 'running';
  const failureEntries = Object.entries(job?.failureBreakdown || {});
  const alphaEntries = Object.entries(job?.alphabetCoverage || {}).filter(([, v]) => v.usableExamples > 0);
  const calMetrics = job?.calibrationSummary?.metrics || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }} data-testid="isl-dataset-pipeline-panel">
      {/* Header & Live Status Badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#35106F' }}>
            📚 Imported ISL Dataset Feature Extraction &amp; Matching DB
          </h3>
          <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#64748B' }}>
            Resumable MediaPipe 21-point landmark &amp; sequence extractor over Drive dictionary videos
          </p>
        </div>
        <span
          style={{
            padding: '4px 10px',
            borderRadius: '999px',
            fontSize: '0.74rem',
            fontWeight: 800,
            background: isRunning ? '#ECFDF5' : job?.status === 'error' ? '#FEF2F2' : '#F3EEFF',
            color: isRunning ? '#047857' : job?.status === 'error' ? '#B91C1C' : '#5B16A8',
            border: `1px solid ${isRunning ? '#A7F3D0' : job?.status === 'error' ? '#FECACA' : '#D8B4FE'}`,
          }}
        >
          Status: {isRunning ? '● Running' : (job?.status || 'idle').toUpperCase()}
        </span>
      </div>

      {errorMsg && (
        <div
          role="alert"
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#B91C1C',
            fontSize: '0.78rem',
            fontWeight: 700,
          }}
        >
          ⚠ {errorMsg}
        </div>
      )}

      {/* KPI Metrics Grid */}
      <div className={styles.metricsGrid}>
        <div className={styles.metricTile}>
          <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#35106F' }}>
            {totalDiscovered.toLocaleString()}
          </div>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748B' }}>Discovered Videos</div>
        </div>
        <div className={styles.metricTile}>
          <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#5B16A8' }}>
            {(job?.accessibleCount || 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748B' }}>Accessible Verified</div>
        </div>
        <div className={styles.metricTile}>
          <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#047857' }}>
            {(job?.processedCount || 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748B' }}>Processed Videos</div>
        </div>
        <div className={styles.metricTile}>
          <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#B91C1C' }}>
            {(job?.failedCount || 0).toLocaleString()} / {(job?.noHandsCount || 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748B' }}>Failed / No Hands</div>
        </div>
        <div className={styles.metricTile}>
          <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#7C3AED' }}>
            {(job?.usableUniqueWordsCount ?? indexSummary?.usableUniqueWordsCount ?? 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748B' }}>Usable Sign Labels</div>
        </div>
        <div className={styles.metricTile}>
          <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#D97706' }}>
            {(job?.usableExamplesCount ?? indexSummary?.usableExamplesCount ?? 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748B' }}>Usable Examples</div>
        </div>
      </div>

      {/* Progress Bar & Last Record */}
      <div
        style={{
          background: '#FAF8FF',
          border: '1px solid #DDD6FE',
          borderRadius: '10px',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          fontSize: '0.76rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <strong style={{ color: '#35106F' }}>
            Progress: {completedTotal.toLocaleString()} / {totalDiscovered.toLocaleString()} inspected ({progressPct}%)
          </strong>
          <span style={{ color: '#64748B' }}>
            Pending: {(job?.pendingCount || 0).toLocaleString()} &bull; Duplicates: {(job?.duplicateVariantsCount || 0).toLocaleString()} &bull; Unverified: {(job?.unverifiedCount || 0).toLocaleString()}
          </span>
        </div>
        <div className={styles.confidenceTrack}>
          <div className={styles.confidenceFill} style={{ width: `${Math.max(progressPct, completedTotal > 0 ? 2 : 0)}%` }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', color: '#475569' }}>
          <span>
            <strong>Last Processed Word:</strong>{' '}
            {job?.lastProcessedWord ? `${job.lastProcessedWord} (${job.lastProcessedFileId})` : 'None yet'}
          </span>
          {job?.lastError && <span style={{ color: '#B91C1C' }}>Last Error: {job.lastError}</span>}
        </div>
      </div>

      {/* Resumable Worker Controls */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {!isRunning ? (
          <>
            <button
              type="button"
              className={styles.primaryPurpleBtn}
              disabled={actionBusy || (job?.pendingCount === 0)}
              onClick={() => onStartBatch(50)}
            >
              ▶ Process Next 50 Videos
            </button>
            <button
              type="button"
              className={styles.secondaryPurpleBtn}
              disabled={actionBusy || (job?.pendingCount === 0)}
              onClick={() => onStartBatch(0)}
            >
              ▶ {completedTotal > 0 ? 'Resume Full Dataset' : 'Start Full Dataset'}
            </button>
          </>
        ) : (
          <button
            type="button"
            className={styles.stopDangerBtn}
            style={{ padding: '7px 14px', fontSize: '0.78rem' }}
            disabled={actionBusy}
            onClick={onPause}
          >
            ⏸ Pause Processing
          </button>
        )}

        <button
          type="button"
          className={styles.secondaryPurpleBtn}
          disabled={actionBusy || isRunning || ((job?.failedCount || 0) === 0 && (job?.noHandsCount || 0) === 0)}
          onClick={onRetryFailed}
        >
          🔁 Retry Failed Jobs
        </button>

        <button
          type="button"
          className={styles.orangeAccentBtn}
          style={{ padding: '7px 14px', fontSize: '0.78rem' }}
          disabled={calibrating || (indexSummary?.usableUniqueWordsCount || 0) < 2}
          onClick={onCalibrate}
        >
          {calibrating ? 'Calibrating...' : '📐 Calibrate & Evaluate Matcher'}
        </button>
      </div>

      {/* Calibrated Matcher Evaluation Metrics */}
      {calMetrics && (
        <div
          style={{
            background: '#F5F3FF',
            border: '1px solid #C4B5FD',
            borderRadius: '10px',
            padding: '10px 12px',
            fontSize: '0.76rem',
            color: '#1E0A3C',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <strong style={{ color: '#35106F' }}>
            📐 Calibrated DTW + Landmark Reference Matcher Evaluation
          </strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <span>Top-1 Acc: <strong>{Math.round((calMetrics.acceptedTop1Accuracy || 0) * 100)}%</strong></span>
            <span>Top-3 Recall: <strong>{Math.round((calMetrics.top3Recall || 0) * 100)}%</strong></span>
            <span>OOD Rejection: <strong>{Math.round((calMetrics.oodRejectionRate || 0) * 100)}%</strong></span>
            <span>Latency: <strong>{calMetrics.meanMatchLatencyMs} ms</strong></span>
            {calMetrics.crossVariantTested > 0 && (
              <span>Cross-Variant Top-3 ({calMetrics.crossVariantTested}): <strong>{Math.round((calMetrics.crossVariantTop3Recall || 0) * 100)}%</strong></span>
            )}
          </div>
          {job?.calibrationSummary?.calibratedThresholds && (
            <div style={{ color: '#5B16A8', fontSize: '0.72rem' }}>
              Calibrated Gates: Static ≥ {job.calibrationSummary.calibratedThresholds.minSimilarityStatic} &bull; Dynamic ≥ {job.calibrationSummary.calibratedThresholds.minSimilarityDynamic} &bull; Pose ≥ {job.calibrationSummary.calibratedThresholds.minPoseSimilarity} &bull; Margin ≥ {job.calibrationSummary.calibratedThresholds.minAmbiguityMargin}
            </div>
          )}
        </div>
      )}

      {/* Failure Breakdown & Alphabet Coverage */}
      {(failureEntries.length > 0 || alphaEntries.length > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}>
          {failureEntries.length > 0 && (
            <div style={{ background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: '10px', padding: '8px 10px', fontSize: '0.74rem' }}>
              <strong style={{ color: '#9A3412' }}>Processing Failure Reasons:</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                {failureEntries.map(([reason, count]) => (
                  <span key={reason} style={{ background: '#FFFFFF', border: '1px solid #FDBA74', borderRadius: '6px', padding: '2px 6px' }}>
                    <code>{reason}</code>: <strong>{count}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          {alphaEntries.length > 0 && (
            <div style={{ background: '#FAF8FF', border: '1px solid #DDD6FE', borderRadius: '10px', padding: '8px 10px', fontSize: '0.74rem' }}>
              <strong style={{ color: '#35106F' }}>Usable Alphabet Coverage:</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '4px' }}>
                {alphaEntries.map(([alpha, cov]) => (
                  <span key={alpha} style={{ background: '#FFFFFF', border: '1px solid #DDD6FE', borderRadius: '6px', padding: '2px 6px' }}>
                    {alpha}: <strong>{cov.usableExamples}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Searchable Reference Records Browser */}
      <div style={{ borderTop: '1px solid #EDE9FE', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <strong style={{ fontSize: '0.82rem', color: '#35106F' }}>
            Search Processed Reference Signs ({refTotal.toLocaleString()} matching)
          </strong>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <select
              aria-label="Filter reference status"
              value={refStatusFilter}
              onChange={(e) => onFilterChange({ status: e.target.value, page: 1 })}
              style={{ padding: '4px 8px', borderRadius: '8px', border: '1px solid #D8B4FE', fontSize: '0.74rem', fontWeight: 700 }}
            >
              <option value="usable">Usable Only</option>
              <option value="processed">Processed</option>
              <option value="failed">Failed</option>
              <option value="no_hands">No Hands Detected</option>
              <option value="pending">Pending</option>
              <option value="all">All Records</option>
            </select>
            <select
              aria-label="Filter reference alphabet"
              value={refAlphabetFilter}
              onChange={(e) => onFilterChange({ alphabet: e.target.value, page: 1 })}
              style={{ padding: '4px 8px', borderRadius: '8px', border: '1px solid #D8B4FE', fontSize: '0.74rem', fontWeight: 700 }}
            >
              {ALPHABETS.map((a) => (
                <option key={a} value={a}>{a === 'ALL' ? 'All A-Z' : a}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Search word..."
              value={refSearch}
              onChange={(e) => onFilterChange({ search: e.target.value, page: 1 })}
              style={{ padding: '4px 10px', borderRadius: '8px', border: '1px solid #D8B4FE', fontSize: '0.74rem', width: '130px' }}
            />
          </div>
        </div>

        {refLoading ? (
          <div style={{ fontSize: '0.78rem', color: '#64748B', padding: '8px 0' }}>Loading processed records...</div>
        ) : references.length === 0 ? (
          <div style={{ fontSize: '0.78rem', color: '#64748B', padding: '8px 0' }}>
            No reference records match the current filter yet.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '6px', maxHeight: '260px', overflowY: 'auto' }}>
            {references.map((item) => (
              <div
                key={item._id || item.driveFileId}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #EDE9FE',
                  borderRadius: '8px',
                  padding: '6px 10px',
                  fontSize: '0.75rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <strong style={{ color: '#35106F' }}>{item.word}</strong>{' '}
                  <span style={{ color: '#64748B' }}>({item.folderName} &bull; {item.language})</span>
                  {item.usableForRecognition ? (
                    <span style={{ marginLeft: '6px', color: '#047857', fontWeight: 700 }}>
                      ✓ {item.gestureType} &bull; {item.handMode?.replace('_', '-')} &bull; {item.framesWithHands}/{item.framesSampled} frames
                    </span>
                  ) : (
                    <span style={{ marginLeft: '6px', color: '#B91C1C' }}>
                      [{item.status}{item.failureReason ? `: ${item.failureReason}` : ''}]
                    </span>
                  )}
                </div>
                {item.accessible !== false && (
                  <button
                    type="button"
                    className={styles.secondaryPurpleBtn}
                    style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                    onClick={() => onPreviewVideo(item)}
                  >
                    ▶ Preview
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {refTotalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.74rem' }}>
            <button
              type="button"
              className={styles.secondaryPurpleBtn}
              style={{ padding: '3px 10px', fontSize: '0.72rem' }}
              disabled={refPage <= 1}
              onClick={() => onFilterChange({ page: Math.max(1, refPage - 1) })}
            >
              ← Prev
            </button>
            <span style={{ color: '#64748B' }}>
              Page {refPage} / {refTotalPages}
            </span>
            <button
              type="button"
              className={styles.secondaryPurpleBtn}
              style={{ padding: '3px 10px', fontSize: '0.72rem' }}
              disabled={refPage >= refTotalPages}
              onClick={() => onFilterChange({ page: Math.min(refTotalPages, refPage + 1) })}
            >
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
