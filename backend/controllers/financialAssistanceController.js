const FinancialAssistanceOpportunity = require('../models/FinancialAssistanceOpportunity');
const FinancialAssistanceTracker = require('../models/FinancialAssistanceTracker');
const FinancialAssistanceSaved = require('../models/FinancialAssistanceSaved');
const crypto = require('crypto');

// Resolve student identity reliably from JWT, headers, or default returning learner ID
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
// 1. OPPORTUNITIES CATALOGUE
// ─────────────────────────────────────────────────────────────

// GET /api/returning-learner/financial-assistance
exports.getOpportunities = async (req, res) => {
  try {
    const {
      search = '',
      providerType = '',
      category = '',
      level = '',
      isLoan = '',
      state = '',
      status = '',
      page = 1,
      limit = 24
    } = req.query;

    const query = {};

    // Filter by provider type or category presets
    if (providerType) {
      const ptLower = providerType.toLowerCase();
      if (ptLower.includes('government')) {
        query.providerType = { $in: ['Central Government', 'State Government'] };
      } else if (ptLower.includes('bank') || ptLower.includes('loan')) {
        query.providerType = { $in: ['Public Sector Bank', 'Private Sector Bank'] };
      } else if (ptLower.includes('charit') || ptLower.includes('trust')) {
        query.providerType = 'Charitable Trust';
      } else if (ptLower.includes('csr') || ptLower.includes('corporate')) {
        query.providerType = 'Corporate CSR';
      } else if (ptLower.includes('institution') || ptLower.includes('college') || ptLower.includes('university')) {
        query.providerType = 'Higher Education Institution';
      } else if (ptLower.includes('ngo')) {
        query.providerType = 'NGO';
      } else {
        query.providerType = new RegExp(providerType.trim(), 'i');
      }
    }

    // Filter by assistance category
    if (category) {
      const catLower = category.toLowerCase();
      if (catLower.includes('loan')) {
        query.assistanceCategory = 'Education Loans';
      } else if (catLower.includes('concession')) {
        query.assistanceCategory = 'Fee Concessions';
      } else if (catLower.includes('reimburse')) {
        query.assistanceCategory = 'Fee Reimbursement';
      } else if (catLower.includes('grant')) {
        query.assistanceCategory = 'Educational Grants';
      } else if (catLower.includes('subsidy')) {
        query.assistanceCategory = 'Interest Subsidy';
      } else if (catLower.includes('emergency') || catLower.includes('hardship')) {
        query.assistanceCategory = 'Emergency Assistance';
      } else if (catLower.includes('charit')) {
        query.assistanceCategory = 'Charitable Support';
      } else if (catLower.includes('csr')) {
        query.assistanceCategory = 'CSR Funding';
      } else if (catLower.includes('institution')) {
        query.assistanceCategory = 'Institutional Financial Aid';
      } else if (catLower.includes('break') || catLower.includes('recovery') || catLower.includes('restart')) {
        query.assistanceCategory = 'Break Recovery Aid';
      } else {
        query.assistanceCategory = new RegExp(category.trim(), 'i');
      }
    }

    // Filter by loan vs grant
    if (isLoan !== '') {
      query.isLoan = isLoan === 'true' || isLoan === true;
    }

    // Filter by education level
    if (level) {
      query.eligibleEducationLevel = new RegExp(level.trim(), 'i');
    }

    // Filter by state or region
    if (state) {
      query.stateOrRegion = new RegExp(state.trim(), 'i');
    }

    // Filter by availability status
    if (status) {
      query.currentAvailabilityStatus = new RegExp(status.trim(), 'i');
    }

    // Full-text & regex search
    if (search && search.trim()) {
      const s = search.trim();
      const regex = new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { assistanceName: regex },
        { providerName: regex },
        { description: regex },
        { assistanceCategory: regex },
        { providerType: regex },
        { financialBenefit: regex },
        { eligibleEducationLevel: regex },
        { intendedBeneficiaries: regex }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = parseInt(limit, 10) === 0 ? 0 : Math.min(100, Math.max(1, parseInt(limit, 10) || 24));

    const totalCount = await FinancialAssistanceOpportunity.countDocuments(query);

    let mongoQuery = FinancialAssistanceOpportunity.find(query).sort({ assistanceId: 1 }).lean();
    if (limitNum > 0) {
      mongoQuery = mongoQuery.skip((pageNum - 1) * limitNum).limit(limitNum);
    }

    const opportunities = await mongoQuery;

    // Calculate overall stats once
    const [totalAll, loansCount, grantsCount, govCount, banksCount, instCount, trustsCount, csrCount] =
      await Promise.all([
        FinancialAssistanceOpportunity.countDocuments(),
        FinancialAssistanceOpportunity.countDocuments({ isLoan: true }),
        FinancialAssistanceOpportunity.countDocuments({ isLoan: false }),
        FinancialAssistanceOpportunity.countDocuments({
          providerType: { $in: ['Central Government', 'State Government'] }
        }),
        FinancialAssistanceOpportunity.countDocuments({
          providerType: { $in: ['Public Sector Bank', 'Private Sector Bank'] }
        }),
        FinancialAssistanceOpportunity.countDocuments({
          providerType: 'Higher Education Institution'
        }),
        FinancialAssistanceOpportunity.countDocuments({
          providerType: 'Charitable Trust'
        }),
        FinancialAssistanceOpportunity.countDocuments({
          providerType: 'Corporate CSR'
        })
      ]);

    return res.status(200).json({
      success: true,
      totalCount,
      page: pageNum,
      limit: limitNum,
      totalPages: limitNum > 0 ? Math.ceil(totalCount / limitNum) : 1,
      opportunities,
      stats: {
        totalAll,
        loansCount,
        grantsCount,
        govCount,
        banksCount,
        instCount,
        trustsCount,
        csrCount
      }
    });
  } catch (error) {
    console.error('Error fetching financial assistance opportunities:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve financial assistance catalogue.'
    });
  }
};

// GET /api/returning-learner/financial-assistance/:id
exports.getOpportunityById = async (req, res) => {
  try {
    const { id } = req.params;
    let opportunity = null;

    if (id.startsWith('FA-')) {
      opportunity = await FinancialAssistanceOpportunity.findOne({ assistanceId: id }).lean();
    }
    if (!opportunity && id.match(/^[0-9a-fA-F]{24}$/)) {
      opportunity = await FinancialAssistanceOpportunity.findById(id).lean();
    }
    if (!opportunity) {
      opportunity = await FinancialAssistanceOpportunity.findOne({ assistanceId: id.toUpperCase() }).lean();
    }

    if (!opportunity) {
      return res.status(404).json({
        success: false,
        error: 'Financial assistance opportunity not found.'
      });
    }

    return res.status(200).json({
      success: true,
      opportunity
    });
  } catch (error) {
    console.error('Error fetching opportunity by ID:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve opportunity details.'
    });
  }
};

// ─────────────────────────────────────────────────────────────
// 2. MY FINANCIAL SUPPORT TRACKER
// ─────────────────────────────────────────────────────────────

// GET /api/returning-learner/financial-assistance/tracker
exports.getTracker = async (req, res) => {
  try {
    const filter = getStudentFilter(req);
    const items = await FinancialAssistanceTracker.find(filter)
      .sort({ updatedAt: -1, dateAdded: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: items.length,
      tracker: items
    });
  } catch (error) {
    console.error('Error fetching financial assistance tracker:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve financial support tracker.'
    });
  }
};

// POST /api/returning-learner/financial-assistance/tracker
exports.addToTracker = async (req, res) => {
  try {
    const { userId, studentId } = getStudentIdentity(req);
    const {
      assistanceId,
      status = 'Interested',
      personalNotes = '',
      applicationDate = ''
    } = req.body;

    if (!assistanceId) {
      return res.status(400).json({
        success: false,
        error: 'Assistance ID is required.'
      });
    }

    // Check if opportunity exists
    const opp = await FinancialAssistanceOpportunity.findOne({ assistanceId }).lean();
    if (!opp) {
      return res.status(404).json({
        success: false,
        error: 'Financial assistance opportunity not found.'
      });
    }

    // Check for existing tracker record (duplicate prevention)
    const existing = await FinancialAssistanceTracker.findOne({
      $or: [
        { studentId: userId, assistanceId },
        { studentId: studentId, assistanceId },
        { studentId: 'ret-1795949289254', assistanceId }
      ]
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'This opportunity is already present in your Financial Support Tracker.',
        tracker: existing
      });
    }

    const trackerId = `FAT-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const initialHistory = [
      {
        status,
        notes: personalNotes || 'Added to personal Financial Support Tracker.',
        applicationDate: applicationDate || '',
        changedAt: new Date()
      }
    ];

    const newRecord = new FinancialAssistanceTracker({
      trackerId,
      studentId: userId || studentId,
      assistanceId: opp.assistanceId,
      assistanceName: opp.assistanceName,
      providerName: opp.providerName,
      assistanceCategory: opp.assistanceCategory,
      isLoan: opp.isLoan,
      officialApplicationLink: opp.officialApplicationLink,
      dateAdded: new Date(),
      applicationDate: applicationDate || '',
      status,
      personalNotes: personalNotes || 'Added from Financial Assistance Catalogue.',
      history: initialHistory
    });

    await newRecord.save();

    return res.status(201).json({
      success: true,
      message: 'Financial assistance opportunity added to your tracker.',
      tracker: newRecord
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        error: 'This opportunity is already in your tracker.'
      });
    }
    console.error('Error adding to financial assistance tracker:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to add opportunity to tracker.'
    });
  }
};

// PUT /api/returning-learner/financial-assistance/tracker/:trackerId
exports.updateTrackerStatus = async (req, res) => {
  try {
    const { trackerId } = req.params;
    const { status, personalNotes, applicationDate } = req.body;

    const filter = getStudentFilter(req);
    const item = await FinancialAssistanceTracker.findOne({
      trackerId,
      ...filter
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        error: 'Tracker record not found.'
      });
    }

    const previousStatus = item.status;
    if (status) item.status = status;
    if (personalNotes !== undefined) item.personalNotes = personalNotes;
    if (applicationDate !== undefined) item.applicationDate = applicationDate;

    // Record change in history
    item.history.push({
      status: item.status,
      notes: personalNotes || `Status updated from ${previousStatus} to ${item.status}`,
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

// DELETE /api/returning-learner/financial-assistance/tracker/:trackerId
exports.removeFromTracker = async (req, res) => {
  try {
    const { trackerId } = req.params;
    const filter = getStudentFilter(req);

    const deleted = await FinancialAssistanceTracker.findOneAndDelete({
      trackerId,
      ...filter
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Tracker record not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Opportunity removed from your Financial Support Tracker.'
    });
  } catch (error) {
    console.error('Error removing from tracker:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to remove opportunity from tracker.'
    });
  }
};

// ─────────────────────────────────────────────────────────────
// 3. SAVED FINANCIAL ASSISTANCE (BOOKMARKS)
// ─────────────────────────────────────────────────────────────

// GET /api/returning-learner/financial-assistance/saved
exports.getSavedOpportunities = async (req, res) => {
  try {
    const filter = getStudentFilter(req);
    const saved = await FinancialAssistanceSaved.find(filter)
      .sort({ savedAt: -1 })
      .lean();

    // Populate full opportunity details
    const assistanceIds = saved.map((s) => s.assistanceId);
    const opps = await FinancialAssistanceOpportunity.find({
      assistanceId: { $in: assistanceIds }
    }).lean();

    const oppMap = {};
    opps.forEach((o) => {
      oppMap[o.assistanceId] = o;
    });

    const populated = saved.map((s) => ({
      ...s,
      opportunity: oppMap[s.assistanceId] || null
    }));

    return res.status(200).json({
      success: true,
      count: populated.length,
      savedOpportunities: populated,
      savedIds: assistanceIds
    });
  } catch (error) {
    console.error('Error fetching saved opportunities:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve saved financial assistance.'
    });
  }
};

// POST /api/returning-learner/financial-assistance/saved
exports.saveOpportunity = async (req, res) => {
  try {
    const { userId, studentId } = getStudentIdentity(req);
    const { assistanceId } = req.body;

    if (!assistanceId) {
      return res.status(400).json({
        success: false,
        error: 'Assistance ID is required.'
      });
    }

    const opp = await FinancialAssistanceOpportunity.findOne({ assistanceId }).lean();
    if (!opp) {
      return res.status(404).json({
        success: false,
        error: 'Opportunity not found.'
      });
    }

    // Check if already saved (idempotent)
    const existing = await FinancialAssistanceSaved.findOne({
      $or: [
        { studentId: userId, assistanceId },
        { studentId: studentId, assistanceId },
        { studentId: 'ret-1795949289254', assistanceId }
      ]
    });

    if (existing) {
      return res.status(200).json({
        success: true,
        message: 'Opportunity is already saved.',
        saved: existing
      });
    }

    const savedId = `FAS-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const newSaved = new FinancialAssistanceSaved({
      savedId,
      studentId: userId || studentId,
      assistanceId: opp.assistanceId,
      assistanceName: opp.assistanceName,
      providerName: opp.providerName,
      assistanceCategory: opp.assistanceCategory,
      isLoan: opp.isLoan,
      officialApplicationLink: opp.officialApplicationLink,
      savedAt: new Date()
    });

    await newSaved.save();

    return res.status(201).json({
      success: true,
      message: 'Opportunity saved successfully.',
      saved: newSaved
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(200).json({
        success: true,
        message: 'Opportunity is already saved.'
      });
    }
    console.error('Error saving opportunity:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to save opportunity.'
    });
  }
};

// DELETE /api/returning-learner/financial-assistance/saved/:assistanceId
exports.unsaveOpportunity = async (req, res) => {
  try {
    const { assistanceId } = req.params;
    const filter = getStudentFilter(req);

    await FinancialAssistanceSaved.deleteMany({
      assistanceId,
      ...filter
    });

    return res.status(200).json({
      success: true,
      message: 'Opportunity removed from saved.'
    });
  } catch (error) {
    console.error('Error unsaving opportunity:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to remove saved opportunity.'
    });
  }
};
