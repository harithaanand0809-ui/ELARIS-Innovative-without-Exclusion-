import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { resolveBackendUrl } from '../../services/api';
import styles from './PdfPageViewer.module.css';

// Configure the worker from public directory
if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
}

interface PdfPageViewerProps {
  pdfUrl: string;
  pageNumber: number;
  onPageChange: (newPage: number) => void;
  onTotalPagesLoaded?: (totalPages: number) => void;
  onChapterDetect?: (page: number) => void;
}

export const PdfPageViewer: React.FC<PdfPageViewerProps> = ({
  pdfUrl,
  pageNumber,
  onPageChange,
  onTotalPagesLoaded,
  onChapterDetect,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [pdfDoc, setPdfDoc] = useState<any | null>(null);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loadingDoc, setLoadingDoc] = useState<boolean>(true);
  const [renderingPage, setRenderingPage] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Zoom / Scale state: 1.0 = 100%, 1.25 = 125%, etc.
  const [scale, setScale] = useState<number>(1.15);
  const [pageInput, setPageInput] = useState<string>(String(pageNumber));

  // Current render task tracker to cancel if page changed mid-render
  const renderTaskRef = useRef<any>(null);

  // Synchronize page input display
  useEffect(() => {
    setPageInput(String(pageNumber));
    if (onChapterDetect) onChapterDetect(pageNumber);
  }, [pageNumber, onChapterDetect]);

  // Load PDF Document when pdfUrl changes
  const loadDocument = useCallback(async () => {
    if (!pdfUrl) {
      setLoadError('No PDF source provided for this e-book.');
      setLoadingDoc(false);
      return;
    }

    try {
      setLoadingDoc(true);
      setLoadError(null);

      const loadingTask = pdfjsLib.getDocument({
        url: resolveBackendUrl(pdfUrl),
        cMapUrl: 'https://unpkg.com/pdfjs-dist@3.10.111/cmaps/',
        cMapPacked: true,
      });

      const doc = await loadingTask.promise;
      setPdfDoc(doc);
      setTotalPages(doc.numPages);
      if (onTotalPagesLoaded) {
        onTotalPagesLoaded(doc.numPages);
      }

      // Auto-fit to width on initial document load
      try {
        const firstPage = await doc.getPage(1);
        const defaultViewport = firstPage.getViewport({ scale: 1 });
        const containerWidth = containerRef.current?.clientWidth || 800;
        if (defaultViewport.width > 0 && containerWidth > 120) {
          const autoScale = Math.max((containerWidth - 60) / defaultViewport.width, 0.65);
          setScale(parseFloat(autoScale.toFixed(2)));
        }
      } catch {
        // use default scale
      }
    } catch (err: any) {
      console.error('Error loading PDF document:', err);
      setLoadError(
        err.message || 'Failed to load PDF. Please verify file format and network connectivity.'
      );
    } finally {
      setLoadingDoc(false);
    }
  }, [pdfUrl, onTotalPagesLoaded]);

  useEffect(() => {
    loadDocument();
  }, [loadDocument]);

  // Render the selected pageNumber on the Canvas
  const renderCurrentPage = useCallback(async () => {
    if (!pdfDoc || !canvasRef.current) return;

    const safePageNum = Math.max(1, Math.min(pageNumber, totalPages));

    // Cancel any ongoing render task to avoid canvas collision
    if (renderTaskRef.current) {
      try {
        renderTaskRef.current.cancel();
      } catch {
        // ignore cancellation errors
      }
      renderTaskRef.current = null;
    }

    try {
      setRenderingPage(true);
      const page = await pdfDoc.getPage(safePageNum);
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (!context) return;

      const viewport = page.getViewport({ scale });

      // Handle HiDPI displays cleanly
      const outputScale = window.devicePixelRatio || 1;
      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = Math.floor(viewport.width) + 'px';
      canvas.style.height = Math.floor(viewport.height) + 'px';

      const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined;

      const renderContext = {
        canvasContext: context,
        transform,
        viewport,
      };

      const task = page.render(renderContext);
      renderTaskRef.current = task;
      await task.promise;
      renderTaskRef.current = null;
    } catch (err: any) {
      if (err?.name !== 'RenderingCancelledException') {
        console.error('Error rendering page:', err);
      }
    } finally {
      setRenderingPage(false);
    }
  }, [pdfDoc, pageNumber, scale, totalPages]);

  useEffect(() => {
    renderCurrentPage();
  }, [renderCurrentPage]);

  // Page navigation handlers
  const handlePrevPage = () => {
    if (pageNumber > 1) {
      onPageChange(pageNumber - 1);
    }
  };

  const handleNextPage = () => {
    if (pageNumber < totalPages) {
      onPageChange(pageNumber + 1);
    }
  };

  const handlePageInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(pageInput, 10);
    if (!isNaN(parsed) && parsed >= 1 && parsed <= totalPages) {
      onPageChange(parsed);
    } else {
      setPageInput(String(pageNumber));
    }
  };

  // Zoom handlers
  const handleZoomIn = () => {
    setScale((prev) => Math.min(prev + 0.2, 3.0));
  };

  const handleZoomOut = () => {
    setScale((prev) => Math.max(prev - 0.2, 0.6));
  };

  const handleFitToWidth = () => {
    if (!containerRef.current || !pdfDoc) return;
    pdfDoc.getPage(pageNumber).then((page: any) => {
      const defaultViewport = page.getViewport({ scale: 1 });
      const containerWidth = containerRef.current?.clientWidth || 800;
      const targetScale = Math.max((containerWidth - 60) / defaultViewport.width, 0.6);
      setScale(parseFloat(targetScale.toFixed(2)));
    });
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <div className={styles.viewerContainer} ref={containerRef}>
      {/* Viewer Floating Control Toolbar */}
      <div className={styles.toolbar}>
        {/* Page Navigation */}
        <div className={styles.toolbarGroup}>
          <button
            type="button"
            className={styles.toolButton}
            onClick={handlePrevPage}
            disabled={pageNumber <= 1 || loadingDoc}
            title="Previous Page"
          >
            &larr; Prev
          </button>

          <form onSubmit={handlePageInputSubmit} className={styles.pageInputContainer}>
            <input
              type="text"
              className={styles.pageNumberInput}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={handlePageInputSubmit}
              disabled={loadingDoc}
              aria-label="Current Page"
            />
            <span>/ {totalPages}</span>
          </form>

          <button
            type="button"
            className={styles.toolButton}
            onClick={handleNextPage}
            disabled={pageNumber >= totalPages || loadingDoc}
            title="Next Page"
          >
            Next &rarr;
          </button>
        </div>

        {/* Zoom Controls */}
        <div className={styles.toolbarGroup}>
          <button
            type="button"
            className={styles.toolButton}
            onClick={handleZoomOut}
            disabled={scale <= 0.6 || loadingDoc}
            title="Zoom Out"
          >
            &minus;
          </button>

          <span className={styles.zoomLabel}>{Math.round(scale * 100)}%</span>

          <button
            type="button"
            className={styles.toolButton}
            onClick={handleZoomIn}
            disabled={scale >= 3.0 || loadingDoc}
            title="Zoom In"
          >
            &#43;
          </button>

          <button
            type="button"
            className={styles.toolButton}
            onClick={handleFitToWidth}
            disabled={loadingDoc}
            title="Fit to Width"
          >
            &#x2194; Fit Width
          </button>

          <button
            type="button"
            className={styles.toolButton}
            onClick={toggleFullscreen}
            title="Toggle Fullscreen"
          >
            &#x26F6; Fullscreen
          </button>
        </div>
      </div>

      {/* Canvas Scroll Area */}
      <div className={styles.canvasScrollArea}>
        {loadError ? (
          <div className={styles.errorBanner}>
            <h4>⚠️ Unable to Load PDF Content</h4>
            <p>{loadError}</p>
            <button type="button" className={styles.retryBtn} onClick={loadDocument}>
              Retry Loading PDF
            </button>
          </div>
        ) : (
          <div className={styles.canvasWrapper}>
            <canvas ref={canvasRef} className={styles.pdfCanvas} />
          </div>
        )}

        {/* Loading Spinner Overlays */}
        {(loadingDoc || renderingPage) && !loadError && (
          <div className={styles.overlaySpinner}>
            <div className={styles.spinner} />
            <span>{loadingDoc ? 'Loading complete PDF document...' : `Rendering Page ${pageNumber}...`}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default PdfPageViewer;
