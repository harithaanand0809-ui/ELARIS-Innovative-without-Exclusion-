const FoodNutritionScheme = require('../models/FoodNutritionScheme');
const StudentFoodSupportRequest = require('../models/StudentFoodSupportRequest');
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

// 16 Standard Categories Metadata
const CATEGORY_METADATA = [
  { name: 'Government Food Assistance', icon: '🏛️', description: 'Public distribution and foodgrain security initiatives supported by civil supplies departments.' },
  { name: 'Free Meal Schemes', icon: '🍲', description: 'Zero-cost wholesome daily lunch and dinner programmes in civic canteens and welfare centres.' },
  { name: 'Subsidized Breakfast Programmes', icon: '🥞', description: 'Early morning hot breakfast initiatives providing energy and essential nutrients to learners.' },
  { name: 'Midday Meal Programmes', icon: '🍛', description: 'Centrally and state-sponsored nutritious hot midday meals across educational institutions.' },
  { name: 'Campus Meal Support', icon: '🏫', description: 'Institutional mess concessions and cafeteria fee reductions for enrolled scholars.' },
  { name: 'Hostel Food Assistance', icon: '🛏️', description: 'Hostel mess fee subsidies and boarding food allowances for resident students.' },
  { name: 'Food Coupons and Subsidies', icon: '🎟️', description: 'Direct digital food coupons, meal cards, and canteen vouchers for youth.' },
  { name: 'Student Nutrition Support', icon: '🥛', description: 'Targeted micronutrient, milk, egg, and vitamin fortification programmes for scholars.' },
  { name: 'Student Food Security Programmes', icon: '🛡️', description: 'Nationwide ration portability and campus food security safety nets.' },
  { name: 'Emergency Food Assistance', icon: '🚨', description: 'Rapid humanitarian food hampers and emergency meal packs during personal or climate crises.' },
  { name: 'NGO Food Assistance', icon: '🤝', description: 'Non-profit food distribution networks and community kitchen initiatives.' },
  { name: 'Private Foundation Food Support', icon: '🏢', description: 'Corporate social responsibility and philanthropic foundation nutrition grants.' },
  { name: 'State Government Food Schemes', icon: '🌾', description: 'State civil supplies, subsidized community kitchens, and student grain allotments.' },
  { name: 'Central Government Food Schemes', icon: '🇮🇳', description: 'Flagship central ministry food allocations, NFSA guidelines, and national nutrition missions.' },
  { name: 'Rural Student Nutrition Support', icon: '🚜', description: 'Rural panchayat meal hubs, millet baskets, and tribal residential nutrition assistance.' },
  { name: 'Economically Weaker Section Food Assistance', icon: '📉', description: 'Zero-fee mess waivers and priority dining subsidies for low-income BPL and EWS families.' }
];

// 1. GET /api/food-support/schemes
exports.getSchemes = async (req, res) => {
  try {
    const {
      search,
      category,
      providerType,
      coverageType,
      eligibility,
      state,
      district,
      status, // available, upcoming, closed, verified
      bookmarkedOnly,
      sortBy = 'recommended',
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
        { subCategory: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { benefits: { $regex: q, $options: 'i' } },
        { states: { $in: [new RegExp(q, 'i')] } },
      ];
    }

    // Category filter
    if (category && category !== 'All') {
      query.category = category;
    }

    // Provider Type filter
    if (providerType && providerType !== 'All') {
      query.providerType = providerType;
    }

    // Coverage Type filter
    if (coverageType && coverageType !== 'All') {
      query.coverageType = coverageType;
    }

    // Eligibility filter
    if (eligibility && eligibility !== 'All') {
      query.eligibleStudentGroups = { $in: [eligibility, 'All Enrolled Students'] };
    }

    // State filter
    if (state && state !== 'All') {
      query.states = { $in: ['All India', state] };
    }

    // District filter
    if (district && district !== 'All') {
      query.districts = { $in: [district] };
    }

    // Status filter
    const today = new Date().toISOString().split('T')[0];
    if (status === 'available') {
      query.applicationDeadline = { $gte: today };
    } else if (status === 'upcoming') {
      query.applicationOpenDate = { $gt: today };
    } else if (status === 'closed') {
      query.applicationDeadline = { $lt: today };
    } else if (status === 'verified') {
      query.isVerified = true;
    }

    // Bookmarked only
    if (bookmarkedOnly === 'true' || bookmarkedOnly === true) {
      query.bookmarks = studentId;
    }

    // Sorting
    let sort = {};
    if (sortBy === 'recent') {
      sort = { createdAt: -1 };
    } else if (sortBy === 'verified') {
      sort = { lastVerifiedAt: -1 };
    } else if (sortBy === 'alphabetical') {
      sort = { title: 1 };
    } else if (sortBy === 'deadline') {
      sort = { applicationDeadline: 1 };
    } else if (sortBy === 'financial') {
      sort = { financialValue: -1 };
    } else {
      // recommended
      sort = { isVerified: -1, financialValue: -1, createdAt: -1 };
    }

    const total = await FoodNutritionScheme.countDocuments(query);
    const schemes = await FoodNutritionScheme.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean();

    // Map bookmark status and match ribbon for current student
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
      page,
      totalPages,
      hasMore,
      limit,
      schemes: enhancedSchemes,
    });
  } catch (err) {
    console.error('Error in getSchemes:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving schemes', error: err.message });
  }
};

// 2. GET /api/food-support/schemes/:schemeId
exports.getSchemeById = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const studentId = getStudentId(req);

    const scheme = await FoodNutritionScheme.findOne({
      $or: [{ schemeId }, { id: schemeId }],
    }).lean();

    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Food & Nutrition scheme not found' });
    }

    scheme.isBookmarked = Array.isArray(scheme.bookmarks) && scheme.bookmarks.includes(studentId);

    return res.json({ success: true, scheme });
  } catch (err) {
    console.error('Error in getSchemeById:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving scheme', error: err.message });
  }
};

// 3. GET /api/food-support/categories
exports.getCategories = async (req, res) => {
  try {
    const totalSchemes = await FoodNutritionScheme.countDocuments({ publicationStatus: { $ne: 'ARCHIVED' } });

    const rawCounts = await FoodNutritionScheme.aggregate([
      { $match: { publicationStatus: { $ne: 'ARCHIVED' } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const countMap = {};
    rawCounts.forEach((r) => {
      if (r._id) countMap[r._id] = r.count;
    });

    const categories = CATEGORY_METADATA.map((cat) => ({
      name: cat.name,
      icon: cat.icon,
      description: cat.description,
      count: countMap[cat.name] || 0,
    }));

    const providerTypesRaw = await FoodNutritionScheme.aggregate([
      { $match: { publicationStatus: { $ne: 'ARCHIVED' } } },
      { $group: { _id: '$providerType', count: { $sum: 1 } } },
    ]);

    const coverageTypesRaw = await FoodNutritionScheme.aggregate([
      { $match: { publicationStatus: { $ne: 'ARCHIVED' } } },
      { $group: { _id: '$coverageType', count: { $sum: 1 } } },
    ]);

    return res.json({
      success: true,
      totalSchemes,
      categories,
      providerTypes: providerTypesRaw.map((p) => ({ name: p._id, count: p.count })),
      coverageTypes: coverageTypesRaw.map((c) => ({ name: c._id, count: c.count })),
    });
  } catch (err) {
    console.error('Error in getCategories:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving categories', error: err.message });
  }
};

// 4. GET /api/food-support/recommended
exports.getRecommendedSchemes = async (req, res) => {
  try {
    const studentId = getStudentId(req);

    // Fetch student profile & BPL records
    const [profile, bplRecord] = await Promise.all([
      StudentProfile.findOne({ studentId }).lean(),
      BplRecord.findOne({ studentId }).lean(),
    ]);

    const studentState = profile?.state || 'Tamil Nadu';
    const studentDistrict = profile?.district || 'Chennai';
    const isBplVerified = bplRecord?.status === 'VERIFIED' || bplRecord?.isVerified === true;

    // Search query matching profile
    const query = {
      publicationStatus: 'PUBLISHED',
      $or: [
        { states: { $in: ['All India', studentState] } },
        { districts: { $in: [studentDistrict] } },
      ],
    };

    if (isBplVerified) {
      query.$or.push({ eligibleStudentGroups: { $in: ['BPL Students', 'Economically Weaker Sections'] } });
    }

    const schemes = await FoodNutritionScheme.find(query)
      .sort({ isVerified: -1, financialValue: -1 })
      .limit(10)
      .lean();

    const recommended = schemes.map((s) => {
      let matchLabel = '🎯 Eligible Based on Available Information';
      let matchScore = 95;

      if (s.states && s.states.includes(studentState)) {
        matchScore += 5;
      }
      if (isBplVerified && s.eligibleStudentGroups?.includes('BPL Students')) {
        matchLabel = '🎯 Verified BPL Scholar Priority Match';
        matchScore += 10;
      } else if (!isBplVerified && s.category === 'Economically Weaker Section Food Assistance') {
        matchLabel = 'ℹ️ Potentially Eligible – Further Verification Required';
        matchScore = 70;
      }

      return {
        ...s,
        matchLabel,
        matchScore: Math.min(100, matchScore),
        isBookmarked: Array.isArray(s.bookmarks) && s.bookmarks.includes(studentId),
      };
    });

    return res.json({
      success: true,
      studentProfile: {
        department: profile?.department || 'Computer Science & Engineering',
        year: profile?.academicYear || 'Third Year',
        state: studentState,
        district: studentDistrict,
        isBplVerified,
      },
      recommended,
    });
  } catch (err) {
    console.error('Error in getRecommendedSchemes:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving recommendations', error: err.message });
  }
};

// 5. POST /api/food-support/schemes/:schemeId/bookmark
exports.toggleBookmark = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const studentId = getStudentId(req);

    const scheme = await FoodNutritionScheme.findOne({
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
      message: bookmarked ? 'Scheme saved to your Welfare Tracker' : 'Scheme removed from Welfare Tracker',
    });
  } catch (err) {
    console.error('Error in toggleBookmark:', err);
    return res.status(500).json({ success: false, message: 'Server error updating bookmark', error: err.message });
  }
};

// 6. POST /api/student/food-support/requests
exports.submitSupportRequest = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const {
      schemeId,
      requestDescription,
      notes,
      supportType = 'Free Meal Support',
      urgencyLevel = 'Normal',
      contactPhone = '',
      supportingDocuments = [],
    } = req.body;

    if (!schemeId) {
      return res.status(400).json({ success: false, message: 'Scheme ID is required' });
    }

    if (!requestDescription || !requestDescription.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide request requirements and details' });
    }

    // Lookup scheme
    const scheme = await FoodNutritionScheme.findOne({
      $or: [{ schemeId }, { id: schemeId }],
    }).lean();

    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Selected Food & Nutrition Scheme not found' });
    }

    // Student profile info
    const profile = await StudentProfile.findOne({ studentId }).lean();

    const timestamp = Date.now();
    const requestId = `FOOD-REQ-${timestamp}-${Math.floor(Math.random() * 1000)}`;

    const newRequest = await StudentFoodSupportRequest.create({
      id: requestId,
      requestId,
      studentId,
      studentName: profile?.name || req.user?.name || 'Student Scholar',
      studentEmail: profile?.email || req.user?.email || '',
      studentDepartment: profile?.department || 'Engineering',
      studentYear: profile?.academicYear || 'Third Year',
      schemeId: scheme.schemeId,
      schemeTitle: scheme.title,
      provider: scheme.provider,
      category: scheme.category,
      requestDescription: requestDescription.trim(),
      notes: notes || '',
      supportType,
      urgencyLevel,
      contactPhone: contactPhone.trim(),
      supportingDocuments: Array.isArray(supportingDocuments) ? supportingDocuments : [],
      requestStatus: 'Submitted',
      status: 'Submitted',
      submittedAt: new Date(),
    });

    await createAuditRecord(
      req.user,
      'SUBMIT_FOOD_SUPPORT_REQUEST',
      'StudentFoodSupportRequest',
      requestId,
      `Student ${studentId} submitted food support request for ${scheme.title}`
    );

    return res.status(201).json({
      success: true,
      message: 'Official Food & Nutrition Support Request submitted successfully. Campus welfare officers have been notified.',
      request: newRequest,
    });
  } catch (err) {
    console.error('Error in submitSupportRequest:', err);
    return res.status(500).json({ success: false, message: 'Server error submitting request', error: err.message });
  }
};

// 7. GET /api/student/food-support/requests
exports.getStudentSupportRequests = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const requests = await StudentFoodSupportRequest.find({ studentId })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ success: true, count: requests.length, requests });
  } catch (err) {
    console.error('Error in getStudentSupportRequests:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving requests', error: err.message });
  }
};

// 8. GET /api/student/food-support/requests/:requestId
exports.getStudentSupportRequestById = async (req, res) => {
  try {
    const { requestId } = req.params;
    const studentId = getStudentId(req);

    const request = await StudentFoodSupportRequest.findOne({
      $or: [{ requestId }, { id: requestId }],
      studentId,
    }).lean();

    if (!request) {
      return res.status(404).json({ success: false, message: 'Food support request not found' });
    }

    return res.json({ success: true, request });
  } catch (err) {
    console.error('Error in getStudentSupportRequestById:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving request', error: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// ADMIN CONTROLLERS
// ─────────────────────────────────────────────────────────────

// 9. GET /api/admin/food-support/analytics
exports.adminGetAnalytics = async (req, res) => {
  try {
    const [totalSchemes, verifiedSchemes, activeRequests, approvedRequests, categoryCounts] = await Promise.all([
      FoodNutritionScheme.countDocuments({ publicationStatus: { $ne: 'ARCHIVED' } }),
      FoodNutritionScheme.countDocuments({ isVerified: true, publicationStatus: { $ne: 'ARCHIVED' } }),
      StudentFoodSupportRequest.countDocuments({ requestStatus: { $in: ['Submitted', 'Under Review'] } }),
      StudentFoodSupportRequest.countDocuments({ requestStatus: 'Approved' }),
      FoodNutritionScheme.aggregate([
        { $match: { publicationStatus: { $ne: 'ARCHIVED' } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    return res.json({
      success: true,
      analytics: {
        totalSchemes,
        verifiedSchemes,
        activeRequests,
        approvedRequests,
        categoryBreakdown: categoryCounts.map((c) => ({ category: c._id, count: c.count })),
      },
    });
  } catch (err) {
    console.error('Error in adminGetAnalytics:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving analytics', error: err.message });
  }
};

// 10. GET /api/admin/food-support/schemes
exports.adminGetSchemes = async (req, res) => {
  try {
    const { search, category, providerType, isVerified, page: reqPage = 1, limit: reqLimit = 15 } = req.query;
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
        { description: { $regex: q, $options: 'i' } },
      ];
    }
    if (category && category !== 'All') {
      query.category = category;
    }
    if (providerType && providerType !== 'All') {
      query.providerType = providerType;
    }
    if (isVerified !== undefined && isVerified !== '') {
      query.isVerified = isVerified === 'true' || isVerified === true;
    }

    const total = await FoodNutritionScheme.countDocuments(query);
    const schemes = await FoodNutritionScheme.find(query)
      .sort({ createdAt: -1 })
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

// 11. POST /api/admin/food-support/schemes
exports.adminCreateScheme = async (req, res) => {
  try {
    const data = req.body;
    if (!data.title || !data.provider || !data.category || !data.description) {
      return res.status(400).json({ success: false, message: 'Title, Provider, Category, and Description are required' });
    }

    const pad = Math.floor(1000 + Math.random() * 9000);
    const schemeId = `FOOD-SCHEME-ADM-${Date.now().toString().slice(-4)}${pad}`;

    const newScheme = await FoodNutritionScheme.create({
      ...data,
      id: schemeId,
      schemeId,
      isVerified: data.isVerified !== undefined ? data.isVerified : true,
      verificationStatus: data.isVerified ? 'VERIFIED' : 'UNDER_REVIEW',
      publicationStatus: data.publicationStatus || 'PUBLISHED',
      lastVerifiedAt: new Date(),
    });

    await createAuditRecord(req.user, 'CREATE_FOOD_SCHEME', 'FoodNutritionScheme', schemeId, `Created scheme ${data.title}`);

    return res.status(201).json({ success: true, message: 'Scheme created successfully', scheme: newScheme });
  } catch (err) {
    console.error('Error in adminCreateScheme:', err);
    return res.status(500).json({ success: false, message: 'Server error creating scheme', error: err.message });
  }
};

// 12. PUT /api/admin/food-support/schemes/:schemeId
exports.adminUpdateScheme = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const data = req.body;

    const scheme = await FoodNutritionScheme.findOneAndUpdate(
      { $or: [{ schemeId }, { id: schemeId }] },
      { ...data, updatedAt: new Date() },
      { new: true }
    );

    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    await createAuditRecord(req.user, 'UPDATE_FOOD_SCHEME', 'FoodNutritionScheme', schemeId, `Updated scheme ${scheme.title}`);

    return res.json({ success: true, message: 'Scheme updated successfully', scheme });
  } catch (err) {
    console.error('Error in adminUpdateScheme:', err);
    return res.status(500).json({ success: false, message: 'Server error updating scheme', error: err.message });
  }
};

// 13. DELETE /api/admin/food-support/schemes/:schemeId
exports.adminDeleteScheme = async (req, res) => {
  try {
    const { schemeId } = req.params;

    const scheme = await FoodNutritionScheme.findOneAndDelete({
      $or: [{ schemeId }, { id: schemeId }],
    });

    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    await createAuditRecord(req.user, 'DELETE_FOOD_SCHEME', 'FoodNutritionScheme', schemeId, `Deleted scheme ${scheme.title}`);

    return res.json({ success: true, message: 'Scheme deleted successfully' });
  } catch (err) {
    console.error('Error in adminDeleteScheme:', err);
    return res.status(500).json({ success: false, message: 'Server error deleting scheme', error: err.message });
  }
};

// 14. PATCH /api/admin/food-support/schemes/:schemeId/status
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

    const scheme = await FoodNutritionScheme.findOneAndUpdate(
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

// 15. POST /api/admin/food-support/import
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
      const existing = await FoodNutritionScheme.findOne({
        title: item.title.trim(),
        provider: item.provider.trim(),
      });

      if (existing) {
        duplicateCount++;
        continue;
      }

      const uniqueId = `FOOD-IMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      await FoodNutritionScheme.create({
        ...item,
        id: uniqueId,
        schemeId: uniqueId,
        isVerified: true,
        verificationStatus: 'VERIFIED',
        publicationStatus: 'PUBLISHED',
        lastVerifiedAt: new Date(),
      });
      importedCount++;
    }

    await createAuditRecord(
      req.user,
      'BULK_IMPORT_FOOD_SCHEMES',
      'FoodNutritionScheme',
      'bulk',
      `Imported ${importedCount} schemes, skipped ${duplicateCount} duplicates`
    );

    return res.json({
      success: true,
      message: `Successfully imported ${importedCount} schemes. Skipped ${duplicateCount} duplicate records.`,
      importedCount,
      duplicateCount,
      errors: errors.slice(0, 5),
    });
  } catch (err) {
    console.error('Error in adminBulkImport:', err);
    return res.status(500).json({ success: false, message: 'Server error importing schemes', error: err.message });
  }
};

// 16. GET /api/admin/food-support/requests
exports.adminGetSupportRequests = async (req, res) => {
  try {
    const { status, urgencyLevel, page: reqPage = 1, limit: reqLimit = 15 } = req.query;
    const page = Math.max(1, parseInt(reqPage, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(reqLimit, 10) || 15));
    const skip = (page - 1) * limit;

    const query = {};
    if (status && status !== 'All') {
      query.$or = [{ requestStatus: status }, { status }];
    }
    if (urgencyLevel && urgencyLevel !== 'All') {
      query.urgencyLevel = urgencyLevel;
    }

    const total = await StudentFoodSupportRequest.countDocuments(query);
    const requests = await StudentFoodSupportRequest.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return res.json({
      success: true,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      requests,
    });
  } catch (err) {
    console.error('Error in adminGetSupportRequests:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving requests', error: err.message });
  }
};

// 17. PATCH /api/admin/food-support/requests/:requestId/status
exports.adminUpdateSupportRequestStatus = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { status, requestStatus, adminRemarks, requiredFollowup } = req.body;

    const newStatus = requestStatus || status;
    if (!newStatus) {
      return res.status(400).json({ success: false, message: 'New status is required' });
    }

    const request = await StudentFoodSupportRequest.findOne({
      $or: [{ requestId }, { id: requestId }],
    });

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }

    request.requestStatus = newStatus;
    request.status = newStatus;
    if (adminRemarks !== undefined) request.adminRemarks = adminRemarks;
    if (requiredFollowup !== undefined) request.requiredFollowup = requiredFollowup;
    request.reviewedBy = req.user?.name || req.user?.email || 'Campus Welfare Administrator';
    request.reviewedAt = new Date();

    await request.save();

    await createAuditRecord(
      req.user,
      'UPDATE_FOOD_SUPPORT_REQUEST_STATUS',
      'StudentFoodSupportRequest',
      requestId,
      `Updated request ${requestId} status to ${newStatus}`
    );

    return res.json({
      success: true,
      message: `Request status updated to ${newStatus}`,
      request,
    });
  } catch (err) {
    console.error('Error in adminUpdateSupportRequestStatus:', err);
    return res.status(500).json({ success: false, message: 'Server error updating request', error: err.message });
  }
};
