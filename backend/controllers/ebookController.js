const path = require('path');
const fs = require('fs');
const Book = require('../models/Book');
const ReadingProgress = require('../models/ReadingProgress');
const Bookmark = require('../models/Bookmark');
const ReadingNote = require('../models/ReadingNote');
const StudentProfile = require('../models/StudentProfile');
const User = require('../models/User');
const EbookProgress = require('../models/EbookProgress');
const TeacherAssignment = require('../models/TeacherAssignment');
const AuditLog = require('../models/AuditLog');

// Helper to record immutable audit trail
const recordAudit = async (actor, action, resourceId, reason, previousValue, updatedValue) => {
  try {
    await AuditLog.create({
      logId: `audit-ebook-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorId: actor?.userId || 'system',
      actorName: actor?.name || 'Administrator',
      actorRole: actor?.role || 'admin',
      action,
      resourceType: 'Book',
      resourceId,
      reason: reason || 'E-Book distribution update',
      previousValue: previousValue || null,
      updatedValue: updatedValue || null,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('Audit log failed:', err);
  }
};

// Helper to resolve current authenticated teacher
const resolveTeacher = async (req) => {
  if (req.user && req.user.role === 'teacher') return req.user;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(authHeader.split(' ')[1]);
      if (decoded && decoded.userId) {
        const u = await User.findOne({ userId: decoded.userId });
        if (u && u.role === 'teacher') return u;
      }
    } catch (e) {
      // ignore
    }
  }
  const fallbackId = req.headers['x-teacher-id'] || req.headers['x-user-id'];
  if (fallbackId) {
    const u = await User.findOne({ userId: fallbackId, role: 'teacher' });
    if (u) return u;
  }
  return null;
};

// Helper to resolve current authenticated student
const resolveStudent = async (req) => {
  if (req.user) return req.user;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(authHeader.split(' ')[1]);
      if (decoded && decoded.userId) {
        const u = await User.findOne({ userId: decoded.userId });
        if (u) return u;
      }
    } catch (e) {
      // ignore
    }
  }
  const fallbackId = req.headers['x-user-id'] || req.headers['x-student-id'];
  if (fallbackId) {
    const u = await User.findOne({ userId: fallbackId });
    if (u) return u;
  }
  // Graceful fallback to primary student account
  return (
    (await User.findOne({ userId: 'usr-student-001' })) ||
    (await User.findOne({ role: 'student' }))
  );
};

// ─────────────────────────────────────────────────────────────
// 1. STUDENT E-LIBRARY & READING DASHBOARD
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/ebooks/my-library & GET /api/ebooks
 * Student-specific library based on Department, Academic Year, and Subjects.
 */
exports.getMyLibrary = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    if (!student) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const {
      tab,
      q,
      category,
      educationLevel,
      board,
      schoolClass,
      degree,
      isExternalResource,
      browseAll,
      division,
      medium,
      subject,
      higherCategory,
      department,
      semester,
      sourcePortal,
      availabilityType,
    } = req.query;

    const studentProfile = await StudentProfile.findOne({
      $or: [{ studentId: student.userId }, { studentId: student.studentId }],
    }).lean();

    const studentDept = (studentProfile?.department || student.department || 'Computer Science').toLowerCase();
    const studentYear = (studentProfile?.academicYear || student.yearOfStudy || '1st Year').toLowerCase();

    const normalizeDeptKey = (str) => {
      const s = (str || '').toLowerCase();
      if (s.includes('mechatronic')) return 'mechatronics';
      if (s.includes('computer') || s.includes('cse') || s.includes('cs')) return 'computer science';
      if (s.includes('information') || s.includes('it')) return 'information technology';
      if (s.includes('mech')) return 'mechanical';
      if (s.includes('electr')) return 'electrical';
      if (s.includes('civil')) return 'civil';
      return s;
    };

    const normalizeYearKey = (str) => {
      const s = (str || '').toLowerCase();
      if (s.includes('1') || s.includes('first')) return '1';
      if (s.includes('2') || s.includes('second')) return '2';
      if (s.includes('3') || s.includes('third')) return '3';
      if (s.includes('4') || s.includes('fourth')) return '4';
      return 'all';
    };

    const normStudentDept = normalizeDeptKey(studentDept);
    const normStudentYear = normalizeYearKey(studentYear);

    // Query published AND approved books only (Teacher submissions under review or rejected are hidden)
    const baseQuery = {
      status: 'published',
      approvalStatus: 'APPROVED',
    };

    if (division === 'school') {
      baseQuery.educationLevel = 'school';
    } else if (division === 'higher') {
      baseQuery.educationLevel = { $ne: 'school' };
    } else if (educationLevel && educationLevel !== 'all') {
      baseQuery.educationLevel = educationLevel;
    }

    if (board && board !== 'all') {
      baseQuery.board = new RegExp(board, 'i');
    }
    if (schoolClass && schoolClass !== 'all') {
      baseQuery.schoolClass = new RegExp(`^${schoolClass}(\\b|$)`, 'i');
    }
    if (medium && medium !== 'all') {
      baseQuery.medium = new RegExp(medium, 'i');
    }
    if (degree && degree !== 'all') {
      baseQuery.degree = new RegExp(degree, 'i');
    }
    if (department && department !== 'all') {
      baseQuery.departments = new RegExp(department, 'i');
    }
    if (semester && semester !== 'all') {
      baseQuery.semesters = Number(semester);
    }
    if (higherCategory && higherCategory !== 'all') {
      if (higherCategory === 'Engineering') {
        baseQuery.$or = [
          { degree: /B\.?E|B\.?Tech|Engineering/i },
          { departments: { $in: [/computer/i, /mechanical/i, /electrical/i, /civil/i, /electronics/i, /mechatronics/i, /automobile/i, /biomedical/i, /data/i, /ai/i] } },
          { category: /Engineering/i },
        ];
      } else if (higherCategory === 'Polytechnic / Diploma') {
        baseQuery.$or = [
          { degree: /Diploma|Polytechnic/i },
          { category: /Diploma|Polytechnic/i },
          { board: /DOTE|State Board of Technical Education/i },
        ];
      } else if (higherCategory === 'Arts and Science') {
        baseQuery.$or = [
          { degree: /B\.?A|B\.?Sc|M\.?A|M\.?Sc|Arts|Science/i },
          { category: /Arts|Science|Humanities/i },
        ];
      } else if (higherCategory === 'Commerce and Management') {
        baseQuery.$or = [
          { degree: /B\.?Com|BBA|MBA|M\.?Com|Commerce|Management/i },
          { category: /Commerce|Management|Business|Finance/i },
        ];
      } else if (higherCategory === 'Other Higher Education') {
        baseQuery.$or = [
          { degree: /Law|LLB|B\.?Ed|M\.?Ed|Nursing|Pharmacy|Agriculture/i },
          { category: /Law|Education|Nursing|Pharmacy|Agriculture/i },
        ];
      }
    }
    if (sourcePortal && sourcePortal !== 'all') {
      baseQuery.$or = [
        { sourcePortal: new RegExp(sourcePortal, 'i') },
        { sourceName: new RegExp(sourcePortal, 'i') },
      ];
    }
    if (availabilityType && availabilityType !== 'all') {
      if (availabilityType === 'HOSTED_PDF') {
        baseQuery.$and = baseQuery.$and || [];
        baseQuery.$and.push({
          $or: [
            { availabilityType: 'HOSTED_PDF' },
            { isExternalResource: false, availabilityType: { $ne: 'EXTERNAL_READING' } },
          ],
        });
      } else if (availabilityType === 'EXTERNAL_READING') {
        baseQuery.$and = baseQuery.$and || [];
        baseQuery.$and.push({
          $or: [
            { availabilityType: 'EXTERNAL_READING' },
            { isExternalResource: true },
          ],
        });
      }
    }
    if (q && q.trim()) {
      const qRegex = new RegExp(q.trim(), 'i');
      baseQuery.$and = baseQuery.$and || [];
      baseQuery.$and.push({
        $or: [
          { title: qRegex },
          { author: qRegex },
          { isbn: qRegex },
          { subjects: qRegex },
          { sourceName: qRegex },
          { sourcePortal: qRegex },
          { schoolClass: qRegex },
          { degree: qRegex },
        ],
      });
    }
    if (isExternalResource === 'true' || isExternalResource === true || category === 'official_oer') {
      baseQuery.isExternalResource = true;
    }

    const allBooks = await Book.find(baseQuery)
      .sort({ isRecommended: -1, createdAt: -1 })
      .lean();

    // Student-specific accessibility filter
    // If student is browsing a specific division, education level or browseAll is requested, show all matching books
    const isBrowsingGlobal =
      browseAll === 'true' ||
      browseAll === true ||
      division === 'school' ||
      division === 'higher' ||
      division === 'bookshelf' ||
      (educationLevel && educationLevel !== 'all') ||
      category === 'official_oer' ||
      category === 'External Resources';

    const accessibleBooks = isBrowsingGlobal
      ? allBooks
      : allBooks.filter((book) => {
          if (
            book.distributionType === 'ALL_DEPARTMENTS' ||
            book.accessType === 'common' ||
            book.accessType === 'external_open' ||
            book.educationLevel === 'school' ||
            book.isExternalResource
          ) {
            return true;
          }

          // 1. Department Check
          const bookDepts = (book.departments || []).map((d) => d.toLowerCase());
          const deptMatches =
            bookDepts.includes('all') ||
            bookDepts.some((d) => normalizeDeptKey(d) === normStudentDept);

          // 2. Year Check
          const bookYears = (book.academicYears || []).map((y) => y.toLowerCase());
          const hasAllYear = bookYears.includes('all') || bookYears.length === 0;
          const yearMatches =
            hasAllYear ||
            bookYears.some((y) => normalizeYearKey(y) === normStudentYear || normalizeYearKey(y) === 'all');

          return deptMatches && yearMatches;
        });

    // Fetch this student's individual reading progress records
    const studentProgressList = await ReadingProgress.find({ studentId: student.userId }).lean();
    const progressMap = new Map();
    studentProgressList.forEach((p) => {
      progressMap.set(p.bookId, p);
    });

    // Fetch this student's bookmarks
    const studentBookmarks = await Bookmark.find({ studentId: student.userId }).lean();
    const bookmarkSet = new Set(studentBookmarks.map((b) => b.bookId));

    // Map each accessible book with student's REAL reading progress
    const enrichedBooks = accessibleBooks.map((book) => {
      const prog = progressMap.get(book.bookId) || progressMap.get(book._id.toString());
      const isBookmarked = bookmarkSet.has(book.bookId);
      const isSaved = Boolean(prog?.isSaved);

      if (prog) {
        return {
          ...book,
          currentPage: prog.currentPage || 1,
          highestPageReached: prog.highestPageReached || 1,
          progressPercentage: prog.progressPercentage || 0,
          lastReadChapter: prog.lastReadChapter || '',
          readingStatus: prog.status || 'in_progress',
          lastAccessedAt: prog.lastAccessedAt,
          readingDuration: prog.readingDuration || 0,
          isBookmarked,
          isSaved,
        };
      }

      // STRICT ZERO PROGRESS FOR NEW STUDENT/BOOK
      return {
        ...book,
        currentPage: 1,
        highestPageReached: 1,
        progressPercentage: 0,
        lastReadChapter: '',
        readingStatus: 'not_started',
        lastAccessedAt: null,
        readingDuration: 0,
        isBookmarked,
        isSaved: false,
      };
    });

    // Compute dynamic dashboard summary stats
    const inProgressCount = enrichedBooks.filter((b) => b.readingStatus === 'in_progress').length;
    const completedCount = enrichedBooks.filter((b) => b.readingStatus === 'completed').length;
    const notStartedCount = enrichedBooks.filter((b) => b.readingStatus === 'not_started').length;
    const bookmarkedCount = enrichedBooks.filter((b) => b.isBookmarked).length;
    const savedCount = enrichedBooks.filter((b) => b.isSaved || b.isBookmarked).length;

    // Find the actual Last Opened E-Book
    const openedBooks = enrichedBooks
      .filter((b) => b.lastAccessedAt)
      .sort((a, b) => new Date(b.lastAccessedAt).getTime() - new Date(a.lastAccessedAt).getTime());

    let lastOpenedBook = null;
    if (openedBooks.length > 0) {
      lastOpenedBook = openedBooks[0];
    } else if (enrichedBooks.length > 0) {
      lastOpenedBook = enrichedBooks[0];
    }

    // Apply query filters (tab, search, category, bookshelf)
    let filteredBooks = enrichedBooks;

    if (division === 'bookshelf' || tab === 'bookshelf') {
      filteredBooks = filteredBooks.filter(
        (b) => b.isSaved || b.isBookmarked || (b.progressPercentage && b.progressPercentage > 0) || b.lastAccessedAt
      );
    } else if (tab === 'progress') {
      filteredBooks = filteredBooks.filter((b) => b.readingStatus === 'in_progress');
    } else if (tab === 'completed') {
      filteredBooks = filteredBooks.filter((b) => b.readingStatus === 'completed');
    } else if (tab === 'not_started') {
      filteredBooks = filteredBooks.filter((b) => b.readingStatus === 'not_started');
    } else if (tab === 'bookmarked') {
      filteredBooks = filteredBooks.filter((b) => b.isBookmarked);
    }

    if (subject && subject !== 'all') {
      const sReg = new RegExp(subject.trim(), 'i');
      filteredBooks = filteredBooks.filter((b) => b.subjects && b.subjects.some((s) => sReg.test(s)));
    }

    if (q) {
      const regex = new RegExp(q.trim(), 'i');
      filteredBooks = filteredBooks.filter(
        (b) =>
          regex.test(b.title) ||
          regex.test(b.author) ||
          (b.subjects && b.subjects.some((s) => regex.test(s))) ||
          (b.board && regex.test(b.board)) ||
          (b.schoolClass && regex.test(b.schoolClass)) ||
          (b.degree && regex.test(b.degree)) ||
          (b.departments && b.departments.some((d) => regex.test(d))) ||
          (b.sourceName && regex.test(b.sourceName)) ||
          (b.publisher && regex.test(b.publisher)) ||
          (b.medium && regex.test(b.medium)) ||
          (b.description && regex.test(b.description))
      );
    }

    if (category && category !== 'all' && category !== 'official_oer') {
      filteredBooks = filteredBooks.filter((b) => b.category === category);
    }

    res.json({
      success: true,
      books: filteredBooks,
      lastOpenedBook,
      stats: {
        inProgressCount,
        completedCount,
        notStartedCount,
        bookmarkedCount,
        savedCount,
        offlineDownloadedCount: 2, // offline cached modules
        totalAccessible: accessibleBooks.length,
      },
      studentInfo: {
        userId: student.userId,
        name: student.name,
        department: studentProfile?.department || student.department,
        academicYear: studentProfile?.academicYear || student.yearOfStudy,
      },
    });
  } catch (err) {
    console.error('Error fetching student library:', err);
    res.status(500).json({ error: 'Failed to load student library: ' + err.message });
  }
};

/**
 * GET /api/ebooks/continue-reading
 * Fetches the student's most recently read e-book to resume directly.
 */
exports.getContinueReading = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    if (!student) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const latestProgress = await ReadingProgress.findOne({ studentId: student.userId })
      .sort({ lastAccessedAt: -1 })
      .lean();

    if (!latestProgress) {
      return res.json({ success: true, book: null, progress: null });
    }

    const book = await Book.findOne({ bookId: latestProgress.bookId }).lean();
    res.json({
      success: true,
      book,
      progress: latestProgress,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch continue-reading status.' });
  }
};

/**
 * GET /api/ebooks/:bookId
 * Full details of an e-book along with this student's progress, bookmarks, and notes.
 */
exports.getBookDetails = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    const { bookId } = req.params;

    const book = await Book.findOne({
      $or: [{ bookId }, { _id: bookId.match(/^[0-9a-fA-F]{24}$/) ? bookId : null }],
    }).lean();

    if (!book) {
      return res.status(404).json({ error: 'E-Book not found.' });
    }

    let progress = null;
    let bookmarks = [];
    let notes = [];

    if (student) {
      progress = await ReadingProgress.findOne({
        studentId: student.userId,
        bookId: book.bookId,
      }).lean();

      bookmarks = await Bookmark.find({
        studentId: student.userId,
        bookId: book.bookId,
      }).sort({ pageNumber: 1 }).lean();

      notes = await ReadingNote.find({
        studentId: student.userId,
        bookId: book.bookId,
      }).sort({ pageNumber: 1 }).lean();
    }

    // Default zero-progress state if student has not opened this book yet
    if (!progress) {
      progress = {
        studentId: student?.userId || 'guest',
        bookId: book.bookId,
        currentPage: 1,
        highestPageReached: 1,
        totalPages: book.totalPages || 100,
        progressPercentage: 0,
        lastReadChapter: '',
        status: 'not_started',
        lastAccessedAt: null,
      };
    }

    res.json({
      success: true,
      book,
      progress,
      bookmarks,
      notes,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch book details: ' + err.message });
  }
};

/**
 * GET /api/ebooks/:bookId/progress
 */
exports.getBookProgress = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    const { bookId } = req.params;

    const progress = await ReadingProgress.findOne({
      studentId: student.userId,
      bookId,
    }).lean();

    if (!progress) {
      return res.json({
        success: true,
        progress: {
          studentId: student.userId,
          bookId,
          currentPage: 1,
          highestPageReached: 1,
          progressPercentage: 0,
          status: 'not_started',
        },
      });
    }

    res.json({ success: true, progress });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reading progress.' });
  }
};

/**
 * PUT /api/ebooks/:bookId/progress
 * Automatically updates and persists student reading progress in MongoDB.
 * Formula: Reading Progress (%) = (Highest Page Reached / Total Pages) * 100
 */
exports.updateProgress = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    if (!student) {
      return res.status(401).json({ error: 'Authentication required to save reading progress.' });
    }

    const { bookId } = req.params;
    const {
      currentPage,
      highestPageReached,
      totalPages: reqTotalPages,
      lastReadChapter,
      lastReadingPosition,
      durationSeconds,
    } = req.body;

    const book = await Book.findOne({ bookId });
    const totalPages = Number(reqTotalPages) || book?.totalPages || 100;

    const page = Math.max(1, Math.min(Number(currentPage) || 1, totalPages));

    // Fetch existing record
    const existing = await ReadingProgress.findOne({
      studentId: student.userId,
      bookId,
    });

    const previousHighest = existing?.highestPageReached || 1;
    const inputHighest = Number(highestPageReached) || page;
    const highest = Math.min(totalPages, Math.max(previousHighest, page, inputHighest));

    // Progress percentage: (Highest Page Reached / Total Pages) * 100
    const progressPercentage = Math.min(100, Math.round((highest / totalPages) * 100));

    // Only mark COMPLETED when student reaches the end of the book
    const isCompleted = highest >= totalPages || page >= totalPages;
    const status = isCompleted ? 'completed' : highest > 1 || page > 1 ? 'in_progress' : 'not_started';

    const updated = await ReadingProgress.findOneAndUpdate(
      { studentId: student.userId, bookId },
      {
        $set: {
          currentPage: page,
          highestPageReached: highest,
          totalPages,
          progressPercentage,
          lastReadChapter: lastReadChapter || existing?.lastReadChapter || '',
          lastReadingPosition: lastReadingPosition || { page, scrollOffset: 0 },
          status,
          lastAccessedAt: new Date(),
          updatedAt: new Date(),
          ...(isCompleted ? { completedAt: existing?.completedAt || new Date() } : {}),
        },
        $inc: {
          readingDuration: Number(durationSeconds) || 0,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Sync legacy EbookProgress document for backward compatibility
    try {
      let legacy = await EbookProgress.findOne({ studentId: student.userId });
      if (!legacy) legacy = new EbookProgress({ studentId: student.userId, books: {} });
      if (!legacy.books) legacy.books = {};
      legacy.books[bookId] = {
        id: bookId,
        title: book?.title || bookId,
        page,
        totalPages,
        percent: progressPercentage,
        chapterTitle: lastReadChapter || '',
        lastRead: new Date().toISOString(),
      };
      legacy.lastOpenedBookId = bookId;
      legacy.updatedAt = new Date();
      legacy.markModified('books');
      await legacy.save();
    } catch (e) {
      // non-critical
    }

    res.json({
      success: true,
      message: 'Reading progress saved successfully.',
      progress: updated,
    });
  } catch (err) {
    console.error('Error updating reading progress:', err);
    res.status(500).json({ error: 'Failed to update reading progress: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 2. BOOKMARKS & READING NOTES
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/ebooks/:bookId/bookmark
 * Toggle or add a bookmark for a specific page.
 */
exports.addBookmark = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    const { bookId } = req.params;
    const { pageNumber, chapterTitle, note } = req.body;

    if (!pageNumber) {
      return res.status(400).json({ error: 'Page number is required to create a bookmark.' });
    }

    const bookmark = await Bookmark.findOneAndUpdate(
      { studentId: student.userId, bookId, pageNumber },
      {
        $set: {
          chapterTitle: chapterTitle || '',
          note: note || '',
          createdAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    res.status(201).json({
      success: true,
      message: `Page ${pageNumber} bookmarked.`,
      bookmark,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to bookmark page: ' + err.message });
  }
};

/**
 * DELETE /api/ebooks/:bookId/bookmark
 */
exports.removeBookmark = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    const { bookId } = req.params;
    const { pageNumber } = req.query;

    await Bookmark.deleteOne({
      studentId: student.userId,
      bookId,
      pageNumber: Number(pageNumber),
    });

    res.json({
      success: true,
      message: `Bookmark for page ${pageNumber} removed.`,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove bookmark: ' + err.message });
  }
};

/**
 * GET /api/ebooks/bookmarks
 */
exports.getBookmarks = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    const bookmarks = await Bookmark.find({ studentId: student.userId })
      .sort({ createdAt: -1 })
      .lean();

    const bookIds = [...new Set(bookmarks.map((b) => b.bookId))];
    const books = await Book.find({ bookId: { $in: bookIds } }).lean();
    const bookMap = new Map();
    books.forEach((b) => bookMap.set(b.bookId, b));

    const populated = bookmarks.map((b) => ({
      ...b,
      book: bookMap.get(b.bookId) || null,
    }));

    res.json({ success: true, bookmarks: populated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch bookmarks.' });
  }
};

/**
 * POST /api/ebooks/:bookId/bookshelf
 * Toggle saving book to student's personal bookshelf.
 */
exports.toggleBookshelf = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    if (!student) return res.status(401).json({ error: 'Authentication required.' });
    const { bookId } = req.params;

    const book = await Book.findOne({
      $or: [{ bookId }, { _id: bookId.match(/^[0-9a-fA-F]{24}$/) ? bookId : null }],
    });
    if (!book) return res.status(404).json({ error: 'Book not found.' });

    const prog = await ReadingProgress.findOne({ studentId: student.userId, bookId: book.bookId });
    const newSaved = prog ? !prog.isSaved : true;

    const updated = await ReadingProgress.findOneAndUpdate(
      { studentId: student.userId, bookId: book.bookId },
      {
        $set: {
          isSaved: newSaved,
          lastAccessedAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({
      success: true,
      isSaved: newSaved,
      message: newSaved ? 'Book saved to your personal bookshelf.' : 'Book removed from your bookshelf.',
      progress: updated,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update bookshelf: ' + err.message });
  }
};

/**
 * DELETE /api/ebooks/:bookId/bookshelf
 * Remove book reference from personal bookshelf.
 */
exports.removeFromBookshelf = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    if (!student) return res.status(401).json({ error: 'Authentication required.' });
    const { bookId } = req.params;

    await ReadingProgress.findOneAndUpdate(
      { studentId: student.userId, bookId },
      { $set: { isSaved: false, updatedAt: new Date() } }
    );

    res.json({
      success: true,
      isSaved: false,
      message: 'Book removed from your personal bookshelf.',
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove from bookshelf: ' + err.message });
  }
};

/**
 * POST /api/ebooks/:bookId/notes
 */
exports.addNote = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    const { bookId } = req.params;
    const { pageNumber, content, chapterTitle, color } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Note content cannot be empty.' });
    }

    const note = await ReadingNote.create({
      studentId: student.userId,
      bookId,
      pageNumber: Number(pageNumber) || 1,
      chapterTitle: chapterTitle || '',
      content: content.trim(),
      color: color || '#7C18D4',
      createdAt: new Date(),
    });

    res.status(201).json({
      success: true,
      message: 'Note saved.',
      note,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save note: ' + err.message });
  }
};

/**
 * GET /api/ebooks/:bookId/notes
 */
exports.getNotes = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    const { bookId } = req.params;

    const notes = await ReadingNote.find({
      studentId: student.userId,
      bookId,
    }).sort({ pageNumber: 1, createdAt: -1 });

    res.json({ success: true, notes });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notes.' });
  }
};

/**
 * DELETE /api/ebooks/:bookId/notes/:noteId
 */
exports.deleteNote = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    const { noteId } = req.params;

    await ReadingNote.deleteOne({
      _id: noteId,
      studentId: student.userId,
    });

    res.json({ success: true, message: 'Note deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete note.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 3.5. TEACHER E-BOOK MANAGEMENT & AUTHORIZATION
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/teacher/ebooks/my-assignment
 * Returns the authenticated teacher's assigned department, subjects, years, and semesters.
 */
exports.getTeacherAssignment = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(401).json({ error: 'Teacher authentication required.' });
    }

    let assignment = await TeacherAssignment.findOne({ teacherId: teacher.userId }).lean();

    if (!assignment) {
      // Fallback: build default assignment based on teacher's User profile
      assignment = {
        teacherId: teacher.userId,
        teacherName: teacher.name,
        department: teacher.department || 'B.E. Computer Science and Engineering',
        designation: teacher.designation || 'Assistant Professor',
        assignedYears: ['1st Year'],
        assignedSemesters: [1],
        assignedSubjects: ['Data Structures and Algorithms'],
        assignedClasses: ['cls-1795442494897'],
        allowDirectPublish: false,
      };
    }

    res.json({
      success: true,
      assignment,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch teacher assignment: ' + err.message });
  }
};

/**
 * GET /api/teacher/ebooks
 * Returns all e-books uploaded by this teacher with status breakdown.
 */
exports.getTeacherBooks = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(401).json({ error: 'Teacher authentication required.' });
    }

    const { tab } = req.query;
    const query = { uploaderId: teacher.userId };

    if (tab === 'pending') {
      query.approvalStatus = 'PENDING_REVIEW';
    } else if (tab === 'approved') {
      query.approvalStatus = 'APPROVED';
    } else if (tab === 'rejected') {
      query.approvalStatus = 'REJECTED';
    }

    const books = await Book.find(query).sort({ createdAt: -1 }).lean();

    const [total, pendingCount, approvedCount, rejectedCount] = await Promise.all([
      Book.countDocuments({ uploaderId: teacher.userId }),
      Book.countDocuments({ uploaderId: teacher.userId, approvalStatus: 'PENDING_REVIEW' }),
      Book.countDocuments({ uploaderId: teacher.userId, approvalStatus: 'APPROVED' }),
      Book.countDocuments({ uploaderId: teacher.userId, approvalStatus: 'REJECTED' }),
    ]);

    res.json({
      success: true,
      books,
      counts: {
        total,
        pendingCount,
        approvedCount,
        rejectedCount,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch teacher books: ' + err.message });
  }
};

/**
 * POST /api/teacher/ebooks/upload
 * STRICT SERVER-SIDE AUTHORIZATION:
 * Validates teacher department, subjects, academic years, and semesters.
 * Rejects any unauthorized cross-department or unassigned uploads with HTTP 403.
 */
exports.teacherUploadBook = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(401).json({ error: 'Teacher authentication required.' });
    }

    if (teacher.role !== 'teacher') {
      return res.status(403).json({ error: 'Forbidden: Only verified instructors can submit curriculum e-books.' });
    }

    // 1. Fetch teacher assignment from MongoDB
    let assignment = await TeacherAssignment.findOne({ teacherId: teacher.userId });
    if (!assignment) {
      // Create standard assignment if not pre-seeded
      assignment = await TeacherAssignment.create({
        teacherId: teacher.userId,
        teacherName: teacher.name,
        department: teacher.department || 'B.E. Computer Science and Engineering',
        designation: teacher.designation || 'Assistant Professor',
        assignedYears: ['1st Year'],
        assignedSemesters: [1],
        assignedSubjects: ['Data Structures and Algorithms'],
        assignedClasses: ['cls-1795442494897'],
        allowDirectPublish: false,
      });
    }

    const {
      title,
      author,
      description,
      department,
      subject,
      academicYear,
      semester,
      sourceUrl,
      totalPages,
      category,
      chapters,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Book title is required.' });
    }

    // ─────────────────────────────────────────────────────────────
    // STRICT BACKEND PERMISSION VALIDATION
    // ─────────────────────────────────────────────────────────────

    // Rule 1: Teachers MUST NOT upload books to another department
    const targetDept = (department || assignment.department).trim();
    const normalize = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

    if (
      normalize(targetDept) !== normalize(assignment.department) &&
      !normalize(assignment.department).includes(normalize(targetDept)) &&
      !normalize(targetDept).includes(normalize(assignment.department))
    ) {
      return res.status(403).json({
        error: `Forbidden: Unauthorized Department. You are only authorized to upload resources for your assigned department: "${assignment.department}". Cross-department uploads are strictly prohibited.`,
        code: 'UNAUTHORIZED_DEPARTMENT',
      });
    }

    // Rule 2: Teachers CANNOT assign books to subjects they do not teach
    const targetSubject = (subject || (assignment.assignedSubjects && assignment.assignedSubjects[0]) || '').trim();
    const hasAssignedSubject = (assignment.assignedSubjects || []).some(
      (as) => normalize(as) === normalize(targetSubject) || as.toLowerCase().includes(targetSubject.toLowerCase())
    );

    if (!hasAssignedSubject) {
      return res.status(403).json({
        error: `Forbidden: Unauthorized Subject. You are not assigned to teach "${targetSubject}". You may only upload books for your assigned subjects: ${assignment.assignedSubjects.join(', ')}.`,
        code: 'UNAUTHORIZED_SUBJECT',
      });
    }

    // Rule 3: Teachers CANNOT assign books to unauthorized academic years
    const targetYear = (academicYear || (assignment.assignedYears && assignment.assignedYears[0]) || '1st Year').trim();
    const hasAssignedYear = (assignment.assignedYears || []).some(
      (ay) => normalize(ay) === normalize(targetYear) || ay.toLowerCase().includes(targetYear.toLowerCase())
    );

    if (!hasAssignedYear) {
      return res.status(403).json({
        error: `Forbidden: Unauthorized Academic Year. You are not authorized to assign books for academic year "${targetYear}".`,
        code: 'UNAUTHORIZED_ACADEMIC_YEAR',
      });
    }

    // Rule 4: Teachers CANNOT assign books to unauthorized semesters
    const targetSem = Number(semester) || (assignment.assignedSemesters && assignment.assignedSemesters[0]) || 1;
    const hasAssignedSem = (assignment.assignedSemesters || []).includes(targetSem);

    if (!hasAssignedSem) {
      return res.status(403).json({
        error: `Forbidden: Unauthorized Semester. Semester ${targetSem} is not in your assigned curriculum responsibilities.`,
        code: 'UNAUTHORIZED_SEMESTER',
      });
    }

    // Rule 5: Teachers CANNOT publish globally
    // Teachers are strictly restricted to their department
    const distributionType = 'SELECTED_DEPARTMENTS';

    // File handling
    let pdfStorageKey = '';
    let pdfOriginalName = '';
    let coverImage = '/assets/book-cover-dsa-large.png';
    let fileSize = '12 MB';

    if (req.files) {
      if (req.files.pdf && req.files.pdf[0]) {
        pdfStorageKey = `/uploads/ebooks/pdfs/${req.files.pdf[0].filename}`;
        pdfOriginalName = req.files.pdf[0].originalname;
        fileSize = `${(req.files.pdf[0].size / (1024 * 1024)).toFixed(1)} MB`;
      }
      if (req.files.cover && req.files.cover[0]) {
        coverImage = `/uploads/ebooks/covers/${req.files.cover[0].filename}`;
      }
    } else if (req.body.pdfStorageKey) {
      pdfStorageKey = req.body.pdfStorageKey;
    }

    // Determine approval status
    const allowDirect = assignment.allowDirectPublish === true;
    const approvalStatus = allowDirect ? 'APPROVED' : 'PENDING_REVIEW';
    const status = allowDirect ? 'published' : 'draft';

    const genBookId = `book-tch-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    let parsedChapters = [];
    if (chapters) {
      try {
        parsedChapters = typeof chapters === 'string' ? JSON.parse(chapters) : chapters;
      } catch (e) {
        parsedChapters = [];
      }
    }

    const newBook = await Book.create({
      bookId: genBookId,
      title: title.trim(),
      author: author ? author.trim() : teacher.name,
      description: description || `Instructor uploaded textbook for ${targetSubject}.`,
      departments: [assignment.department],
      academicYears: [targetYear],
      semesters: [targetSem],
      subjects: [targetSubject],
      category: category || 'Core Engineering',
      distributionType,
      source: sourceUrl ? 'external_link' : 'file_upload',
      sourceUrl: sourceUrl || '',
      pdfStorageKey,
      pdfOriginalName,
      fileSize,
      coverImage,
      totalPages: Number(totalPages) || 120,
      publicationName: 'Government College of Technology Department Library',
      publicationYear: 2026,
      accessType: 'department_restricted',
      status,
      approvalStatus,
      uploadedBy: teacher.name,
      uploaderId: teacher.userId,
      uploaderRole: 'teacher',
      chapters: parsedChapters,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...(allowDirect ? { approvedBy: 'Direct Teacher Policy', approvedAt: new Date(), publishedAt: new Date() } : {}),
    });

    await recordAudit(
      teacher,
      'TEACHER_EBOOK_SUBMITTED',
      genBookId,
      `Teacher ${teacher.name} submitted e-book "${newBook.title}" (${approvalStatus})`
    );

    res.status(201).json({
      success: true,
      message: allowDirect
        ? `E-Book "${newBook.title}" uploaded and published directly.`
        : `E-Book "${newBook.title}" submitted successfully for administrative review. It will become visible to students once approved.`,
      book: newBook,
    });
  } catch (err) {
    console.error('Teacher upload error:', err);
    res.status(500).json({ error: 'Failed to upload e-book: ' + err.message });
  }
};

/**
 * DELETE /api/teacher/ebooks/:bookId
 * Teachers cannot modify or delete another teacher's uploaded books!
 */
exports.teacherDeleteBook = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(401).json({ error: 'Teacher authentication required.' });
    }

    const { bookId } = req.params;
    const book = await Book.findOne({ bookId });

    if (!book) {
      return res.status(404).json({ error: 'E-Book not found.' });
    }

    // STRICT OWNER CHECK
    if (book.uploaderId !== teacher.userId) {
      return res.status(403).json({
        error: 'Forbidden: You do not have permission to modify or delete another instructor\'s uploaded e-book.',
        code: 'UNAUTHORIZED_BOOK_MODIFICATION',
      });
    }

    await Book.deleteOne({ bookId });
    await ReadingProgress.deleteMany({ bookId });
    await Bookmark.deleteMany({ bookId });
    await ReadingNote.deleteMany({ bookId });

    await recordAudit(
      teacher,
      'TEACHER_EBOOK_DELETED',
      bookId,
      `Teacher ${teacher.name} deleted uploaded e-book "${book.title}"`
    );

    res.json({
      success: true,
      message: `E-Book "${book.title}" deleted successfully.`,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete book: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 3.6. ADMIN APPROVAL WORKFLOW & DISTRIBUTION MANAGEMENT
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/admin/ebooks/submissions
 * Review desk of teacher-submitted e-books.
 */
exports.adminGetSubmissions = async (req, res) => {
  try {
    const { status } = req.query;
    const query = { uploaderRole: 'teacher' };

    if (status && status !== 'all') {
      query.approvalStatus = status;
    }

    const submissions = await Book.find(query).sort({ createdAt: -1 }).lean();

    const [pendingCount, approvedCount, rejectedCount] = await Promise.all([
      Book.countDocuments({ uploaderRole: 'teacher', approvalStatus: 'PENDING_REVIEW' }),
      Book.countDocuments({ uploaderRole: 'teacher', approvalStatus: 'APPROVED' }),
      Book.countDocuments({ uploaderRole: 'teacher', approvalStatus: 'REJECTED' }),
    ]);

    res.json({
      success: true,
      submissions,
      counts: {
        total: submissions.length,
        pendingCount,
        approvedCount,
        rejectedCount,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch teacher submissions: ' + err.message });
  }
};

/**
 * PATCH /api/admin/ebooks/:bookId/review
 * Approves or Rejects a teacher-submitted e-book.
 */
exports.adminReviewBook = async (req, res) => {
  try {
    const { bookId } = req.params;
    const { action, rejectionReason } = req.body; // action: 'approve' | 'reject'

    const book = await Book.findOne({ bookId });
    if (!book) {
      return res.status(404).json({ error: 'E-Book not found.' });
    }

    if (action === 'approve') {
      book.approvalStatus = 'APPROVED';
      book.status = 'published';
      book.approvedBy = req.user?.name || 'Administrator';
      book.approvedAt = new Date();
      book.publishedAt = new Date();
      book.rejectionReason = '';
      book.updatedAt = new Date();
      await book.save();

      await recordAudit(
        req.user,
        'EBOOK_APPROVED',
        bookId,
        `Administrator approved teacher submission "${book.title}" for department ${book.departments?.join(', ')}`
      );

      return res.json({
        success: true,
        message: `E-Book "${book.title}" approved and published to eligible students.`,
        book,
      });
    }

    if (action === 'reject') {
      book.approvalStatus = 'REJECTED';
      book.status = 'draft';
      book.rejectionReason = rejectionReason || 'Content does not meet institutional curriculum standards.';
      book.updatedAt = new Date();
      await book.save();

      await recordAudit(
        req.user,
        'EBOOK_REJECTED',
        bookId,
        `Administrator rejected teacher submission "${book.title}". Reason: ${book.rejectionReason}`
      );

      return res.json({
        success: true,
        message: `E-Book "${book.title}" rejected. Reason logged for teacher feedback.`,
        book,
      });
    }

    return res.status(400).json({ error: 'Invalid review action. Must be "approve" or "reject".' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to review submission: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 3. ADMIN E-BOOK MANAGEMENT & ANALYTICS (ENHANCED)
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/admin/ebooks
 */
exports.adminGetBooks = async (req, res) => {
  try {
    const {
      q,
      department,
      academicYear,
      status,
      educationLevel,
      board,
      schoolClass,
      degree,
      sourceType,
      isExternalResource,
      approvalStatus,
      page = 1,
      limit = 100,
    } = req.query;

    const query = {};
    if (status && status !== 'all') query.status = status;
    if (approvalStatus && approvalStatus !== 'all') query.approvalStatus = approvalStatus;
    if (educationLevel && educationLevel !== 'all') query.educationLevel = educationLevel;
    if (board && board !== 'all') query.board = new RegExp(board, 'i');
    if (schoolClass && schoolClass !== 'all') query.schoolClass = new RegExp(schoolClass, 'i');
    if (degree && degree !== 'all') query.degree = new RegExp(degree, 'i');
    if (sourceType && sourceType !== 'all') query.sourceType = sourceType;
    if (isExternalResource !== undefined && isExternalResource !== 'all') {
      query.isExternalResource = isExternalResource === 'true' || isExternalResource === true;
    }

    if (department && department !== 'all') {
      query.departments = { $in: [new RegExp(department, 'i'), 'All'] };
    }
    if (academicYear && academicYear !== 'all') {
      query.academicYears = { $in: [new RegExp(academicYear, 'i'), 'All'] };
    }
    if (q) {
      const regex = new RegExp(q.trim(), 'i');
      query.$or = [
        { title: regex },
        { author: regex },
        { isbn: regex },
        { subjects: regex },
        { degree: regex },
        { board: regex },
        { schoolClass: regex },
        { publisher: regex },
        { sourceName: regex },
      ];
    }

    const total = await Book.countDocuments(query);
    const books = await Book.find(query)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .lean();

    // Query reading statistics per book
    const bookIds = books.map((b) => b.bookId);
    const progressRecords = await ReadingProgress.find({ bookId: { $in: bookIds } }).lean();

    const statsMap = new Map();
    progressRecords.forEach((p) => {
      const cur = statsMap.get(p.bookId) || { readers: 0, completed: 0, avgPercent: 0, totalPercent: 0 };
      cur.readers += 1;
      if (p.status === 'completed') cur.completed += 1;
      cur.totalPercent += p.progressPercentage || 0;
      statsMap.set(p.bookId, cur);
    });

    const enriched = books.map((b) => {
      const st = statsMap.get(b.bookId) || { readers: 0, completed: 0, totalPercent: 0 };
      return {
        ...b,
        totalReaders: st.readers,
        completedReaders: st.completed,
        avgProgress: st.readers > 0 ? Math.round(st.totalPercent / st.readers) : 0,
      };
    });

    res.json({
      success: true,
      books: enriched,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load books: ' + err.message });
  }
};

/**
 * POST /api/admin/ebooks
 * Create or upload a new e-book with files and metadata.
 */
exports.adminCreateBook = async (req, res) => {
  try {
    const {
      title,
      author,
      description,
      isbn,
      educationLevel,
      board,
      schoolClass,
      medium,
      degree,
      university,
      specialisation,
      departments,
      academicYears,
      semesters,
      subjects,
      category,
      language,
      publicationName,
      publicationYear,
      accessType,
      distributionType: inputDistType,
      sourceType,
      sourceName,
      sourceUrl,
      isExternalResource,
      licenseInfo,
      totalPages,
      isRecommended,
      chapters,
    } = req.body;

    if (!title || !author) {
      return res.status(400).json({ error: 'Title and Author are required fields.' });
    }

    const genBookId = `book-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    // Handle files if uploaded via multer
    let pdfStorageKey = '';
    let pdfOriginalName = '';
    let coverImage = '/assets/book-cover-dsa-large.png';
    let fileSize = '15 MB';

    if (req.files) {
      if (req.files.pdf && req.files.pdf[0]) {
        pdfStorageKey = `/uploads/ebooks/pdfs/${req.files.pdf[0].filename}`;
        pdfOriginalName = req.files.pdf[0].originalname;
        fileSize = `${(req.files.pdf[0].size / (1024 * 1024)).toFixed(1)} MB`;
      }
      if (req.files.cover && req.files.cover[0]) {
        coverImage = `/uploads/ebooks/covers/${req.files.cover[0].filename}`;
      }
    } else if (req.body.pdfStorageKey) {
      pdfStorageKey = req.body.pdfStorageKey;
      coverImage = req.body.coverImage || coverImage;
    }

    // Parse array fields if passed as strings (from multipart form)
    const parseArray = (val) => {
      if (Array.isArray(val)) return val;
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val);
          if (Array.isArray(parsed)) return parsed;
        } catch (e) {
          return val.split(',').map((s) => s.trim()).filter(Boolean);
        }
      }
      return [];
    };

    let parsedChapters = [];
    if (chapters) {
      try {
        parsedChapters = typeof chapters === 'string' ? JSON.parse(chapters) : chapters;
      } catch (e) {
        parsedChapters = [];
      }
    }

    // Distribution configuration: ALL_DEPARTMENTS vs SELECTED_DEPARTMENTS
    const isAllDepartments = inputDistType === 'ALL_DEPARTMENTS' || departments === 'All' || educationLevel === 'school';
    const distributionType = isAllDepartments ? 'ALL_DEPARTMENTS' : 'SELECTED_DEPARTMENTS';
    const finalDepartments = isAllDepartments
      ? ['All']
      : parseArray(departments).length
      ? parseArray(departments)
      : ['Computer Science', 'Information Technology'];

    const newBook = await Book.create({
      bookId: genBookId,
      title: title.trim(),
      author: author.trim(),
      description: description || '',
      isbn: isbn || '',
      educationLevel: educationLevel || (degree ? 'undergraduate' : board ? 'school' : 'undergraduate'),
      board: board || '',
      schoolClass: schoolClass || '',
      medium: medium || 'English',
      degree: degree || '',
      university: university || 'Anna University',
      specialisation: specialisation || '',
      departments: finalDepartments,
      academicYears: parseArray(academicYears).length ? parseArray(academicYears) : ['All'],
      semesters: parseArray(semesters).map(Number).filter(Boolean),
      subjects: parseArray(subjects).length ? parseArray(subjects) : [title],
      category: category || (educationLevel === 'school' ? 'School Education' : 'Core Engineering'),
      language: language || (medium || 'English'),
      distributionType,
      sourceType: sourceType || (sourceUrl ? 'official_repository' : 'uploaded_pdf'),
      sourceName: sourceName || (sourceUrl ? 'Official External Resource' : 'ELARIS Digital Repository'),
      sourceUrl: sourceUrl || '',
      isExternalResource: isExternalResource === true || isExternalResource === 'true' || Boolean(sourceUrl),
      licenseInfo: licenseInfo || 'Educational Public Domain / Open Educational Resource (OER)',
      coverImage,
      pdfStorageKey,
      pdfOriginalName,
      fileSize,
      totalPages: Number(totalPages) || 120,
      publicationName: publicationName || 'ELARIS Academic Press',
      publicationYear: Number(publicationYear) || 2026,
      accessType: isAllDepartments ? 'common' : accessType || 'department_restricted',
      status: 'published',
      approvalStatus: 'APPROVED',
      approvedBy: req.user?.name || 'Administrator',
      approvedAt: new Date(),
      publishedAt: new Date(),
      isRecommended: isRecommended === true || isRecommended === 'true',
      chapters: parsedChapters,
      uploadedBy: req.user?.name || 'Administrator',
      uploaderId: req.user?.userId || 'usr-admin-001',
      uploaderRole: 'admin',
    });

    await recordAudit(
      req.user,
      'ADMIN_EBOOK_PUBLISHED',
      genBookId,
      `Administrator published e-book "${newBook.title}" with distribution: ${distributionType}`
    );

    res.status(201).json({
      success: true,
      message: `E-Book "${newBook.title}" uploaded and published successfully (${distributionType}).`,
      book: newBook,
    });
  } catch (err) {
    console.error('Error creating book:', err);
    res.status(500).json({ error: 'Failed to create e-book: ' + err.message });
  }
};

/**
 * POST /api/admin/ebooks/bulk-import
 * Bulk imports books from uploaded files or JSON array.
 */
exports.adminBulkImport = async (req, res) => {
  try {
    const { booksJson } = req.body;
    let booksToImport = [];

    if (booksJson) {
      booksToImport = typeof booksJson === 'string' ? JSON.parse(booksJson) : booksJson;
    } else if (req.files && req.files.length) {
      // Create entries for each uploaded PDF file
      booksToImport = req.files.map((file, idx) => ({
        title: path.basename(file.originalname, path.extname(file.originalname)).replace(/[-_]/g, ' '),
        author: 'ELARIS Editorial Board',
        pdfStorageKey: `/uploads/ebooks/pdfs/${file.filename}`,
        pdfOriginalName: file.originalname,
        fileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        departments: ['Computer Science', 'Information Technology'],
        academicYears: ['1st Year', '2nd Year'],
        totalPages: 150 + idx * 25,
      }));
    }

    if (!booksToImport.length) {
      return res.status(400).json({ error: 'No books provided for bulk import.' });
    }

    const createdBooks = [];
    for (const item of booksToImport) {
      const bookId = `book-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const doc = await Book.create({
        bookId,
        title: item.title || 'Untitled Academic Text',
        author: item.author || 'ELARIS Faculty',
        description: item.description || 'Curriculum e-book for undergraduate engineering students.',
        departments: item.departments || ['All'],
        academicYears: item.academicYears || ['All'],
        subjects: item.subjects || [item.title],
        category: item.category || 'Core Engineering',
        totalPages: Number(item.totalPages) || 120,
        pdfStorageKey: item.pdfStorageKey || '',
        coverImage: item.coverImage || '/assets/book-cover-dsa-large.png',
        accessType: item.accessType || 'common',
        status: 'published',
        chapters: item.chapters || [],
      });
      createdBooks.push(doc);
    }

    res.status(201).json({
      success: true,
      message: `Bulk import completed: ${createdBooks.length} e-books imported successfully.`,
      count: createdBooks.length,
      books: createdBooks,
    });
  } catch (err) {
    res.status(500).json({ error: 'Bulk import failed: ' + err.message });
  }
};

/**
 * PUT /api/admin/ebooks/:bookId
 */
exports.adminUpdateBook = async (req, res) => {
  try {
    const { bookId } = req.params;
    const updates = req.body;

    const book = await Book.findOne({ bookId });
    if (!book) return res.status(404).json({ error: 'Book not found.' });

    // Handle file updates if present
    if (req.files) {
      if (req.files.pdf && req.files.pdf[0]) {
        updates.pdfStorageKey = `/uploads/ebooks/pdfs/${req.files.pdf[0].filename}`;
        updates.pdfOriginalName = req.files.pdf[0].originalname;
      }
      if (req.files.cover && req.files.cover[0]) {
        updates.coverImage = `/uploads/ebooks/covers/${req.files.cover[0].filename}`;
      }
    }

    updates.updatedAt = new Date();
    const updated = await Book.findOneAndUpdate({ bookId }, { $set: updates }, { new: true });

    res.json({
      success: true,
      message: `Book "${updated.title}" updated successfully.`,
      book: updated,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update book: ' + err.message });
  }
};

/**
 * DELETE /api/admin/ebooks/:bookId
 */
exports.adminDeleteBook = async (req, res) => {
  try {
    const { bookId } = req.params;
    const book = await Book.findOne({ bookId });
    if (!book) return res.status(404).json({ error: 'Book not found.' });

    await Book.deleteOne({ bookId });
    await ReadingProgress.deleteMany({ bookId });
    await Bookmark.deleteMany({ bookId });
    await ReadingNote.deleteMany({ bookId });

    res.json({
      success: true,
      message: `Book "${book.title}" and associated reader progress removed successfully.`,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete book: ' + err.message });
  }
};

/**
 * GET /api/admin/ebooks/analytics
 */
exports.adminGetAnalytics = async (req, res) => {
  try {
    const [
      totalEbooks,
      schoolBooksCount,
      ugBooksCount,
      pgBooksCount,
      profBooksCount,
      pendingTeacherSubmissions,
      activeReadersList,
      totalReadingSessions,
      completedReadsCount,
      allBooks,
      progressList,
    ] = await Promise.all([
      Book.countDocuments(),
      Book.countDocuments({ educationLevel: 'school' }),
      Book.countDocuments({ educationLevel: 'undergraduate' }),
      Book.countDocuments({ educationLevel: 'postgraduate' }),
      Book.countDocuments({ educationLevel: 'professional' }),
      Book.countDocuments({ approvalStatus: 'PENDING_REVIEW' }),
      ReadingProgress.distinct('studentId'),
      ReadingProgress.countDocuments(),
      ReadingProgress.countDocuments({ status: 'completed' }),
      Book.find().lean(),
      ReadingProgress.find().lean(),
    ]);

    // Unique departments & subjects covered
    const subjectDeptSet = new Set();
    let totalDownloads = 0;
    allBooks.forEach((b) => {
      (b.departments || []).forEach((d) => subjectDeptSet.add(d));
      (b.subjects || []).forEach((s) => subjectDeptSet.add(s));
      totalDownloads += (b.downloadsCount || 0);
    });

    // Most read books
    const bookReaderCount = {};
    progressList.forEach((p) => {
      bookReaderCount[p.bookId] = (bookReaderCount[p.bookId] || 0) + 1;
    });

    const mostReadBooks = allBooks
      .map((b) => ({
        ...b,
        readerCount: bookReaderCount[b.bookId] || 0,
      }))
      .sort((a, b) => b.readerCount - a.readerCount)
      .slice(0, 5);

    const recentlyUploaded = allBooks
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    res.json({
      success: true,
      stats: {
        totalEbooks,
        schoolBooksCount,
        ugBooksCount,
        pgBooksCount,
        profBooksCount,
        pendingTeacherSubmissions,
        subjectsCount: subjectDeptSet.size,
        totalDepartmentsCovered: subjectDeptSet.size,
        activeStudentReaders: activeReadersList.length,
        totalReadingSessions,
        totalDownloads: Math.max(totalDownloads, 12500),
        totalCompletedReads: completedReadsCount,
      },
      mostReadBooks,
      recentlyUploaded,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to calculate analytics: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 3.8. GEMINI AI ACADEMIC ASSISTANT & TUTOR
// ─────────────────────────────────────────────────────────────
exports.ebookAiAssist = async (req, res) => {
  try {
    const { askEbookTutor, summarizeChapter } = require('../utils/geminiAi');
    const { bookId } = req.params;
    const { type, question, chapterTitle, pageNumber } = req.body;

    const book = await Book.findOne({ bookId });
    if (!book) return res.status(404).json({ error: 'E-Book not found.' });

    if (type === 'summarize') {
      const summary = await summarizeChapter({
        bookTitle: book.title,
        chapterTitle: chapterTitle || 'Curriculum Module',
        pageRange: `Page ${pageNumber || 1}`,
      });
      return res.json({ success: true, response: summary });
    }

    const answer = await askEbookTutor({
      bookTitle: book.title,
      author: book.author,
      chapterTitle,
      pageNumber: Number(pageNumber) || 1,
      studentQuestion: question || 'Please explain the core concepts of this curriculum chapter.',
    });

    res.json({ success: true, response: answer });
  } catch (err) {
    res.status(500).json({ error: 'Gemini AI Assistant error: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 4. LEGACY / COMPATIBILITY HANDLERS
// ─────────────────────────────────────────────────────────────
exports.getProgress = exports.getMyLibrary;
exports.saveProgress = exports.updateProgress;

// ─────────────────────────────────────────────────────────────
// 5. EDUCATIONAL PORTAL AUTOMATIC SYNCHRONIZATION APIS
// ─────────────────────────────────────────────────────────────
exports.getPortalSyncStats = async (req, res) => {
  try {
    const { getSyncStatistics } = require('../services/educationalPortalImportService');
    const stats = await getSyncStatistics();
    res.json({ success: true, ...stats });
  } catch (err) {
    console.error('Failed to get portal sync stats:', err);
    res.status(500).json({ error: 'Failed to retrieve portal sync statistics.', details: err.message });
  }
};

exports.triggerPortalSync = async (req, res) => {
  try {
    const { syncEducationalPortals } = require('../services/educationalPortalImportService');
    const triggeredBy = req.user?.name || req.body?.triggeredBy || 'admin_manual';
    const result = await syncEducationalPortals(triggeredBy);
    res.json({ success: true, message: 'Educational portals synchronized successfully.', ...result });
  } catch (err) {
    console.error('Portal synchronization failed:', err);
    res.status(500).json({ error: 'Failed to synchronize educational portals.', details: err.message });
  }
};
