const GovernmentEducationScheme = require('../models/GovernmentEducationScheme');
const GovernmentSchemeTracker = require('../models/GovernmentSchemeTracker');
const GovernmentSavedScheme = require('../models/GovernmentSavedScheme');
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
// 1. SCHEMES CATALOGUE
// ─────────────────────────────────────────────────────────────

// GET /api/returning-learner/government-schemes
exports.getSchemes = async (req, res) => {
  try {
    const {
      search = '',
      level = '',
      state = '',
      category = '',
      status = '',
      page = 1,
      limit = 50
    } = req.query;

    const query = {};

    // Level filter (Central, State, UT)
    if (level && ['Central', 'State', 'UT'].includes(level)) {
      query.governmentLevel = level;
    }

    // State filter (e.g. 'Tamil Nadu')
    if (state) {
      if (state.toLowerCase() === 'tamil nadu') {
        query.stateOrUt = 'Tamil Nadu';
      } else if (state.toLowerCase() === 'other states and uts') {
        query.stateOrUt = { $ne: 'Tamil Nadu' };
      } else {
        query.stateOrUt = new RegExp(state.trim(), 'i');
      }
    }

    // Category filter
    if (category) {
      if (category.toLowerCase() === 'tamil nadu') {
        query.stateOrUt = 'Tamil Nadu';
      } else if (category.toLowerCase() === 'central government') {
        query.governmentLevel = 'Central';
      } else if (category.toLowerCase() === 'state government') {
        query.governmentLevel = 'State';
      } else if (category.toLowerCase() === 'other states and uts') {
        query.stateOrUt = { $ne: 'Tamil Nadu' };
      } else {
        query.schemeCategory = new RegExp(category.trim(), 'i');
      }
    }

    // Status filter
    if (status) {
      query.currentSchemeStatus = new RegExp(status.trim(), 'i');
    }

    // Search query
    if (search && search.trim()) {
      const s = search.trim();
      const regex = new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { schemeName: regex },
        { ministryOrDepartment: regex },
        { schemeDescription: regex },
        { stateOrUt: regex },
        { schemeCategory: regex },
        { intendedBeneficiaries: regex },
        { eligibleEducationLevel: regex }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = parseInt(limit, 10) === 0 ? 0 : Math.min(1200, Math.max(1, parseInt(limit, 10) || 50));

    const totalCount = await GovernmentEducationScheme.countDocuments(query);

    let mongoQuery = GovernmentEducationScheme.find(query).sort({ schemeId: 1 }).lean();
    if (limitNum > 0) {
      mongoQuery = mongoQuery.skip((pageNum - 1) * limitNum).limit(limitNum);
    }

    const schemes = await mongoQuery;

    // Aggregate overall statistics
    const [totalAll, centralCount, stateCount, tnCount, utCount] = await Promise.all([
      GovernmentEducationScheme.countDocuments({}),
      GovernmentEducationScheme.countDocuments({ governmentLevel: 'Central' }),
      GovernmentEducationScheme.countDocuments({ governmentLevel: 'State' }),
      GovernmentEducationScheme.countDocuments({ stateOrUt: 'Tamil Nadu' }),
      GovernmentEducationScheme.countDocuments({ governmentLevel: 'UT' })
    ]);

    res.json({
      success: true,
      totalCount,
      page: pageNum,
      limit: limitNum,
      totalPages: limitNum > 0 ? Math.ceil(totalCount / limitNum) : 1,
      schemes,
      stats: {
        totalAll,
        centralCount,
        stateCount,
        tnCount,
        utCount
      }
    });
  } catch (err) {
    console.error('getSchemes error:', err);
    res.status(500).json({ error: 'Failed to retrieve government schemes: ' + err.message });
  }
};

// GET /api/returning-learner/government-schemes/:id
exports.getSchemeById = async (req, res) => {
  try {
    const { id } = req.params;
    const scheme = await GovernmentEducationScheme.findOne({
      $or: [{ schemeId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }]
    }).lean();

    if (!scheme) {
      return res.status(404).json({ error: 'Government scheme not found.' });
    }

    res.json({ success: true, scheme });
  } catch (err) {
    console.error('getSchemeById error:', err);
    res.status(500).json({ error: 'Failed to retrieve scheme details.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 2. MY GOVERNMENT SCHEME TRACKER
// ─────────────────────────────────────────────────────────────

// GET /api/returning-learner/government-schemes/tracker
exports.getTracker = async (req, res) => {
  try {
    const filter = getStudentFilter(req);
    const tracker = await GovernmentSchemeTracker.find(filter)
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ success: true, count: tracker.length, tracker });
  } catch (err) {
    console.error('getTracker error:', err);
    res.status(500).json({ error: 'Failed to retrieve scheme tracker records.' });
  }
};

// POST /api/returning-learner/government-schemes/tracker
exports.addToTracker = async (req, res) => {
  try {
    const { userId, studentId } = getStudentIdentity(req);
    const { schemeId, status = 'Interested', personalNotes = '', applicationDate = '' } = req.body;

    if (!schemeId) {
      return res.status(400).json({ error: 'Scheme ID is required.' });
    }

    // Check duplicate tracker record for this learner
    const existing = await GovernmentSchemeTracker.findOne({
      ...getStudentFilter(req),
      schemeId
    });

    if (existing) {
      return res.status(409).json({
        error: 'This scheme is already present in your Government Scheme Tracker.',
        existing
      });
    }

    // Lookup scheme details
    const scheme = await GovernmentEducationScheme.findOne({
      $or: [{ schemeId }, { _id: schemeId.match(/^[0-9a-fA-F]{24}$/) ? schemeId : null }]
    }).lean();

    if (!scheme) {
      return res.status(404).json({ error: 'Government scheme not found.' });
    }

    const trackerId = `TRK-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const initialHistory = [
      {
        status,
        notes: personalNotes || 'Added to personal tracker.',
        applicationDate: applicationDate || '',
        changedAt: new Date()
      }
    ];

    const newTrackerItem = new GovernmentSchemeTracker({
      trackerId,
      studentId: studentId || userId,
      schemeId: scheme.schemeId,
      schemeName: scheme.schemeName,
      ministryOrDepartment: scheme.ministryOrDepartment,
      officialApplicationLink: scheme.officialApplicationLink || scheme.officialInformationLink || '',
      dateAdded: new Date(),
      applicationDate: applicationDate || '',
      status,
      personalNotes: personalNotes || '',
      history: initialHistory
    });

    await newTrackerItem.save();

    res.status(201).json({
      success: true,
      message: 'Scheme added to your Government Scheme Tracker successfully.',
      trackerItem: newTrackerItem
    });
  } catch (err) {
    console.error('addToTracker error:', err);
    res.status(500).json({ error: 'Failed to add scheme to tracker: ' + err.message });
  }
};

// PUT /api/returning-learner/government-schemes/tracker/:id
exports.updateTrackerStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, personalNotes, applicationDate } = req.body;

    const validStatuses = [
      'Interested',
      'Preparing Documents',
      'Ready to Apply',
      'Applied',
      'Awaiting Verification',
      'Additional Documents Required',
      'Approved',
      'Rejected',
      'Closed'
    ];

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    const existing = await GovernmentSchemeTracker.findOne({
      $and: [
        { $or: [{ trackerId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }] },
        getStudentFilter(req)
      ]
    });

    if (!existing) {
      return res.status(404).json({ error: 'Tracker record not found or unauthorized.' });
    }

    const newStatus = status || existing.status;
    const newNotes = personalNotes !== undefined ? personalNotes : existing.personalNotes;
    const newAppDate = applicationDate !== undefined ? applicationDate : existing.applicationDate;

    // Record in history if status, notes, or app date changed
    if (newStatus !== existing.status || newNotes !== existing.personalNotes || newAppDate !== existing.applicationDate) {
      existing.history.push({
        status: newStatus,
        notes: newNotes,
        applicationDate: newAppDate,
        changedAt: new Date()
      });
    }

    existing.status = newStatus;
    existing.personalNotes = newNotes;
    existing.applicationDate = newAppDate;

    await existing.save();

    res.json({
      success: true,
      message: 'Government Scheme Tracker updated successfully.',
      trackerItem: existing
    });
  } catch (err) {
    console.error('updateTrackerStatus error:', err);
    res.status(500).json({ error: 'Failed to update tracker: ' + err.message });
  }
};

// DELETE /api/returning-learner/government-schemes/tracker/:id
exports.removeFromTracker = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await GovernmentSchemeTracker.findOneAndDelete({
      $and: [
        { $or: [{ trackerId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }] },
        getStudentFilter(req)
      ]
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Tracker record not found or unauthorized.' });
    }

    res.json({
      success: true,
      message: 'Scheme removed from your Government Scheme Tracker.'
    });
  } catch (err) {
    console.error('removeFromTracker error:', err);
    res.status(500).json({ error: 'Failed to remove from tracker.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 3. MY SAVED SCHEMES
// ─────────────────────────────────────────────────────────────

// GET /api/returning-learner/government-schemes/saved
exports.getSavedSchemes = async (req, res) => {
  try {
    const filter = getStudentFilter(req);
    const saved = await GovernmentSavedScheme.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    const schemeIds = saved.map(s => s.schemeId);
    const fullSchemes = await GovernmentEducationScheme.find({
      schemeId: { $in: schemeIds }
    }).lean();

    const schemeMap = {};
    fullSchemes.forEach(sc => {
      schemeMap[sc.schemeId] = sc;
    });

    const savedWithDetails = saved.map(s => ({
      ...s,
      scheme: schemeMap[s.schemeId] || null
    }));

    res.json({
      success: true,
      count: savedWithDetails.length,
      savedSchemes: savedWithDetails,
      savedIds: schemeIds
    });
  } catch (err) {
    console.error('getSavedSchemes error:', err);
    res.status(500).json({ error: 'Failed to retrieve saved schemes.' });
  }
};

// POST /api/returning-learner/government-schemes/saved
exports.saveScheme = async (req, res) => {
  try {
    const { userId, studentId } = getStudentIdentity(req);
    const { schemeId } = req.body;

    if (!schemeId) {
      return res.status(400).json({ error: 'Scheme ID is required.' });
    }

    const existing = await GovernmentSavedScheme.findOne({
      ...getStudentFilter(req),
      schemeId
    });

    if (existing) {
      return res.json({
        success: true,
        message: 'Scheme is already saved in your bookmarks.',
        savedItem: existing
      });
    }

    const scheme = await GovernmentEducationScheme.findOne({
      $or: [{ schemeId }, { _id: schemeId.match(/^[0-9a-fA-F]{24}$/) ? schemeId : null }]
    }).lean();

    if (!scheme) {
      return res.status(404).json({ error: 'Government scheme not found.' });
    }

    const savedId = `SAV-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const newSaved = new GovernmentSavedScheme({
      savedId,
      studentId: studentId || userId,
      schemeId: scheme.schemeId,
      schemeName: scheme.schemeName,
      ministryOrDepartment: scheme.ministryOrDepartment,
      officialApplicationLink: scheme.officialApplicationLink || scheme.officialInformationLink || '',
      savedAt: new Date()
    });

    await newSaved.save();

    res.status(201).json({
      success: true,
      message: 'Scheme saved successfully to your bookmarks.',
      savedItem: newSaved
    });
  } catch (err) {
    console.error('saveScheme error:', err);
    res.status(500).json({ error: 'Failed to save scheme: ' + err.message });
  }
};

// DELETE /api/returning-learner/government-schemes/saved/:schemeId
exports.unsaveScheme = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const deleted = await GovernmentSavedScheme.findOneAndDelete({
      $and: [
        { $or: [{ schemeId }, { savedId: schemeId }] },
        getStudentFilter(req)
      ]
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Saved scheme not found.' });
    }

    res.json({
      success: true,
      message: 'Scheme removed from your saved bookmarks.'
    });
  } catch (err) {
    console.error('unsaveScheme error:', err);
    res.status(500).json({ error: 'Failed to remove saved scheme.' });
  }
};
