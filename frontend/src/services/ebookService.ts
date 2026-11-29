import api from './api';
import {
  EbookItem,
  MyLibraryResponse,
  ReadingProgressRecord,
  BookmarkRecord,
  ReadingNoteRecord,
  TeacherAssignment,
  TeacherBooksResponse,
  AdminSubmissionsResponse,
} from '../types';

export const ebookService = {
  // ─────────────────────────────────────────────────────────────
  // 1. STUDENT E-LIBRARY & READING PROGRESS
  // ─────────────────────────────────────────────────────────────

  async getMyLibrary(params?: {
    tab?: 'all' | 'progress' | 'completed' | 'not_started' | 'bookmarked' | 'bookshelf';
    q?: string;
    category?: string;
    educationLevel?: string;
    board?: string;
    schoolClass?: string;
    degree?: string;
    browseAll?: string | boolean;
    division?: 'school' | 'higher' | 'bookshelf' | 'all';
    medium?: string;
    subject?: string;
    higherCategory?: string;
    department?: string;
    semester?: string | number;
    sourcePortal?: string;
    availabilityType?: 'HOSTED_PDF' | 'EXTERNAL_READING' | 'all';
  }): Promise<MyLibraryResponse> {
    const res = await api.get<MyLibraryResponse>('/ebooks/my-library', { params });
    return res.data;
  },

  async toggleBookshelf(bookId: string): Promise<{
    success: boolean;
    isSaved: boolean;
    message: string;
    progress?: any;
  }> {
    const res = await api.post(`/ebooks/${bookId}/bookshelf`);
    return res.data;
  },

  async removeFromBookshelf(bookId: string): Promise<{
    success: boolean;
    isSaved: boolean;
    message: string;
  }> {
    const res = await api.delete(`/ebooks/${bookId}/bookshelf`);
    return res.data;
  },

  async getContinueReading(): Promise<{
    success: boolean;
    book: EbookItem | null;
    progress: ReadingProgressRecord | null;
  }> {
    const res = await api.get('/ebooks/continue-reading');
    return res.data;
  },

  async getBookDetails(bookId: string): Promise<{
    success: boolean;
    book: EbookItem;
    progress: ReadingProgressRecord;
    bookmarks: BookmarkRecord[];
    notes: ReadingNoteRecord[];
  }> {
    const res = await api.get(`/ebooks/${bookId}`);
    return res.data;
  },

  async getBookProgress(bookId: string): Promise<{
    success: boolean;
    progress: ReadingProgressRecord;
  }> {
    const res = await api.get(`/ebooks/${bookId}/progress`);
    return res.data;
  },

  /**
   * Automatically updates and persists student reading progress in MongoDB.
   * Debounced from reader on page change or scroll.
   */
  async updateProgress(
    bookId: string,
    payload: {
      currentPage: number;
      highestPageReached?: number;
      totalPages?: number;
      lastReadChapter?: string;
      lastReadingPosition?: { page: number; scrollOffset?: number; zoomLevel?: number };
      durationSeconds?: number;
    }
  ): Promise<{ success: boolean; progress: ReadingProgressRecord; message: string }> {
    const res = await api.put(`/ebooks/${bookId}/progress`, payload);
    return res.data;
  },

  // ─────────────────────────────────────────────────────────────
  // 2. BOOKMARKS & NOTES
  // ─────────────────────────────────────────────────────────────

  async addBookmark(
    bookId: string,
    payload: { pageNumber: number; chapterTitle?: string; note?: string }
  ): Promise<{ success: boolean; bookmark: BookmarkRecord; message: string }> {
    const res = await api.post(`/ebooks/${bookId}/bookmark`, payload);
    return res.data;
  },

  async removeBookmark(
    bookId: string,
    pageNumber: number
  ): Promise<{ success: boolean; message: string }> {
    const res = await api.delete(`/ebooks/${bookId}/bookmark`, {
      params: { pageNumber },
    });
    return res.data;
  },

  async getBookmarks(): Promise<{ success: boolean; bookmarks: BookmarkRecord[] }> {
    const res = await api.get('/ebooks/bookmarks');
    return res.data;
  },

  async addNote(
    bookId: string,
    payload: { pageNumber: number; content: string; chapterTitle?: string; color?: string }
  ): Promise<{ success: boolean; note: ReadingNoteRecord; message: string }> {
    const res = await api.post(`/ebooks/${bookId}/notes`, payload);
    return res.data;
  },

  async getNotes(bookId: string): Promise<{ success: boolean; notes: ReadingNoteRecord[] }> {
    const res = await api.get(`/ebooks/${bookId}/notes`);
    return res.data;
  },

  async deleteNote(
    bookId: string,
    noteId: string
  ): Promise<{ success: boolean; message: string }> {
    const res = await api.delete(`/ebooks/${bookId}/notes/${noteId}`);
    return res.data;
  },

  // ─────────────────────────────────────────────────────────────
  // 2.5. GEMINI AI ASSISTANT & TUTOR
  // ─────────────────────────────────────────────────────────────

  async askAiTutor(
    bookId: string,
    payload: {
      type?: 'ask' | 'summarize';
      question?: string;
      chapterTitle?: string;
      pageNumber?: number;
    }
  ): Promise<{ success: boolean; response: string }> {
    const res = await api.post(`/ebooks/${bookId}/ai-assist`, payload);
    return res.data;
  },

  // ─────────────────────────────────────────────────────────────
  // 3. ADMIN E-BOOK MANAGEMENT & ANALYTICS
  // ─────────────────────────────────────────────────────────────

  async adminGetBooks(params?: {
    q?: string;
    department?: string;
    academicYear?: string;
    status?: string;
    educationLevel?: string;
    board?: string;
    schoolClass?: string;
    degree?: string;
    sourceType?: string;
    isExternalResource?: boolean | string;
    approvalStatus?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    success: boolean;
    books: EbookItem[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const res = await api.get('/admin/ebooks', { params });
    return res.data;
  },

  async adminGetAnalytics(): Promise<{
    success: boolean;
    stats: {
      totalEbooks: number;
      schoolBooksCount: number;
      ugBooksCount: number;
      pgBooksCount: number;
      profBooksCount: number;
      pendingTeacherSubmissions: number;
      subjectsCount: number;
      totalDepartmentsCovered: number;
      activeStudentReaders: number;
      totalReadingSessions: number;
      totalDownloads: number;
      totalCompletedReads: number;
    };
    mostReadBooks: EbookItem[];
    recentlyUploaded: EbookItem[];
  }> {
    const res = await api.get('/admin/ebooks/analytics');
    return res.data;
  },

  async adminCreateBook(formData: FormData): Promise<{
    success: boolean;
    message: string;
    book: EbookItem;
  }> {
    const res = await api.post('/admin/ebooks', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async adminBulkImport(data: FormData | { booksJson: any[] }): Promise<{
    success: boolean;
    message: string;
    count: number;
  }> {
    const headers = data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {};
    const res = await api.post('/admin/ebooks/bulk-import', data, { headers });
    return res.data;
  },

  async adminUpdateBook(
    bookId: string,
    data: any
  ): Promise<{ success: boolean; message: string; book: EbookItem }> {
    const headers = data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {};
    const res = await api.put(`/admin/ebooks/${bookId}`, data, { headers });
    return res.data;
  },

  async adminDeleteBook(bookId: string): Promise<{ success: boolean; message: string }> {
    const res = await api.delete(`/admin/ebooks/${bookId}`);
    return res.data;
  },

  // ─────────────────────────────────────────────────────────────
  // 4. TEACHER E-BOOK WORKFLOW & PERMISSIONS
  // ─────────────────────────────────────────────────────────────

  async getTeacherAssignment(): Promise<{
    success: boolean;
    assignment: TeacherAssignment;
  }> {
    const res = await api.get('/teacher/ebooks/my-assignment');
    return res.data;
  },

  async getTeacherBooks(tab?: 'all' | 'pending' | 'approved' | 'rejected'): Promise<TeacherBooksResponse> {
    const res = await api.get('/teacher/ebooks/books', {
      params: { tab: tab || 'all' },
    });
    return res.data;
  },

  async teacherUploadBook(formData: FormData): Promise<{
    success: boolean;
    message: string;
    book: EbookItem;
  }> {
    const res = await api.post('/teacher/ebooks/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async teacherDeleteBook(bookId: string): Promise<{
    success: boolean;
    message: string;
  }> {
    const res = await api.delete(`/teacher/ebooks/books/${bookId}`);
    return res.data;
  },

  // ─────────────────────────────────────────────────────────────
  // 5. ADMIN TEACHER SUBMISSIONS REVIEW
  // ─────────────────────────────────────────────────────────────

  async adminGetSubmissions(status?: 'all' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED'): Promise<AdminSubmissionsResponse> {
    const res = await api.get('/admin/ebooks/submissions', {
      params: { status: status || 'all' },
    });
    return res.data;
  },

  async adminReviewBook(
    bookId: string,
    action: 'approve' | 'reject',
    rejectionReason?: string
  ): Promise<{
    success: boolean;
    message: string;
    book: EbookItem;
  }> {
    const res = await api.patch(`/admin/ebooks/${bookId}/review`, {
      action,
      rejectionReason,
    });
    return res.data;
  },

  async adminReviewSubmission(
    bookId: string,
    action: 'approve' | 'reject',
    rejectionReason?: string
  ): Promise<{
    success: boolean;
    message: string;
    book: EbookItem;
  }> {
    return this.adminReviewBook(bookId, action, rejectionReason);
  },

  // Legacy progress fallback
  async getProgress(): Promise<any> {
    const data = await this.getMyLibrary();
    return data;
  },

  // ─────────────────────────────────────────────────────────────
  // 6. EDUCATIONAL PORTAL AUTOMATIC SYNCHRONIZATION
  // ─────────────────────────────────────────────────────────────
  async getPortalSyncStats(): Promise<{
    success: boolean;
    latestSync: any;
    totalInDb: number;
    hostedInDb: number;
    externalInDb: number;
    portalAgg: any[];
  }> {
    const res = await api.get('/ebooks/admin/sync-stats');
    return res.data;
  },

  async triggerPortalSync(triggeredBy: string = 'admin_ui'): Promise<{
    success: boolean;
    message: string;
    syncId: string;
    totalDiscovered: number;
    totalImported: number;
    totalHosted: number;
    totalExternal: number;
    totalSkipped: number;
    totalInDb: number;
    sourcesBreakdown: any[];
  }> {
    const res = await api.post('/ebooks/admin/sync-portals', { triggeredBy });
    return res.data;
  },
};
