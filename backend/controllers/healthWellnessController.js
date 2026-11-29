const HealthWellnessScheme = require('../models/HealthWellnessScheme');
const StudentWelfareRequest = require('../models/StudentWelfareRequest');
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

// 1. GET /api/health-wellness/schemes
exports.getSchemes = async (req, res) => {
  try {
    const {
      search,
      category,
      sector,
      coverageType,
      state,
      freeOnly,
      cashlessOnly,
      financialOnly,
      emergencyOnly,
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

    // Sector filter
    if (sector && sector !== 'All') {
      query.sector = sector;
    }

    // Coverage Type filter
    if (coverageType && coverageType !== 'All') {
      query.coverageType = coverageType;
    }

    // State filter
    if (state && state !== 'All') {
      query.$or = query.$or || [];
      query.states = { $in: ['All India', state] };
    }

    // Quick boolean filters
    if (freeOnly === 'true' || freeOnly === true) {
      query.coverageType = 'Free Healthcare';
    }
    if (cashlessOnly === 'true' || cashlessOnly === true) {
      query.coverageType = 'Cashless Treatment';
    }
    if (financialOnly === 'true' || financialOnly === true) {
      query.financialValue = { $gt: 50000 };
    }
    if (emergencyOnly === 'true' || emergencyOnly === true) {
      query.$or = [
        { category: 'State and District-Level Schemes', subCategory: /Emergency/i },
        { title: /Emergency|Trauma|Crisis|108/i },
      ];
    }
    if (bookmarkedOnly === 'true' || bookmarkedOnly === true) {
      query.bookmarks = studentId;
    }

    // Sorting
    let sortObj = { isVerified: -1, financialValue: -1, createdAt: -1 };
    if (sortBy === 'assistance') {
      sortObj = { financialValue: -1 };
    } else if (sortBy === 'alpha') {
      sortObj = { title: 1 };
    } else if (sortBy === 'recent') {
      sortObj = { createdAt: -1 };
    } else if (sortBy === 'verified') {
      sortObj = { lastVerifiedAt: -1, isVerified: -1 };
    } else if (sortBy === 'deadline') {
      sortObj = { applicationDeadline: 1 };
    }

    const [totalCount, schemes] = await Promise.all([
      HealthWellnessScheme.countDocuments(query),
      HealthWellnessScheme.find(query).sort(sortObj).skip(skip).limit(limit),
    ]);

    const totalPages = Math.ceil(totalCount / limit) || 1;

    res.json({
      success: true,
      schemes,
      totalCount,
      total: totalCount,
      page,
      totalPages,
      limit,
      hasMore: page < totalPages,
    });
  } catch (err) {
    console.error('[HealthWellnessController] getSchemes error:', err);
    res.status(500).json({ error: 'Failed to fetch health and wellness schemes.' });
  }
};

// 2. GET /api/health-wellness/schemes/:schemeId
exports.getSchemeById = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const scheme = await HealthWellnessScheme.findOne({
      $or: [{ id: schemeId }, { schemeId }],
    });
    if (!scheme) {
      return res.status(404).json({ error: 'Health & Wellness scheme not found.' });
    }
    res.json({ success: true, scheme });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch scheme details.' });
  }
};

// 3. GET /api/health-wellness/recommended
exports.getRecommendedSchemes = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const profile = await StudentProfile.findOne({ studentId });
    const bpl = await BplRecord.findOne({ studentId });

    const studentDept = profile?.department || 'Computer Science';
    const studentYear = profile?.academicYear || 'First Year';
    const studentState = 'Tamil Nadu';
    const studentIncome = bpl?.annualIncome || 120000;
    const isBpl = bpl && (bpl.status === 'approved' || bpl.annualIncome <= 200000);

    const candidates = await HealthWellnessScheme.find({
      publicationStatus: 'PUBLISHED',
      $or: [
        { states: { $in: ['All India', studentState] } },
        { eligibleStudentGroups: { $in: ['All Students', 'BPL Students', 'Female Students'] } },
      ],
    })
      .sort({ financialValue: -1, isVerified: -1 })
      .limit(36);

    const recommended = candidates.map((sch) => {
      const schObj = sch.toObject();
      const reasons = [];
      let isEligible = true;

      if (sch.states?.includes('All India') || sch.states?.includes(studentState)) {
        reasons.push(`Accessible to ${studentState} residents & campus students`);
      }

      if (sch.eligibleStudentGroups?.includes('All Students')) {
        reasons.push('Open to all registered university & college students');
      }

      if (sch.eligibleStudentGroups?.includes('BPL Students')) {
        if (isBpl) {
          reasons.push('Matches your verified Below-Poverty-Line (BPL) scholarship welfare status');
        } else if (sch.maximumFamilyIncome && studentIncome <= sch.maximumFamilyIncome) {
          reasons.push(`Family income under ₹${sch.maximumFamilyIncome.toLocaleString('en-IN')}/yr`);
        }
      }

      if (sch.maximumFamilyIncome && sch.maximumFamilyIncome > 0) {
        if (studentIncome > sch.maximumFamilyIncome) {
          isEligible = false;
        }
      }

      let matchLabel = 'Potentially Eligible – Further Verification Required';
      let matchType = 'POTENTIAL';

      if (isEligible && reasons.length >= 2) {
        matchLabel = 'Eligible Based on Available Information';
        matchType = 'ELIGIBLE';
      } else if (!isEligible) {
        matchLabel = 'Not Matching Current Criteria';
        matchType = 'NOT_MATCHING';
      }

      schObj.matchLabel = matchLabel;
      schObj.matchType = matchType;
      schObj.matchReasons = reasons;
      return schObj;
    });

    res.json({
      success: true,
      recommended,
      studentProfile: {
        department: studentDept,
        academicYear: studentYear,
        state: studentState,
        annualIncome: studentIncome,
        isBpl,
      },
    });
  } catch (err) {
    console.error('[HealthWellnessController] getRecommendedSchemes error:', err);
    res.status(500).json({ error: 'Failed to fetch recommended health schemes.' });
  }
};

// 4. GET /api/health-wellness/categories
exports.getCategories = async (req, res) => {
  try {
    const [categories, sectors, coverageTypes, totalCount] = await Promise.all([
      HealthWellnessScheme.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      HealthWellnessScheme.aggregate([
        { $group: { _id: '$sector', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      HealthWellnessScheme.aggregate([
        { $group: { _id: '$coverageType', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      HealthWellnessScheme.countDocuments({ publicationStatus: { $ne: 'ARCHIVED' } }),
    ]);

    res.json({
      success: true,
      totalCount,
      categories: categories.map((c) => ({ name: c._id || 'General', count: c.count })),
      sectors: sectors.map((s) => ({ name: s._id || 'Other', count: s.count })),
      coverageTypes: coverageTypes.map((t) => ({ name: t._id || 'Other', count: t.count })),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories.' });
  }
};

// 5. POST /api/health-wellness/schemes/:schemeId/bookmark
exports.toggleBookmark = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { schemeId } = req.params;
    const scheme = await HealthWellnessScheme.findOne({
      $or: [{ id: schemeId }, { schemeId }],
    });
    if (!scheme) return res.status(404).json({ error: 'Scheme not found.' });

    scheme.bookmarks = scheme.bookmarks || [];
    const isBookmarked = scheme.bookmarks.includes(studentId);
    if (isBookmarked) {
      scheme.bookmarks = scheme.bookmarks.filter((id) => id !== studentId);
    } else {
      scheme.bookmarks.push(studentId);
    }
    await scheme.save();

    res.json({ success: true, bookmarked: !isBookmarked, scheme });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle bookmark.' });
  }
};

// 6. POST /api/student/welfare-requests
exports.submitWelfareRequest = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const profile = await StudentProfile.findOne({ studentId });

    const {
      schemeId,
      schemeTitle,
      provider,
      category = 'Student Healthcare',
      requestDescription,
      notes = '',
      supportType = 'Medical Assistance',
      urgencyLevel = 'Normal',
      supportingDocuments = [],
      contactPhone = '',
    } = req.body;

    if (!schemeId || !requestDescription) {
      return res.status(400).json({ error: 'Scheme ID and request description are required.' });
    }

    const id = `WELFARE-${Date.now()}`;
    const request = await StudentWelfareRequest.create({
      id,
      requestId: id,
      studentId,
      studentName: profile?.name || 'Student Applicant',
      studentEmail: profile?.email || '',
      studentDepartment: profile?.department || 'Engineering',
      studentYear: profile?.academicYear || 'First Year',
      schemeId,
      schemeTitle: schemeTitle || 'Health & Wellness Scheme',
      provider: provider || 'Government / Welfare Health Authority',
      category,
      requestDescription,
      notes,
      supportType,
      urgencyLevel,
      supportingDocuments,
      contactPhone: contactPhone || profile?.phone || '',
      requestStatus: 'Submitted',
      status: 'Submitted',
      submittedAt: new Date(),
    });

    res.json({
      success: true,
      message: 'Your official Health & Welfare support request has been submitted successfully!',
      request,
    });
  } catch (err) {
    console.error('submitWelfareRequest error:', err);
    res.status(500).json({ error: 'Failed to submit welfare request.' });
  }
};

// 7. GET /api/student/welfare-requests
exports.getStudentWelfareRequests = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const requests = await StudentWelfareRequest.find({ studentId }).sort({ submittedAt: -1 });
    res.json({ success: true, requests });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch student welfare requests.' });
  }
};

// 8. GET /api/student/welfare-requests/:requestId
exports.getStudentWelfareRequestById = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { requestId } = req.params;
    const request = await StudentWelfareRequest.findOne({
      $or: [{ id: requestId }, { requestId }],
      studentId,
    });
    if (!request) return res.status(404).json({ error: 'Welfare request not found.' });
    res.json({ success: true, request });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch welfare request.' });
  }
};

// ==========================================
// ADMIN CONTROLLERS
// ==========================================

// 9. GET /api/admin/health-wellness/analytics
exports.adminGetAnalytics = async (req, res) => {
  try {
    const [
      totalSchemes,
      verifiedSchemes,
      openSchemes,
      totalRequests,
      pendingRequests,
      approvedRequests,
      sectorBreakdown,
      categoryBreakdown,
    ] = await Promise.all([
      HealthWellnessScheme.countDocuments(),
      HealthWellnessScheme.countDocuments({ isVerified: true }),
      HealthWellnessScheme.countDocuments({ publicationStatus: 'PUBLISHED' }),
      StudentWelfareRequest.countDocuments(),
      StudentWelfareRequest.countDocuments({ requestStatus: { $in: ['Submitted', 'Under Review'] } }),
      StudentWelfareRequest.countDocuments({ requestStatus: 'Approved' }),
      HealthWellnessScheme.aggregate([
        { $group: { _id: '$sector', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      HealthWellnessScheme.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    res.json({
      success: true,
      analytics: {
        totalSchemes,
        verifiedSchemes,
        openSchemes,
        totalRequests,
        pendingRequests,
        approvedRequests,
        sectors: sectorBreakdown.map((s) => ({ name: s._id || 'Other', count: s.count })),
        categories: categoryBreakdown.map((c) => ({ name: c._id || 'General', count: c.count })),
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch analytics.' });
  }
};

// 10. GET /api/admin/health-wellness/schemes
exports.adminGetSchemes = async (req, res) => {
  try {
    const { search, category, sector, isVerified, page = 1, limit = 50 } = req.query;
    const filter = {};

    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { provider: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
      ];
    }
    if (category && category !== 'All') filter.category = category;
    if (sector && sector !== 'All') filter.sector = sector;
    if (isVerified !== undefined && isVerified !== '') {
      filter.isVerified = isVerified === 'true' || isVerified === true;
    }

    const pageNum = parseInt(page, 10) || 1;
    const pageSize = parseInt(limit, 10) || 50;

    const [total, schemes] = await Promise.all([
      HealthWellnessScheme.countDocuments(filter),
      HealthWellnessScheme.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * pageSize)
        .limit(pageSize),
    ]);

    res.json({
      success: true,
      schemes,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch schemes for admin.' });
  }
};

// 11. POST /api/admin/health-wellness/schemes
exports.adminCreateScheme = async (req, res) => {
  try {
    const data = req.body;
    const id = `HW-${Date.now()}`;
    const scheme = await HealthWellnessScheme.create({
      id,
      schemeId: id,
      ...data,
      isVerified: true,
      verificationStatus: 'VERIFIED',
      publicationStatus: data.publicationStatus || 'PUBLISHED',
      lastVerifiedAt: new Date(),
    });

    await createAuditRecord(req.adminUser, 'HEALTH_SCHEME_CREATED', 'HealthWellnessScheme', scheme.id, `Created: ${scheme.title}`);
    res.json({ success: true, message: 'Scheme published successfully.', scheme });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create scheme.' });
  }
};

// 12. PUT /api/admin/health-wellness/schemes/:schemeId
exports.adminUpdateScheme = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const scheme = await HealthWellnessScheme.findOneAndUpdate(
      { $or: [{ id: schemeId }, { schemeId }] },
      { ...req.body, lastVerifiedAt: new Date() },
      { new: true }
    );
    if (!scheme) return res.status(404).json({ error: 'Scheme not found.' });

    await createAuditRecord(req.adminUser, 'HEALTH_SCHEME_UPDATED', 'HealthWellnessScheme', schemeId, `Updated: ${scheme.title}`);
    res.json({ success: true, message: 'Scheme updated.', scheme });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update scheme.' });
  }
};

// 13. DELETE /api/admin/health-wellness/schemes/:schemeId
exports.adminDeleteScheme = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const scheme = await HealthWellnessScheme.findOneAndDelete({
      $or: [{ id: schemeId }, { schemeId }],
    });
    if (!scheme) return res.status(404).json({ error: 'Scheme not found.' });

    await createAuditRecord(req.adminUser, 'HEALTH_SCHEME_DELETED', 'HealthWellnessScheme', schemeId, `Deleted: ${scheme.title}`);
    res.json({ success: true, message: 'Scheme deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete scheme.' });
  }
};

// 14. PATCH /api/admin/health-wellness/schemes/:schemeId/status
exports.adminUpdateSchemeStatus = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const { isVerified, verificationStatus, publicationStatus } = req.body;

    const scheme = await HealthWellnessScheme.findOne({
      $or: [{ id: schemeId }, { schemeId }],
    });
    if (!scheme) return res.status(404).json({ error: 'Scheme not found.' });

    if (isVerified !== undefined) {
      scheme.isVerified = isVerified;
      scheme.verificationStatus = isVerified ? 'VERIFIED' : 'UNDER_REVIEW';
    }
    if (verificationStatus) scheme.verificationStatus = verificationStatus;
    if (publicationStatus) scheme.publicationStatus = publicationStatus;
    scheme.lastVerifiedAt = new Date();
    await scheme.save();

    await createAuditRecord(req.adminUser, 'HEALTH_SCHEME_STATUS_UPDATED', 'HealthWellnessScheme', schemeId, `Status updated for: ${scheme.title}`);
    res.json({ success: true, message: 'Scheme status updated.', scheme });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update scheme status.' });
  }
};

// 15. POST /api/admin/health-wellness/import
exports.adminBulkImport = async (req, res) => {
  try {
    const { schemes: rawItems } = req.body;
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return res.status(400).json({ error: 'Please provide a valid array of health schemes.' });
    }

    let importedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors = [];

    for (let i = 0; i < rawItems.length; i++) {
      const item = rawItems[i];
      if (!item.title || !item.provider) {
        skippedCount++;
        errors.push(`Row ${i + 1}: Missing title or provider.`);
        continue;
      }

      const existing = await HealthWellnessScheme.findOne({
        title: item.title.trim(),
        provider: item.provider.trim(),
      });

      const parsedVal = item.financialValue || (parseInt(String(item.financialAssistance || '').replace(/[^\d]/g, ''), 10) || 10000);

      const schemeData = {
        title: item.title.trim(),
        provider: item.provider.trim(),
        category: item.category || 'Student Healthcare',
        subCategory: item.subCategory || 'College Healthcare Support',
        sector: item.sector || 'State Government',
        coverageType: item.coverageType || 'Free Healthcare',
        description: item.description || `Official health and wellness scheme provided by ${item.provider}.`,
        benefits: item.benefits || 'Free medical evaluation and treatment support.',
        financialAssistance: item.financialAssistance || 'Free Healthcare',
        financialValue: parsedVal,
        eligibilityCriteria: Array.isArray(item.eligibilityCriteria) ? item.eligibilityCriteria : ['Enrolled student in recognized institution'],
        eligibleStudentGroups: Array.isArray(item.eligibleStudentGroups) ? item.eligibleStudentGroups : ['All Students'],
        departments: Array.isArray(item.departments) ? item.departments : ['All Departments'],
        academicYears: Array.isArray(item.academicYears) ? item.academicYears : ['All Years'],
        states: Array.isArray(item.states) ? item.states : ['All India', 'Tamil Nadu'],
        requiredDocuments: Array.isArray(item.requiredDocuments) ? item.requiredDocuments : ['Student ID Card', 'Aadhaar Card'],
        officialApplicationUrl: item.officialApplicationUrl || item.officialUrl || 'https://nha.gov.in',
        officialSourceUrl: item.officialSourceUrl || item.officialApplicationUrl || 'https://nha.gov.in',
        emergencyContact: item.emergencyContact || '108 / 104',
        isVerified: true,
        verificationStatus: 'VERIFIED',
        publicationStatus: 'PUBLISHED',
        lastVerifiedAt: new Date(),
      };

      if (existing) {
        Object.assign(existing, schemeData);
        await existing.save();
        updatedCount++;
      } else {
        const id = `HW-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        await HealthWellnessScheme.create({
          id,
          schemeId: id,
          ...schemeData,
        });
        importedCount++;
      }
    }

    await createAuditRecord(
      req.adminUser,
      'HEALTH_SCHEMES_BULK_IMPORTED',
      'HealthWellnessScheme',
      `bulk-${Date.now()}`,
      `Imported ${importedCount} new schemes, updated ${updatedCount}, skipped ${skippedCount}`
    );

    res.json({
      success: true,
      message: `Bulk import completed! ${importedCount} new schemes added, ${updatedCount} updated.`,
      importedCount,
      updatedCount,
      skippedCount,
      errors: errors.slice(0, 5),
    });
  } catch (err) {
    console.error('adminBulkImport error:', err);
    res.status(500).json({ error: 'Failed to process bulk import.' });
  }
};

// 16. GET /api/admin/welfare-requests
exports.adminGetWelfareRequests = async (req, res) => {
  try {
    const { status, urgencyLevel, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.requestStatus = status;
    if (urgencyLevel && urgencyLevel !== 'All') filter.urgencyLevel = urgencyLevel;

    const pageNum = parseInt(page, 10) || 1;
    const pageSize = parseInt(limit, 10) || 50;

    const [total, requests] = await Promise.all([
      StudentWelfareRequest.countDocuments(filter),
      StudentWelfareRequest.find(filter)
        .sort({ submittedAt: -1 })
        .skip((pageNum - 1) * pageSize)
        .limit(pageSize),
    ]);

    res.json({
      success: true,
      requests,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch welfare requests.' });
  }
};

// 17. PATCH /api/admin/welfare-requests/:requestId/status
exports.adminUpdateWelfareRequestStatus = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { status, requestStatus, adminRemarks, requiredFollowup } = req.body;

    const request = await StudentWelfareRequest.findOne({
      $or: [{ id: requestId }, { requestId }],
    });
    if (!request) return res.status(404).json({ error: 'Welfare request not found.' });

    const finalStatus = requestStatus || status;
    if (finalStatus) {
      request.requestStatus = finalStatus;
      request.status = finalStatus;
    }
    if (adminRemarks !== undefined) request.adminRemarks = adminRemarks;
    if (requiredFollowup !== undefined) request.requiredFollowup = requiredFollowup;
    request.reviewedBy = req.adminUser?.userId || 'Admin Welfare Officer';
    request.reviewedAt = new Date();
    await request.save();

    await createAuditRecord(
      req.adminUser,
      'WELFARE_REQUEST_STATUS_UPDATED',
      'StudentWelfareRequest',
      requestId,
      `Welfare request status updated to: ${finalStatus}`
    );

    res.json({ success: true, message: `Request status updated to ${finalStatus}.`, request });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update welfare request status.' });
  }
};
