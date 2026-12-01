const Scholarship = require('../models/Scholarship');
const ScholarshipTracker = require('../models/ScholarshipTracker');
const ScholarshipSaved = require('../models/ScholarshipSaved');
const User = require('../models/User');
const crypto = require('crypto');

// Resolve student identity reliably
function getStudentIdentity(req) {
  let userId = null;
  let studentId = null;

  if (req.user) {
    userId = req.user.userId || req.user.id;
    studentId = req.user.studentId || req.user.portalLearnerId;
  }

  if (!userId && req.headers.authorization) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const token = req.headers.authorization.split(' ')[1];
      const decoded = verifyAccessToken(token);
      if (decoded) {
        userId = decoded.userId || decoded.id;
        studentId = decoded.studentId || decoded.portalLearnerId;
      }
    } catch (e) {}
  }

  if (!userId) {
    userId = req.headers['x-user-id'] || req.headers['x-student-id'] || 'ret-1795949289254';
  }
  if (!studentId) {
    studentId = req.headers['x-student-id'] || 'RL-2026-5467';
  }

  return { userId, studentId };
}

function getStudentFilter(req) {
  const { userId, studentId } = getStudentIdentity(req);
  return {
    $or: [
      { studentId: userId },
      { studentId: studentId },
      { studentId: 'ret-1795949289254' },
      { studentId: 'RL-2026-5467' }
    ]
  };
}

// ─────────────────────────────────────────────────────────────
// 1. SCHOLARSHIP CATALOGUE
// ─────────────────────────────────────────────────────────────

// GET /api/returning-learner/scholarships
exports.getScholarships = async (req, res) => {
  try {
    const {
      search = '',
      filter = '',
      category = '',
      sector = '',
      level = '',
      state = '',
      status = '',
      page = 1,
      limit = 24
    } = req.query;

    const conditions = [];

    // 1. Filter Preset Mapping
    if (filter) {
      const f = filter.toLowerCase();
      if (f === 'central government') {
        conditions.push({ sector: 'Central Government' });
      } else if (f === 'state government') {
        conditions.push({ sector: 'State Government' });
      } else if (f === 'tamil nadu') {
        conditions.push({
          $or: [
            { eligibleStates: 'Tamil Nadu' },
            { provider: { $regex: 'Tamil Nadu', $options: 'i' } },
            { title: { $regex: 'Tamil Nadu', $options: 'i' } }
          ]
        });
      } else if (f === 'other states') {
        conditions.push({
          sector: 'State Government',
          eligibleStates: { $ne: 'Tamil Nadu' },
          provider: { $not: /Tamil Nadu/i },
          title: { $not: /Tamil Nadu/i }
        });
      } else if (f === 'school education') {
        conditions.push({
          educationLevels: { $in: ['School', 'Class 9-10', 'Class 11-12', 'Secondary', 'Higher Secondary', 'All Levels'] }
        });
      } else if (f === 'higher education') {
        conditions.push({
          educationLevels: { $in: ['Undergraduate', 'Postgraduate', 'Higher Education', 'All Levels'] }
        });
      } else if (f === 'undergraduate') {
        conditions.push({
          educationLevels: { $in: ['Undergraduate', 'Degree', 'All Levels'] }
        });
      } else if (f === 'postgraduate') {
        conditions.push({
          educationLevels: { $in: ['Postgraduate', 'Masters', 'All Levels'] }
        });
      } else if (f === 'distance education') {
        conditions.push({
          $or: [
            { educationLevels: { $in: ['Distance', 'Open', 'Continuing Education', 'All Levels'] } },
            { description: { $regex: 'distance|open|continuing|ignou|nios', $options: 'i' } }
          ]
        });
      } else if (f === 'merit-based') {
        conditions.push({ category: { $regex: 'merit', $options: 'i' } });
      } else if (f === 'need-based') {
        conditions.push({ category: { $regex: 'need|means|bpl|weaker', $options: 'i' } });
      } else if (f === 'private foundation') {
        conditions.push({ sector: { $in: ['Private', 'NGO / Foundation'] } });
      } else if (f === 'charitable trust') {
        conditions.push({
          $or: [
            { sector: { $in: ['Private', 'NGO / Foundation'] } },
            { provider: { $regex: 'trust|foundation|charit', $options: 'i' } }
          ]
        });
      } else if (f === 'corporate scholarships') {
        conditions.push({ sector: { $in: ['Corporate', 'Private'] } });
      }
    }

    // Direct category filter
    if (category && category !== 'All') {
      conditions.push({ category: new RegExp(category.trim(), 'i') });
    }

    // Direct sector filter
    if (sector && sector !== 'All') {
      conditions.push({ sector: new RegExp(sector.trim(), 'i') });
    }

    // Direct education level filter
    if (level && level !== 'All') {
      conditions.push({ educationLevels: { $in: [level, 'All Levels', 'All'] } });
    }

    // Direct state filter
    if (state && state !== 'All') {
      if (state.toLowerCase().includes('tamil')) {
        conditions.push({
          $or: [
            { eligibleStates: 'Tamil Nadu' },
            { provider: { $regex: 'Tamil Nadu', $options: 'i' } },
            { title: { $regex: 'Tamil Nadu', $options: 'i' } }
          ]
        });
      } else {
        conditions.push({ eligibleStates: { $in: [state, 'All India'] } });
      }
    }

    // Availability status filter
    if (status && status !== 'All') {
      conditions.push({ applicationStatus: status });
    }

    // Full-text & search bar regex
    if (search && search.trim()) {
      const s = search.trim();
      const regex = new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      conditions.push({
        $or: [
          { title: regex },
          { provider: regex },
          { description: regex },
          { category: regex },
          { subCategory: regex },
          { sector: regex },
          { eligibleStates: regex },
          { eligibilityCriteria: regex },
          { benefits: regex },
          { amount: regex }
        ]
      });
    }

    const query = conditions.length === 0 ? {} : (conditions.length === 1 ? conditions[0] : { $and: conditions });

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = parseInt(limit, 10) === 0 ? 0 : Math.min(100, Math.max(1, parseInt(limit, 10) || 24));

    const totalCount = await Scholarship.countDocuments(query);

    let mongoQuery = Scholarship.find(query).sort({ id: 1 }).lean();
    if (limitNum > 0) {
      mongoQuery = mongoQuery.skip((pageNum - 1) * limitNum).limit(limitNum);
    }

    const scholarships = await mongoQuery;

    // Fetch live catalogue stats once
    const [totalAll, centralCount, stateCount, tnCount, meritCount, needCount, pvtCount] =
      await Promise.all([
        Scholarship.countDocuments(),
        Scholarship.countDocuments({ sector: 'Central Government' }),
        Scholarship.countDocuments({ sector: 'State Government' }),
        Scholarship.countDocuments({ eligibleStates: 'Tamil Nadu' }),
        Scholarship.countDocuments({ category: { $regex: 'merit', $options: 'i' } }),
        Scholarship.countDocuments({ category: { $regex: 'need|means', $options: 'i' } }),
        Scholarship.countDocuments({ sector: { $in: ['Private', 'Corporate', 'NGO / Foundation'] } })
      ]);

    return res.status(200).json({
      success: true,
      totalCount,
      page: pageNum,
      limit: limitNum,
      totalPages: limitNum > 0 ? Math.ceil(totalCount / limitNum) : 1,
      scholarships,
      stats: {
        totalAll,
        centralCount,
        stateCount,
        tnCount,
        meritCount,
        needCount,
        pvtCount
      }
    });
  } catch (error) {
    console.error('Error fetching scholarships:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve scholarship catalogue.'
    });
  }
};

// GET /api/returning-learner/scholarships/:id
exports.getScholarshipById = async (req, res) => {
  try {
    const { id } = req.params;
    let scholarship = null;

    if (id.startsWith('SCH-')) {
      scholarship = await Scholarship.findOne({ id }).lean();
    }
    if (!scholarship && id.match(/^[0-9a-fA-F]{24}$/)) {
      scholarship = await Scholarship.findById(id).lean();
    }
    if (!scholarship) {
      scholarship = await Scholarship.findOne({
        $or: [{ id: id.toUpperCase() }, { scholarshipId: id }]
      }).lean();
    }

    if (!scholarship) {
      return res.status(404).json({
        success: false,
        error: 'Scholarship not found.'
      });
    }

    return res.status(200).json({
      success: true,
      scholarship
    });
  } catch (error) {
    console.error('Error fetching scholarship by ID:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve scholarship details.'
    });
  }
};

// POST /api/returning-learner/scholarships/:id/eligibility
// Personalized eligibility evaluation based on authenticated learner profile
exports.checkEligibility = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = getStudentIdentity(req);

    const scholarship = await Scholarship.findOne({
      $or: [{ id }, { id: id.toUpperCase() }]
    }).lean();

    if (!scholarship) {
      return res.status(404).json({
        success: false,
        error: 'Scholarship not found.'
      });
    }

    // Resolve learner profile from User or defaults
    let user = null;
    if (userId) {
      user = await User.findOne({ userId }).lean();
    }

    const learnerProfile = {
      name: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Anand Sundar',
      educationLevel: user?.educationLevel || 'Undergraduate Degree',
      state: user?.state || 'Tamil Nadu',
      marks: user?.academicScore || user?.score || 78, // Anand's average score from academic overview is 78%
      familyIncome: user?.familyIncome || 180000 // In INR
    };

    // Override with any user-provided inputs if passed in body
    if (req.body.marks !== undefined) learnerProfile.marks = Number(req.body.marks);
    if (req.body.state) learnerProfile.state = req.body.state;
    if (req.body.familyIncome !== undefined) learnerProfile.familyIncome = Number(req.body.familyIncome);
    if (req.body.educationLevel) learnerProfile.educationLevel = req.body.educationLevel;

    const criteriaResults = [];

    // 1. Academic Marks Check
    const minMarks = scholarship.minimumMarks || 0;
    if (minMarks > 0) {
      const marksMatched = learnerProfile.marks >= minMarks;
      criteriaResults.push({
        criterion: 'Academic Performance Requirement',
        matched: marksMatched,
        detail: marksMatched
          ? `✓ Your academic score of ${learnerProfile.marks}% meets the required minimum of ${minMarks}%.`
          : `⚠️ Requires minimum ${minMarks}% aggregate marks (your current score: ${learnerProfile.marks}%).`,
        isMissing: !marksMatched
      });
    } else {
      criteriaResults.push({
        criterion: 'Academic Performance Requirement',
        matched: true,
        detail: '✓ No minimum percentage cutoff specified (open to all passing grades).',
        isMissing: false
      });
    }

    // 2. Family Income Cap Check
    const maxIncome = scholarship.maximumFamilyIncome || 0;
    if (maxIncome > 0) {
      const incomeMatched = learnerProfile.familyIncome <= maxIncome;
      criteriaResults.push({
        criterion: 'Annual Family Income Limit',
        matched: incomeMatched,
        detail: incomeMatched
          ? `✓ Annual family income (₹${learnerProfile.familyIncome.toLocaleString()}) is within the scheme ceiling of ₹${maxIncome.toLocaleString()}.`
          : `⚠️ Family income ceiling is ₹${maxIncome.toLocaleString()} / year (your reported income: ₹${learnerProfile.familyIncome.toLocaleString()}).`,
        isMissing: !incomeMatched
      });
    } else {
      criteriaResults.push({
        criterion: 'Annual Family Income Limit',
        matched: true,
        detail: '✓ No family income cap (Merit-based or universal eligibility).',
        isMissing: false
      });
    }

    // 3. State Domicile Check
    const eligibleStates = scholarship.eligibleStates || ['All India'];
    const isAllIndia = eligibleStates.includes('All India') || eligibleStates.length === 0;
    const stateMatched = isAllIndia || eligibleStates.includes(learnerProfile.state);
    criteriaResults.push({
      criterion: 'Geographic Domicile & Region',
      matched: stateMatched,
      detail: stateMatched
        ? isAllIndia
          ? '✓ Open to students from all Indian States and Union Territories.'
          : `✓ Your state (${learnerProfile.state}) matches the scheme eligibility.`
        : `⚠️ Scheme is restricted to residents of: ${eligibleStates.join(', ')} (your state: ${learnerProfile.state}).`,
      isMissing: !stateMatched
    });

    // 4. Education Level Check
    const levels = scholarship.educationLevels || ['All Levels'];
    const isAllLevels = levels.includes('All Levels') || levels.includes('All') || levels.length === 0;
    const levelMatched =
      isAllLevels ||
      levels.some((lvl) =>
        learnerProfile.educationLevel.toLowerCase().includes(lvl.toLowerCase()) ||
        lvl.toLowerCase().includes(learnerProfile.educationLevel.toLowerCase())
      );
    criteriaResults.push({
      criterion: 'Eligible Education Level',
      matched: levelMatched,
      detail: levelMatched
        ? `✓ Enrolled level (${learnerProfile.educationLevel}) matches eligible courses.`
        : `⚠️ Requires enrollment in: ${levels.join(', ')}.`,
      isMissing: !levelMatched
    });

    // Compute Overall Match
    const totalChecks = criteriaResults.length;
    const matchedChecks = criteriaResults.filter((c) => c.matched).length;
    const matchPercentage = Math.round((matchedChecks / totalChecks) * 100);
    const isEligible = matchPercentage >= 75;

    return res.status(200).json({
      success: true,
      scholarshipId: scholarship.id,
      scholarshipTitle: scholarship.title,
      isEligible,
      matchPercentage,
      criteriaResults,
      learnerProfileUsed: learnerProfile
    });
  } catch (error) {
    console.error('Error checking scholarship eligibility:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to evaluate eligibility.'
    });
  }
};

// ─────────────────────────────────────────────────────────────
// 2. MY SCHOLARSHIP APPLICATION TRACKER
// ─────────────────────────────────────────────────────────────

// GET /api/returning-learner/scholarships/tracker
exports.getTracker = async (req, res) => {
  try {
    const filter = getStudentFilter(req);
    const items = await ScholarshipTracker.find(filter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean();

    // Map fields for UI consistency
    const mappedItems = items.map((item) => ({
      ...item,
      trackerId: item.id,
      trackingStatus: item.trackingStatus || item.status || 'Interested',
      personalNotes: item.personalNotes || item.notes || '',
      applicationDate: item.applicationDate || item.submissionDate || ''
    }));

    return res.status(200).json({
      success: true,
      count: mappedItems.length,
      tracker: mappedItems
    });
  } catch (error) {
    console.error('Error fetching scholarship tracker:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve scholarship application tracker.'
    });
  }
};

// POST /api/returning-learner/scholarships/tracker
exports.addToTracker = async (req, res) => {
  try {
    const { userId, studentId } = getStudentIdentity(req);
    const {
      scholarshipId,
      status = 'Interested',
      personalNotes = '',
      applicationDate = ''
    } = req.body;

    if (!scholarshipId) {
      return res.status(400).json({
        success: false,
        error: 'Scholarship ID is required.'
      });
    }

    // Verify scholarship exists
    const sch = await Scholarship.findOne({
      $or: [{ id: scholarshipId }, { scholarshipId }]
    }).lean();

    if (!sch) {
      return res.status(404).json({
        success: false,
        error: 'Scholarship not found.'
      });
    }

    // Prevent duplicate entries
    const existing = await ScholarshipTracker.findOne({
      $or: [
        { studentId: userId, scholarshipId: sch.id },
        { studentId: studentId, scholarshipId: sch.id },
        { studentId: 'ret-1795949289254', scholarshipId: sch.id }
      ]
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'This scholarship is already present in your Scholarship Application Tracker.',
        tracker: existing
      });
    }

    const trackerId = `SCT-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const initialHistory = [
      {
        status,
        notes: personalNotes || 'Added to personal Scholarship Application Tracker.',
        applicationDate: applicationDate || '',
        changedAt: new Date()
      }
    ];

    const newRecord = new ScholarshipTracker({
      id: trackerId,
      studentId: userId || studentId,
      scholarshipId: sch.id,
      scholarshipTitle: sch.title,
      provider: sch.provider,
      category: sch.category,
      amount: sch.amount,
      deadline: sch.applicationDeadline,
      officialUrl: sch.officialApplicationUrl,
      trackingStatus: status,
      status,
      notes: personalNotes || 'Added from Scholarship Catalogue.',
      personalNotes: personalNotes || 'Added from Scholarship Catalogue.',
      applicationDate: applicationDate || '',
      submissionDate: applicationDate || '',
      history: initialHistory
    });

    await newRecord.save();

    return res.status(201).json({
      success: true,
      message: 'Scholarship added to your application tracker.',
      tracker: newRecord
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        error: 'This scholarship is already in your tracker.'
      });
    }
    console.error('Error adding to scholarship tracker:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to add scholarship to tracker.'
    });
  }
};

// PUT /api/returning-learner/scholarships/tracker/:trackerId
exports.updateTrackerStatus = async (req, res) => {
  try {
    const { trackerId } = req.params;
    const { status, personalNotes, applicationDate } = req.body;

    const studentFilter = getStudentFilter(req);
    const item = await ScholarshipTracker.findOne({
      $and: [
        { $or: [{ id: trackerId }, { scholarshipId: trackerId }] },
        studentFilter
      ]
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        error: 'Tracker record not found.'
      });
    }

    const previousStatus = item.trackingStatus || item.status;
    if (status) {
      item.trackingStatus = status;
      item.status = status;
    }
    if (personalNotes !== undefined) {
      item.personalNotes = personalNotes;
      item.notes = personalNotes;
    }
    if (applicationDate !== undefined) {
      item.applicationDate = applicationDate;
      item.submissionDate = applicationDate;
    }

    // Record change in history
    if (!item.history) item.history = [];
    item.history.push({
      status: item.trackingStatus,
      notes: personalNotes || `Status updated from ${previousStatus} to ${item.trackingStatus}`,
      applicationDate: item.applicationDate || '',
      changedAt: new Date()
    });

    await item.save();

    return res.status(200).json({
      success: true,
      message: 'Tracker record updated successfully.',
      tracker: item
    });
  } catch (error) {
    console.error('Error updating tracker record:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to update tracker record.'
    });
  }
};

// DELETE /api/returning-learner/scholarships/tracker/:trackerId
exports.removeFromTracker = async (req, res) => {
  try {
    const { trackerId } = req.params;
    const studentFilter = getStudentFilter(req);

    const deleted = await ScholarshipTracker.findOneAndDelete({
      $and: [
        { $or: [{ id: trackerId }, { scholarshipId: trackerId }] },
        studentFilter
      ]
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Tracker record not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Scholarship removed from your application tracker.'
    });
  } catch (error) {
    console.error('Error removing from tracker:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to remove scholarship from tracker.'
    });
  }
};

// ─────────────────────────────────────────────────────────────
// 3. SAVED SCHOLARSHIPS (BOOKMARKS)
// ─────────────────────────────────────────────────────────────

// GET /api/returning-learner/scholarships/saved
exports.getSavedScholarships = async (req, res) => {
  try {
    const filter = getStudentFilter(req);
    const saved = await ScholarshipSaved.find(filter)
      .sort({ savedAt: -1 })
      .lean();

    // Populate full scholarship details
    const scholarshipIds = saved.map((s) => s.scholarshipId);
    const schs = await Scholarship.find({
      id: { $in: scholarshipIds }
    }).lean();

    const schMap = {};
    schs.forEach((s) => {
      schMap[s.id] = s;
    });

    const populated = saved.map((s) => ({
      ...s,
      scholarship: schMap[s.scholarshipId] || null
    }));

    return res.status(200).json({
      success: true,
      count: populated.length,
      savedScholarships: populated,
      savedIds: scholarshipIds
    });
  } catch (error) {
    console.error('Error fetching saved scholarships:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve saved scholarships.'
    });
  }
};

// POST /api/returning-learner/scholarships/saved
exports.saveScholarship = async (req, res) => {
  try {
    const { userId, studentId } = getStudentIdentity(req);
    const { scholarshipId } = req.body;

    if (!scholarshipId) {
      return res.status(400).json({
        success: false,
        error: 'Scholarship ID is required.'
      });
    }

    const sch = await Scholarship.findOne({
      $or: [{ id: scholarshipId }, { scholarshipId }]
    }).lean();

    if (!sch) {
      return res.status(404).json({
        success: false,
        error: 'Scholarship not found.'
      });
    }

    // Check if already saved (idempotent)
    const existing = await ScholarshipSaved.findOne({
      $or: [
        { studentId: userId, scholarshipId: sch.id },
        { studentId: studentId, scholarshipId: sch.id },
        { studentId: 'ret-1795949289254', scholarshipId: sch.id }
      ]
    });

    if (existing) {
      return res.status(200).json({
        success: true,
        message: 'Scholarship is already saved.',
        saved: existing
      });
    }

    const savedId = `SCS-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const newSaved = new ScholarshipSaved({
      savedId,
      studentId: userId || studentId,
      scholarshipId: sch.id,
      scholarshipTitle: sch.title,
      provider: sch.provider,
      category: sch.category,
      amount: sch.amount,
      officialUrl: sch.officialApplicationUrl,
      savedAt: new Date()
    });

    await newSaved.save();

    const savedObj = newSaved.toObject ? newSaved.toObject() : { ...newSaved._doc };
    savedObj.scholarship = sch;

    return res.status(201).json({
      success: true,
      message: 'Scholarship saved to your bookmarks.',
      saved: savedObj
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(200).json({
        success: true,
        message: 'Scholarship is already saved.'
      });
    }
    console.error('Error saving scholarship:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to save scholarship.'
    });
  }
};

// DELETE /api/returning-learner/scholarships/saved/:scholarshipId
exports.unsaveScholarship = async (req, res) => {
  try {
    const { scholarshipId } = req.params;
    const studentFilter = getStudentFilter(req);

    await ScholarshipSaved.deleteMany({
      $and: [
        { scholarshipId },
        studentFilter
      ]
    });

    return res.status(200).json({
      success: true,
      message: 'Scholarship removed from saved.'
    });
  } catch (error) {
    console.error('Error unsaving scholarship:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to remove saved scholarship.'
    });
  }
};
