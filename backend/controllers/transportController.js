const TransportScheme = require('../models/TransportScheme');
const StudentTransportApplication = require('../models/StudentTransportApplication');
const StudentProfile = require('../models/StudentProfile');
const BplRecord = require('../models/BplRecord');
const AuditLog = require('../models/AuditLog');

const getStudentId = (req) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
      if (decoded && decoded.userId) return decoded.userId;
    } catch (err) {
      // ignore
    }
  }
  return req.studentId || req.user?.id || 'usr-student-001';
};

const createAuditRecord = async (user, action, targetType, targetId, details) => {
  try {
    await AuditLog.create({
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorId: user?.userId || 'usr-admin-001',
      actorRole: user?.role || 'admin',
      action,
      targetType,
      targetId,
      details,
      timestamp: new Date(),
    });
  } catch (e) {
    // Audit log should not block main flow
  }
};

// 16 Transport Categories Metadata
const CATEGORY_METADATA = [
  { name: 'Government Bus Passes', icon: '🚌', description: 'Universal and state government student commuter travel passes.' },
  { name: 'Free Student Bus Travel', icon: '🎫', description: 'Completely zero-cost free town and mofussil bus passes.' },
  { name: 'Subsidized Bus Passes', icon: '📉', description: '50% to 75% subsidized student travel tokens and monthly passes.' },
  { name: 'MTC Student Concessions', icon: '🏙️', description: 'Metropolitan Transport Corporation free and concessional city bus passes in Chennai.' },
  { name: 'TNSTC Student Concessions', icon: '🛣️', description: 'Tamil Nadu State Transport Corporation mofussil, town, and district bus concessions.' },
  { name: 'SETC Travel Assistance', icon: '🚍', description: 'State Express Transport Corporation long-distance intercity express bus concessions.' },
  { name: 'Railway Student Concessions', icon: '🚆', description: 'Indian Railways Southern Railway monthly season ticket (MST) concessions.' },
  { name: 'Metro Rail Concessions', icon: '🚇', description: 'Chennai Metro Rail and urban rapid transit student travel cards.' },
  { name: 'Suburban Train Passes', icon: '🚊', description: 'Discounted suburban commuter train season passes for daily scholars.' },
  { name: 'Rural Student Transportation', icon: '🚜', description: 'Free rural feeder buses and village panchayat student transit connectivity.' },
  { name: 'Intercity Student Travel', icon: '🗺️', description: 'Long-distance inter-district travel aid for outstation scholars.' },
  { name: 'Hostel Transportation Assistance', icon: '🛏️', description: 'Free and subsidized transit connecting departmental hostels with college campuses.' },
  { name: 'Differently-Abled Student Mobility Support', icon: '♿', description: '100% free statewide transit for differently-abled students and accompanying escorts.' },
  { name: 'Travel Allowance Programmes', icon: '💰', description: 'Direct student travel stipends and commuting reimbursement schemes.' },
  { name: 'Emergency Transportation Assistance', icon: '🚨', description: 'Rapid crisis and disaster transit assistance for stranded students.' },
  { name: 'NGO and Private Travel Support', icon: '🤝', description: 'Philanthropic foundations and NGO sponsored student travel grants.' }
];

// 1. GET /api/transport/schemes
exports.getSchemes = async (req, res) => {
  try {
    const {
      search,
      category,
      benefitType,
      state,
      district,
      transportType,
      eligibility,
      isFree,
      isTamilNadu,
      status, // available, upcoming, verified
      bookmarkedOnly,
      sortBy = 'default',
      page: reqPage = 1,
      limit: reqLimit = 12,
    } = req.query;

    const studentId = getStudentId(req);
    const page = Math.max(1, parseInt(reqPage, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(reqLimit, 10) || 12));
    const skip = (page - 1) * limit;

    const query = { publicationStatus: { $ne: 'ARCHIVED' } };

    // Search query
    if (search && search.trim()) {
      const q = search.trim();
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { provider: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { state: { $regex: q, $options: 'i' } },
        { district: { $regex: q, $options: 'i' } },
        { districts: { $in: [new RegExp(q, 'i')] } },
        { transportType: { $regex: q, $options: 'i' } },
      ];
    }

    // Category filter
    if (category && category !== 'All') {
      query.category = category;
    }

    // Benefit Type filter
    if (benefitType && benefitType !== 'All') {
      query.benefitType = benefitType;
    }

    // State filter
    if (state && state !== 'All') {
      query.state = state;
    }

    // District filter
    if (district && district !== 'All') {
      query.$or = [{ district }, { districts: { $in: [district] } }];
    }

    // Transport Type filter
    if (transportType && transportType !== 'All') {
      query.transportType = transportType;
    }

    // Eligibility filter
    if (eligibility && eligibility !== 'All') {
      query.eligibleStudentGroups = { $in: [eligibility, 'All Enrolled Students'] };
    }

    // isFree boolean
    if (isFree === 'true' || isFree === true) {
      query.isFree = true;
    }

    // isTamilNadu boolean
    if (isTamilNadu === 'true' || isTamilNadu === true) {
      query.isTamilNadu = true;
    }

    // Status filter
    const today = new Date().toISOString().split('T')[0];
    if (status === 'available') {
      query.applicationDeadline = { $gte: today };
    } else if (status === 'upcoming') {
      query.applicationOpenDate = { $gt: today };
    } else if (status === 'verified') {
      query.isVerified = true;
    }

    // Bookmarked only
    if (bookmarkedOnly === 'true' || bookmarkedOnly === true) {
      query.bookmarks = studentId;
    }

    // SORTING PRIORITY (CRITICAL USER REQUIREMENT):
    // 1. Completely Free Schemes First (isFree: -1, priorityTier: 1)
    // 2. Tamil Nadu Schemes First within tier (isTamilNadu: -1)
    // 3. Highest Subsidy Percentage next (subsidyPercentage: -1)
    // 4. Lowest Cost next (costValue: 1)
    let sort = {};
    if (sortBy === 'discount_first') {
      sort = { subsidyPercentage: -1, isFree: -1, isTamilNadu: -1, costValue: 1 };
    } else if (sortBy === 'cost_first') {
      sort = { costValue: 1, isFree: -1, isTamilNadu: -1 };
    } else if (sortBy === 'tn_first') {
      sort = { isTamilNadu: -1, priorityTier: 1, isFree: -1, subsidyPercentage: -1 };
    } else if (sortBy === 'deadline') {
      sort = { applicationDeadline: 1, isTamilNadu: -1 };
    } else if (sortBy === 'recent') {
      sort = { createdAt: -1 };
    } else if (sortBy === 'verified') {
      sort = { lastVerifiedAt: -1 };
    } else if (sortBy === 'alphabetical') {
      sort = { title: 1 };
    } else {
      // Default: Free schemes first, Tamil Nadu schemes first within tier!
      sort = { priorityTier: 1, isTamilNadu: -1, isFree: -1, subsidyPercentage: -1, costValue: 1, createdAt: -1 };
    }

    const [total, freeCount, tnCount, subsidizedCount, lowCostCount] = await Promise.all([
      TransportScheme.countDocuments(query),
      TransportScheme.countDocuments({ ...query, isFree: true }),
      TransportScheme.countDocuments({ ...query, isTamilNadu: true }),
      TransportScheme.countDocuments({ ...query, benefitType: 'HIGHLY SUBSIDIZED' }),
      TransportScheme.countDocuments({ ...query, benefitType: 'LOW-COST PASS' }),
    ]);

    const schemes = await TransportScheme.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean();

    const enhancedSchemes = schemes.map((s) => ({
      ...s,
      isBookmarked: Array.isArray(s.bookmarks) && s.bookmarks.includes(studentId),
      bookmarkCount: Array.isArray(s.bookmarks) ? s.bookmarks.length : 0,
    }));

    const totalPages = Math.ceil(total / limit) || 1;
    const hasMore = page < totalPages;

    return res.json({
      success: true,
      total,
      totalCount: total,
      freeCount,
      tnCount,
      subsidizedCount,
      lowCostCount,
      page,
      totalPages,
      hasMore,
      limit,
      schemes: enhancedSchemes,
    });
  } catch (err) {
    console.error('Error in getSchemes:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving transport schemes', error: err.message });
  }
};

// 2. GET /api/transport/schemes/:schemeId
exports.getSchemeById = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const studentId = getStudentId(req);

    const scheme = await TransportScheme.findOne({
      $or: [{ schemeId }, { id: schemeId }],
    }).lean();

    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Transport scheme not found' });
    }

    scheme.isBookmarked = Array.isArray(scheme.bookmarks) && scheme.bookmarks.includes(studentId);

    return res.json({ success: true, scheme });
  } catch (err) {
    console.error('Error in getSchemeById:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving scheme', error: err.message });
  }
};

// 3. GET /api/transport/categories
exports.getCategories = async (req, res) => {
  try {
    const [totalSchemes, freeCount, tnCount, subsidizedCount, lowCostCount] = await Promise.all([
      TransportScheme.countDocuments({ publicationStatus: { $ne: 'ARCHIVED' } }),
      TransportScheme.countDocuments({ isFree: true, publicationStatus: { $ne: 'ARCHIVED' } }),
      TransportScheme.countDocuments({ isTamilNadu: true, publicationStatus: { $ne: 'ARCHIVED' } }),
      TransportScheme.countDocuments({ benefitType: 'HIGHLY SUBSIDIZED', publicationStatus: { $ne: 'ARCHIVED' } }),
      TransportScheme.countDocuments({ benefitType: 'LOW-COST PASS', publicationStatus: { $ne: 'ARCHIVED' } }),
    ]);

    const rawCategoryCounts = await TransportScheme.aggregate([
      { $match: { publicationStatus: { $ne: 'ARCHIVED' } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const countMap = {};
    rawCategoryCounts.forEach((r) => {
      if (r._id) countMap[r._id] = r.count;
    });

    const categories = CATEGORY_METADATA.map((cat) => ({
      name: cat.name,
      icon: cat.icon,
      description: cat.description,
      count: countMap[cat.name] || 0,
    }));

    const rawStateCounts = await TransportScheme.aggregate([
      { $match: { publicationStatus: { $ne: 'ARCHIVED' } } },
      { $group: { _id: '$state', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const rawTransportTypeCounts = await TransportScheme.aggregate([
      { $match: { publicationStatus: { $ne: 'ARCHIVED' } } },
      { $group: { _id: '$transportType', count: { $sum: 1 } } },
    ]);

    return res.json({
      success: true,
      totalSchemes,
      freeCount,
      tnCount,
      subsidizedCount,
      lowCostCount,
      categories,
      states: rawStateCounts.map((s) => ({ name: s._id, count: s.count })),
      transportTypes: rawTransportTypeCounts.map((t) => ({ name: t._id, count: t.count })),
    });
  } catch (err) {
    console.error('Error in getCategories:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving categories', error: err.message });
  }
};

// 4. GET /api/transport/recommended
exports.getRecommendedSchemes = async (req, res) => {
  try {
    const studentId = getStudentId(req);

    const [profile, bplRecord] = await Promise.all([
      StudentProfile.findOne({ studentId }).lean(),
      BplRecord.findOne({ studentId }).lean(),
    ]);

    const studentState = profile?.state || 'Tamil Nadu';
    const isBplVerified = bplRecord?.status === 'VERIFIED' || bplRecord?.isVerified === true;

    // Search query prioritizing Tamil Nadu and Free transport
    const query = {
      publicationStatus: 'PUBLISHED',
      $or: [
        { isFree: true, state: studentState },
        { isTamilNadu: true },
      ],
    };

    const schemes = await TransportScheme.find(query)
      .sort({ priorityTier: 1, isTamilNadu: -1, isFree: -1, subsidyPercentage: -1 })
      .limit(10)
      .lean();

    const recommended = schemes.map((s) => {
      let matchLabel = '🎯 Eligible Based on Available Information';
      let matchScore = 95;

      if (s.isFree && s.isTamilNadu) {
        matchLabel = '🎯 100% Free Tamil Nadu Student Bus Pass Available';
        matchScore = 100;
      } else if (s.isTamilNadu) {
        matchLabel = '🎯 Tamil Nadu Student Concession Match';
        matchScore = 90;
      } else if (s.isFree) {
        matchLabel = '🎯 100% Free Commuter Transport Opportunity';
        matchScore = 85;
      }

      return {
        ...s,
        matchLabel,
        matchScore,
        isBookmarked: Array.isArray(s.bookmarks) && s.bookmarks.includes(studentId),
      };
    });

    return res.json({
      success: true,
      studentProfile: {
        department: profile?.department || 'Computer Science & Engineering',
        year: profile?.academicYear || 'Third Year',
        state: studentState,
        isBplVerified,
      },
      recommended,
    });
  } catch (err) {
    console.error('Error in getRecommendedSchemes:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving recommendations', error: err.message });
  }
};

// 5. POST /api/transport/schemes/:schemeId/bookmark
exports.toggleBookmark = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const studentId = getStudentId(req);

    const scheme = await TransportScheme.findOne({
      $or: [{ schemeId }, { id: schemeId }],
    });

    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    if (!Array.isArray(scheme.bookmarks)) {
      scheme.bookmarks = [];
    }

    const idx = scheme.bookmarks.indexOf(studentId);
    let bookmarked = false;

    if (idx > -1) {
      scheme.bookmarks.splice(idx, 1);
      bookmarked = false;
    } else {
      scheme.bookmarks.push(studentId);
      bookmarked = true;
    }

    await scheme.save();
    return res.json({
      success: true,
      bookmarked,
      bookmarkCount: scheme.bookmarks.length,
      message: bookmarked ? 'Transport pass saved to Travel Tracker' : 'Removed from Travel Tracker',
    });
  } catch (err) {
    console.error('Error in toggleBookmark:', err);
    return res.status(500).json({ success: false, message: 'Server error updating bookmark', error: err.message });
  }
};

// 6. POST /api/student/transport/applications
exports.submitApplication = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const {
      schemeId,
      passType = 'Free Student Bus Pass',
      sourceLocation = '',
      destinationLocation = 'College Campus',
      routeDetails = '',
      travelRequirements,
      contactPhone = '',
      supportingDocuments = [],
    } = req.body;

    if (!schemeId) {
      return res.status(400).json({ success: false, message: 'Scheme ID is required' });
    }

    if (!travelRequirements || !travelRequirements.trim()) {
      return res.status(400).json({ success: false, message: 'Please describe your daily travel route and requirements' });
    }

    const scheme = await TransportScheme.findOne({
      $or: [{ schemeId }, { id: schemeId }],
    }).lean();

    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Selected Transport Scheme not found' });
    }

    const profile = await StudentProfile.findOne({ studentId }).lean();
    const timestamp = Date.now();
    const applicationId = `TR-APP-${timestamp}-${Math.floor(Math.random() * 1000)}`;

    const newApplication = await StudentTransportApplication.create({
      id: applicationId,
      applicationId,
      studentId,
      studentName: profile?.name || req.user?.name || 'Student Scholar',
      studentEmail: profile?.email || req.user?.email || '',
      studentDepartment: profile?.department || 'Engineering',
      studentYear: profile?.academicYear || 'Third Year',
      schemeId: scheme.schemeId,
      schemeTitle: scheme.title,
      provider: scheme.provider,
      category: scheme.category,
      passType,
      sourceLocation: sourceLocation.trim(),
      destinationLocation: destinationLocation.trim(),
      routeDetails: routeDetails.trim(),
      travelRequirements: travelRequirements.trim(),
      contactPhone: contactPhone.trim(),
      supportingDocuments: Array.isArray(supportingDocuments) ? supportingDocuments : [],
      applicationStatus: 'Submitted',
      status: 'Submitted',
      validityPeriod: 'Academic Year 2026-27',
      submittedAt: new Date(),
    });

    await createAuditRecord(
      req.user,
      'SUBMIT_TRANSPORT_APPLICATION',
      'StudentTransportApplication',
      applicationId,
      `Student ${studentId} submitted transport pass application for ${scheme.title}`
    );

    return res.status(201).json({
      success: true,
      message: 'Official Student Travel Pass Application submitted successfully. Campus transport officers have been notified.',
      application: newApplication,
    });
  } catch (err) {
    console.error('Error in submitApplication:', err);
    return res.status(500).json({ success: false, message: 'Server error submitting application', error: err.message });
  }
};

// 7. GET /api/student/transport/applications
exports.getStudentApplications = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const applications = await StudentTransportApplication.find({ studentId })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ success: true, count: applications.length, applications });
  } catch (err) {
    console.error('Error in getStudentApplications:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving applications', error: err.message });
  }
};

// 8. GET /api/student/transport/applications/:applicationId
exports.getStudentApplicationById = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const studentId = getStudentId(req);

    const application = await StudentTransportApplication.findOne({
      $or: [{ applicationId }, { id: applicationId }],
      studentId,
    }).lean();

    if (!application) {
      return res.status(404).json({ success: false, message: 'Travel pass application not found' });
    }

    return res.json({ success: true, application });
  } catch (err) {
    console.error('Error in getStudentApplicationById:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving application', error: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// ADMIN CONTROLLERS
// ─────────────────────────────────────────────────────────────

// 9. GET /api/admin/transport/analytics
exports.adminGetAnalytics = async (req, res) => {
  try {
    const [totalSchemes, freeSchemes, tnSchemes, subsidizedSchemes, activeApplications, approvedApplications, categoryBreakdown] = await Promise.all([
      TransportScheme.countDocuments({ publicationStatus: { $ne: 'ARCHIVED' } }),
      TransportScheme.countDocuments({ isFree: true, publicationStatus: { $ne: 'ARCHIVED' } }),
      TransportScheme.countDocuments({ isTamilNadu: true, publicationStatus: { $ne: 'ARCHIVED' } }),
      TransportScheme.countDocuments({ benefitType: 'HIGHLY SUBSIDIZED', publicationStatus: { $ne: 'ARCHIVED' } }),
      StudentTransportApplication.countDocuments({ applicationStatus: { $in: ['Submitted', 'Under Review'] } }),
      StudentTransportApplication.countDocuments({ applicationStatus: 'Approved' }),
      TransportScheme.aggregate([
        { $match: { publicationStatus: { $ne: 'ARCHIVED' } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    return res.json({
      success: true,
      analytics: {
        totalSchemes,
        freeSchemes,
        tnSchemes,
        subsidizedSchemes,
        activeApplications,
        approvedApplications,
        categoryBreakdown: categoryBreakdown.map((c) => ({ category: c._id, count: c.count })),
      },
    });
  } catch (err) {
    console.error('Error in adminGetAnalytics:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving analytics', error: err.message });
  }
};

// 10. GET /api/admin/transport/schemes
exports.adminGetSchemes = async (req, res) => {
  try {
    const { search, category, state, isFree, isVerified, page: reqPage = 1, limit: reqLimit = 15 } = req.query;
    const page = Math.max(1, parseInt(reqPage, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(reqLimit, 10) || 15));
    const skip = (page - 1) * limit;

    const query = {};
    if (search && search.trim()) {
      const q = search.trim();
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { provider: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
        { state: { $regex: q, $options: 'i' } },
        { district: { $regex: q, $options: 'i' } },
      ];
    }
    if (category && category !== 'All') {
      query.category = category;
    }
    if (state && state !== 'All') {
      query.state = state;
    }
    if (isFree !== undefined && isFree !== '') {
      query.isFree = isFree === 'true' || isFree === true;
    }
    if (isVerified !== undefined && isVerified !== '') {
      query.isVerified = isVerified === 'true' || isVerified === true;
    }

    const total = await TransportScheme.countDocuments(query);
    const schemes = await TransportScheme.find(query)
      .sort({ priorityTier: 1, isTamilNadu: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return res.json({
      success: true,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      schemes,
    });
  } catch (err) {
    console.error('Error in adminGetSchemes:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving schemes', error: err.message });
  }
};

// 11. POST /api/admin/transport/schemes
exports.adminCreateScheme = async (req, res) => {
  try {
    const data = req.body;
    if (!data.title || !data.provider || !data.category || !data.description) {
      return res.status(400).json({ success: false, message: 'Title, Provider, Category, and Description are required' });
    }

    const pad = Math.floor(1000 + Math.random() * 9000);
    const schemeId = `TR-SCHEME-ADM-${Date.now().toString().slice(-4)}${pad}`;

    const isTN = data.state === 'Tamil Nadu';
    const isFree = data.isFree || data.benefitType === 'FREE TRAVEL';
    const priorityTier = isFree ? 1 : data.benefitType === 'HIGHLY SUBSIDIZED' ? 2 : data.benefitType === 'LOW-COST PASS' ? 3 : 4;

    const newScheme = await TransportScheme.create({
      ...data,
      id: schemeId,
      schemeId,
      isTamilNadu: isTN,
      isFree,
      priorityTier,
      isVerified: data.isVerified !== undefined ? data.isVerified : true,
      verificationStatus: data.isVerified ? 'VERIFIED' : 'UNDER_REVIEW',
      publicationStatus: data.publicationStatus || 'PUBLISHED',
      lastVerifiedAt: new Date(),
    });

    await createAuditRecord(req.user, 'CREATE_TRANSPORT_SCHEME', 'TransportScheme', schemeId, `Created scheme ${data.title}`);

    return res.status(201).json({ success: true, message: 'Transport scheme created successfully', scheme: newScheme });
  } catch (err) {
    console.error('Error in adminCreateScheme:', err);
    return res.status(500).json({ success: false, message: 'Server error creating scheme', error: err.message });
  }
};

// 12. PUT /api/admin/transport/schemes/:schemeId
exports.adminUpdateScheme = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const data = req.body;

    const scheme = await TransportScheme.findOneAndUpdate(
      { $or: [{ schemeId }, { id: schemeId }] },
      { ...data, updatedAt: new Date() },
      { new: true }
    );

    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    await createAuditRecord(req.user, 'UPDATE_TRANSPORT_SCHEME', 'TransportScheme', schemeId, `Updated scheme ${scheme.title}`);

    return res.json({ success: true, message: 'Scheme updated successfully', scheme });
  } catch (err) {
    console.error('Error in adminUpdateScheme:', err);
    return res.status(500).json({ success: false, message: 'Server error updating scheme', error: err.message });
  }
};

// 13. DELETE /api/admin/transport/schemes/:schemeId
exports.adminDeleteScheme = async (req, res) => {
  try {
    const { schemeId } = req.params;

    const scheme = await TransportScheme.findOneAndDelete({
      $or: [{ schemeId }, { id: schemeId }],
    });

    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    await createAuditRecord(req.user, 'DELETE_TRANSPORT_SCHEME', 'TransportScheme', schemeId, `Deleted scheme ${scheme.title}`);

    return res.json({ success: true, message: 'Scheme deleted successfully' });
  } catch (err) {
    console.error('Error in adminDeleteScheme:', err);
    return res.status(500).json({ success: false, message: 'Server error deleting scheme', error: err.message });
  }
};

// 14. PATCH /api/admin/transport/schemes/:schemeId/status
exports.adminUpdateSchemeStatus = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const { isVerified, verificationStatus, publicationStatus } = req.body;

    const update = { updatedAt: new Date() };
    if (isVerified !== undefined) {
      update.isVerified = isVerified;
      update.verificationStatus = isVerified ? 'VERIFIED' : 'UNDER_REVIEW';
    }
    if (verificationStatus) update.verificationStatus = verificationStatus;
    if (publicationStatus) update.publicationStatus = publicationStatus;

    const scheme = await TransportScheme.findOneAndUpdate(
      { $or: [{ schemeId }, { id: schemeId }] },
      update,
      { new: true }
    );

    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    return res.json({ success: true, message: 'Scheme status updated successfully', scheme });
  } catch (err) {
    console.error('Error in adminUpdateSchemeStatus:', err);
    return res.status(500).json({ success: false, message: 'Server error updating status', error: err.message });
  }
};

// 15. POST /api/admin/transport/import
exports.adminBulkImport = async (req, res) => {
  try {
    const { schemes } = req.body;
    if (!Array.isArray(schemes) || schemes.length === 0) {
      return res.status(400).json({ success: false, message: 'Valid array of scheme objects is required' });
    }

    let importedCount = 0;
    let duplicateCount = 0;
    const errors = [];

    for (let i = 0; i < schemes.length; i++) {
      const item = schemes[i];
      if (!item.title || !item.provider) {
        errors.push(`Row ${i + 1}: Missing title or provider`);
        continue;
      }

      // Duplicate detection
      const existing = await TransportScheme.findOne({
        title: item.title.trim(),
        provider: item.provider.trim(),
      });

      if (existing) {
        duplicateCount++;
        continue;
      }

      const uniqueId = `TR-IMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const isTN = item.state === 'Tamil Nadu';
      const isFree = item.isFree || item.benefitType === 'FREE TRAVEL';
      const priorityTier = isFree ? 1 : item.benefitType === 'HIGHLY SUBSIDIZED' ? 2 : 3;

      await TransportScheme.create({
        ...item,
        id: uniqueId,
        schemeId: uniqueId,
        isTamilNadu: isTN,
        isFree,
        priorityTier,
        isVerified: true,
        verificationStatus: 'VERIFIED',
        publicationStatus: 'PUBLISHED',
        lastVerifiedAt: new Date(),
      });
      importedCount++;
    }

    await createAuditRecord(
      req.user,
      'BULK_IMPORT_TRANSPORT_SCHEMES',
      'TransportScheme',
      'bulk',
      `Imported ${importedCount} schemes, skipped ${duplicateCount} duplicates`
    );

    return res.json({
      success: true,
      message: `Successfully imported ${importedCount} transport schemes. Skipped ${duplicateCount} duplicate records.`,
      importedCount,
      duplicateCount,
      errors: errors.slice(0, 5),
    });
  } catch (err) {
    console.error('Error in adminBulkImport:', err);
    return res.status(500).json({ success: false, message: 'Server error importing schemes', error: err.message });
  }
};

// 16. GET /api/admin/transport/applications
exports.adminGetApplications = async (req, res) => {
  try {
    const { status, page: reqPage = 1, limit: reqLimit = 15 } = req.query;
    const page = Math.max(1, parseInt(reqPage, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(reqLimit, 10) || 15));
    const skip = (page - 1) * limit;

    const query = {};
    if (status && status !== 'All') {
      query.$or = [{ applicationStatus: status }, { status }];
    }

    const total = await StudentTransportApplication.countDocuments(query);
    const applications = await StudentTransportApplication.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return res.json({
      success: true,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      applications,
    });
  } catch (err) {
    console.error('Error in adminGetApplications:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving applications', error: err.message });
  }
};

// 17. PATCH /api/admin/transport/applications/:applicationId/status
exports.adminUpdateApplicationStatus = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { status, applicationStatus, adminRemarks, requiredFollowup, validityPeriod } = req.body;

    const newStatus = applicationStatus || status;
    if (!newStatus) {
      return res.status(400).json({ success: false, message: 'New status is required' });
    }

    const application = await StudentTransportApplication.findOne({
      $or: [{ applicationId }, { id: applicationId }],
    });

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    application.applicationStatus = newStatus;
    application.status = newStatus;
    if (adminRemarks !== undefined) application.adminRemarks = adminRemarks;
    if (requiredFollowup !== undefined) application.requiredFollowup = requiredFollowup;
    if (validityPeriod) application.validityPeriod = validityPeriod;
    application.reviewedBy = req.user?.name || req.user?.email || 'Campus Transport Officer';
    application.reviewedAt = new Date();

    await application.save();

    await createAuditRecord(
      req.user,
      'UPDATE_TRANSPORT_APPLICATION_STATUS',
      'StudentTransportApplication',
      applicationId,
      `Updated application ${applicationId} status to ${newStatus}`
    );

    return res.json({
      success: true,
      message: `Travel pass application status updated to ${newStatus}`,
      application,
    });
  } catch (err) {
    console.error('Error in adminUpdateApplicationStatus:', err);
    return res.status(500).json({ success: false, message: 'Server error updating application status', error: err.message });
  }
};
