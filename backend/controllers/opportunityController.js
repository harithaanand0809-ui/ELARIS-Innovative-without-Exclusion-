const path = require('path');
const fs = require('fs');
const Opportunity = require('../models/Opportunity');
const OpportunityApplication = require('../models/OpportunityApplication');
const StudentResume = require('../models/StudentResume');
const Company = require('../models/Company');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Notification = require('../models/Notification');

// Ensure upload directory exists
const RESUMES_DIR = path.resolve(__dirname, '../../uploads/resumes');
if (!fs.existsSync(RESUMES_DIR)) {
  fs.mkdirSync(RESUMES_DIR, { recursive: true });
}

// Helper to extract student ID
const getStudentId = (req) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
      if (decoded && decoded.userId) return decoded.userId;
    } catch (e) {}
  }
  return req.headers['x-student-id'] || 'usr-student-001';
};

// ─────────────────────────────────────────────────────────────
// 1. GET OPPORTUNITIES (PAGINATED, MULTI-FILTERED, TAMIL NADU FIRST)
// ─────────────────────────────────────────────────────────────
exports.getOpportunities = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const {
      search = '',
      type = '',
      category = '',
      locationScope = 'ALL',
      state = '',
      district = '',
      workMode = '',
      compensation = '',
      department = '',
      isFresher = '',
      status = 'Currently Open',
      sortBy = 'tamil_nadu_first',
      page = 1,
      limit = 24,
    } = req.query;

    const query = { publicationStatus: 'Published' };

    // Search query
    if (search && search.trim()) {
      const s = search.trim();
      const regex = new RegExp(s, 'i');
      query.$or = [
        { title: regex },
        { role: regex },
        { companyName: regex },
        { company: regex },
        { shortDescription: regex },
        { requiredSkills: regex },
        { location: regex },
        { district: regex },
        { state: regex },
        { opportunityCategory: regex },
        { industry: regex },
      ];
    }

    // Opportunity Type Filter
    if (type && type !== 'ALL') {
      if (type.toLowerCase() === 'internship') {
        query.opportunityType = 'Internship';
      } else if (type.toLowerCase() === 'job' || type.toLowerCase() === 'full-time job') {
        query.opportunityType = 'Full-Time Job';
      } else if (type.toLowerCase() === 'part-time' || type.toLowerCase() === 'part-time job') {
        query.opportunityType = 'Part-Time Job';
      } else if (type.toLowerCase() === 'apprenticeship') {
        query.opportunityType = 'Apprenticeship';
      } else if (type.toLowerCase() === 'government' || type.toLowerCase() === 'government / psu') {
        query.opportunityType = 'Government / PSU';
      } else if (type.toLowerCase() === 'remote' || type.toLowerCase() === 'remote / wfh') {
        query.opportunityType = 'Remote / WFH';
      } else {
        query.opportunityType = type;
      }
    }

    // Specific Category
    if (category && category !== 'ALL') {
      query.opportunityCategory = category;
    }

    // Location Scope / State / District
    if (locationScope === 'Tamil Nadu') {
      query.isTamilNaduPriority = true;
    } else if (locationScope === 'Pan-India') {
      query.$or = [{ state: 'Pan-India' }, { state: 'All India' }, { location: /pan-india/i }];
    } else if (locationScope === 'Other States') {
      query.isTamilNaduPriority = false;
      query.state = { $nin: ['Tamil Nadu', 'Pan-India', 'All India'] };
    }

    if (state && state !== 'ALL') {
      query.state = { $regex: new RegExp(`^${state.trim()}$`, 'i') };
    }

    if (district && district !== 'ALL') {
      query.district = { $regex: new RegExp(`^${district.trim()}$`, 'i') };
    }

    // Work Mode
    if (workMode && workMode !== 'ALL') {
      query.workMode = workMode;
    }

    // Compensation
    if (compensation && compensation !== 'ALL') {
      if (compensation === 'Paid') query.compensationType = 'Paid';
      else if (compensation === 'Unpaid') query.compensationType = 'Unpaid';
      else if (compensation === 'Stipend Available') query.stipend = { $ne: '' };
      else if (compensation === 'Salary Available') query.salaryRange = { $ne: '' };
    }

    // Department Filter
    if (department && department !== 'ALL') {
      query.requiredDepartments = { $in: [new RegExp(department, 'i'), 'All Departments'] };
    }

    // Fresher Friendly
    if (isFresher === 'true') {
      query.isFresherFriendly = true;
    }

    // Status: Currently Open (never show expired listings)
    const today = new Date().toISOString().split('T')[0];
    if (status === 'Currently Open') {
      query.applicationDeadline = { $gte: today };
    } else if (status === 'Closing Soon') {
      const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      query.applicationDeadline = { $gte: today, $lte: in30Days };
    }

    // Sort order
    let sortOptions = { isTamilNaduPriority: -1, createdAt: -1 };
    if (sortBy === 'recent') {
      sortOptions = { createdAt: -1 };
    } else if (sortBy === 'deadline') {
      sortOptions = { applicationDeadline: 1 };
    } else if (sortBy === 'vacancies') {
      sortOptions = { vacanciesCount: -1 };
    } else if (sortBy === 'remote') {
      sortOptions = { workMode: 1, isTamilNaduPriority: -1 };
    } else if (sortBy === 'title_asc') {
      sortOptions = { title: 1 };
    } else if (sortBy === 'tamil_nadu_first') {
      sortOptions = { isTamilNaduPriority: -1, createdAt: -1 };
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 24;
    const skip = (pageNum - 1) * limitNum;

    // Parallel execution for total count and paginated list
    const [total, opportunities, studentApplications] = await Promise.all([
      Opportunity.countDocuments(query),
      Opportunity.find(query).sort(sortOptions).skip(skip).limit(limitNum).lean(),
      OpportunityApplication.find({ studentId }).select('opportunityId applicationStatus appliedAt').lean(),
    ]);

    const appStatusMap = {};
    studentApplications.forEach((app) => {
      appStatusMap[app.opportunityId] = app.applicationStatus;
    });

    // Enrich opportunities with authenticated student's state
    const enriched = opportunities.map((opp) => {
      const oppId = opp.opportunityId || opp.id;
      const isSaved = (opp.savedStudents || []).includes(studentId);
      const applicationStatus = appStatusMap[oppId] || null;
      return {
        ...opp,
        isSaved,
        isApplied: Boolean(applicationStatus && applicationStatus !== 'Saved'),
        applicationStatus: applicationStatus || (isSaved ? 'Saved' : null),
      };
    });

    res.json({
      success: true,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      opportunities: enriched,
    });
  } catch (err) {
    console.error('getOpportunities error:', err);
    res.status(500).json({ error: 'Failed to retrieve opportunities: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 2. GET OPPORTUNITY BY ID
// ─────────────────────────────────────────────────────────────
exports.getOpportunityById = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const targetOpportunityId = req.params.opportunityId || req.params.id;

    const query = [{ opportunityId: targetOpportunityId }, { id: targetOpportunityId }];
    if (targetOpportunityId && /^[0-9a-fA-F]{24}$/.test(targetOpportunityId)) {
      query.push({ _id: targetOpportunityId });
    }

    const opp = await Opportunity.findOne({ $or: query }).lean();

    if (!opp) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    const [companyDoc, studentApp] = await Promise.all([
      Company.findOne({ companyName: opp.companyName }).lean(),
      OpportunityApplication.findOne({
        studentId,
        opportunityId: opp.opportunityId || opp.id,
      }).lean(),
    ]);

    const isSaved = (opp.savedStudents || []).includes(studentId);

    res.json({
      success: true,
      opportunity: {
        ...opp,
        isSaved,
        isApplied: Boolean(studentApp && studentApp.applicationStatus !== 'Saved'),
        applicationDetails: studentApp || null,
        companyProfile: companyDoc || null,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch opportunity details: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 3. GET CATEGORIES, LOCATIONS & FACET COUNTS
// ─────────────────────────────────────────────────────────────
exports.getCategoriesAndLocations = async (req, res) => {
  try {
    const [
      totalOpportunities,
      totalInternships,
      totalJobs,
      totalApprenticeships,
      totalPartTime,
      totalGovt,
      totalRemote,
      totalTamilNadu,
      categoryCounts,
      stateCounts,
      districtCounts,
      departments,
    ] = await Promise.all([
      Opportunity.countDocuments({ publicationStatus: 'Published' }),
      Opportunity.countDocuments({ publicationStatus: 'Published', opportunityType: 'Internship' }),
      Opportunity.countDocuments({ publicationStatus: 'Published', opportunityType: 'Full-Time Job' }),
      Opportunity.countDocuments({ publicationStatus: 'Published', opportunityType: 'Apprenticeship' }),
      Opportunity.countDocuments({ publicationStatus: 'Published', opportunityType: 'Part-Time Job' }),
      Opportunity.countDocuments({ publicationStatus: 'Published', opportunityType: 'Government / PSU' }),
      Opportunity.countDocuments({ publicationStatus: 'Published', workMode: 'Remote' }),
      Opportunity.countDocuments({ publicationStatus: 'Published', isTamilNaduPriority: true }),
      Opportunity.aggregate([
        { $match: { publicationStatus: 'Published' } },
        { $group: { _id: '$opportunityCategory', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Opportunity.aggregate([
        { $match: { publicationStatus: 'Published' } },
        { $group: { _id: '$state', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Opportunity.aggregate([
        { $match: { publicationStatus: 'Published', isTamilNaduPriority: true } },
        { $group: { _id: '$district', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Opportunity.distinct('requiredDepartments', { publicationStatus: 'Published' }),
    ]);

    res.json({
      success: true,
      stats: {
        totalOpportunities,
        totalInternships,
        totalJobs,
        totalApprenticeships,
        totalPartTime,
        totalGovt,
        totalRemote,
        totalTamilNadu,
      },
      categories: categoryCounts.map((c) => ({ name: c._id, category: c._id, count: c.count })),
      states: stateCounts.map((s) => ({ state: s._id, count: s.count })),
      tamilNaduDistricts: districtCounts.map((d) => ({ district: d._id, count: d.count })),
      departments: departments.filter(Boolean).sort(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve opportunity categories: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 4. RECOMMENDED OPPORTUNITIES FOR AUTHENTICATED STUDENT
// ─────────────────────────────────────────────────────────────
exports.getRecommendedOpportunities = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const [user, profile] = await Promise.all([
      User.findOne({ userId: studentId }).lean(),
      StudentProfile.findOne({ studentId }).lean(),
    ]);

    const dept = (profile && profile.department) || (user && user.department) || 'CSE';
    const deptRegex = new RegExp(dept, 'i');

    const [
      recommendedInternships,
      fresherJobs,
      deptOpportunities,
      paidInternships,
      remoteOpportunities,
      closingSoon,
    ] = await Promise.all([
      Opportunity.find({
        publicationStatus: 'Published',
        opportunityType: 'Internship',
        requiredDepartments: { $in: [deptRegex, 'All Departments'] },
      })
        .sort({ isTamilNaduPriority: -1, createdAt: -1 })
        .limit(6)
        .lean(),

      Opportunity.find({
        publicationStatus: 'Published',
        opportunityType: 'Full-Time Job',
        isFresherFriendly: true,
      })
        .sort({ isTamilNaduPriority: -1, createdAt: -1 })
        .limit(6)
        .lean(),

      Opportunity.find({
        publicationStatus: 'Published',
        requiredDepartments: { $in: [deptRegex] },
      })
        .sort({ isTamilNaduPriority: -1, createdAt: -1 })
        .limit(6)
        .lean(),

      Opportunity.find({
        publicationStatus: 'Published',
        opportunityType: 'Internship',
        compensationType: 'Paid',
      })
        .sort({ isTamilNaduPriority: -1, createdAt: -1 })
        .limit(6)
        .lean(),

      Opportunity.find({
        publicationStatus: 'Published',
        workMode: 'Remote',
      })
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),

      Opportunity.find({
        publicationStatus: 'Published',
        applicationDeadline: {
          $gte: new Date().toISOString().split('T')[0],
        },
      })
        .sort({ applicationDeadline: 1 })
        .limit(6)
        .lean(),
    ]);

    const sections = {
      recommendedInternships,
      fresherJobs,
      departmentOpportunities: deptOpportunities,
      paidInternships,
      remoteOpportunities,
      closingSoon,
    };

    res.json({
      success: true,
      studentProfile: {
        name: (user && user.name) || 'Student',
        department: dept,
        academicYear: (profile && profile.academicYear) || 'Final Year',
      },
      sections,
      recommendedInternships,
      fresherJobs,
      departmentOpportunities: deptOpportunities,
      paidInternships,
      remoteOpportunities,
      closingSoon,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve recommended opportunities: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 5. TOGGLE SAVE OPPORTUNITY (BOOKMARK)
// ─────────────────────────────────────────────────────────────
exports.toggleSaveOpportunity = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const targetOpportunityId = req.params.opportunityId || req.params.id || req.body.opportunityId;

    const query = [{ opportunityId: targetOpportunityId }, { id: targetOpportunityId }];
    if (targetOpportunityId && /^[0-9a-fA-F]{24}$/.test(targetOpportunityId)) {
      query.push({ _id: targetOpportunityId });
    }

    const opp = await Opportunity.findOne({ $or: query });

    if (!opp) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    const cId = opp.opportunityId || opp.id;
    const isSaved = opp.savedStudents.includes(studentId);

    if (isSaved) {
      opp.savedStudents = opp.savedStudents.filter((s) => s !== studentId);
      // Remove or update tracker if status was Saved
      await OpportunityApplication.deleteOne({ studentId, opportunityId: cId, applicationStatus: 'Saved' });
    } else {
      opp.savedStudents.push(studentId);
      // Ensure application record exists as Saved
      await OpportunityApplication.findOneAndUpdate(
        { studentId, opportunityId: cId },
        {
          applicationId: `app-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          studentId,
          opportunityId: cId,
          opportunityTitle: opp.title,
          companyName: opp.companyName,
          opportunityType: opp.opportunityType,
          location: opp.location,
          stipendOrSalary: opp.stipendOrSalary,
          workMode: opp.workMode,
          applicationStatus: 'Saved',
          appliedAt: new Date(),
          applicationDeadline: opp.applicationDeadline,
          timeline: [{ status: 'Saved', timestamp: new Date(), note: 'Saved opportunity to bookmarks' }],
        },
        { upsert: true }
      );
    }

    await opp.save();

    res.json({
      success: true,
      isSaved: !isSaved,
      saved: !isSaved,
      opportunityId: cId,
      message: !isSaved ? `"${opp.title}" saved to your bookmarks!` : `"${opp.title}" removed from bookmarks.`,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to bookmark opportunity: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 6. RECORD / SUBMIT TO STUDENT APPLICATION TRACKER
// ─────────────────────────────────────────────────────────────
exports.submitApplicationTracker = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const targetOpportunityId = req.params.opportunityId || req.params.id || req.body.opportunityId;
    const applicationStatus = req.body.applicationStatus || req.body.status || 'Applied';
    const appliedExternally = req.body.appliedExternally !== undefined ? req.body.appliedExternally : true;
    const resumeId = req.body.resumeId || req.body.resumeUsedId || '';
    const resumeFileName = req.body.resumeFileName || req.body.resumeUsedTitle || '';
    const studentNotes = req.body.studentNotes || req.body.notes || '';
    const interviewDate = req.body.interviewDate || '';

    const query = [{ opportunityId: targetOpportunityId }, { id: targetOpportunityId }];
    if (targetOpportunityId && /^[0-9a-fA-F]{24}$/.test(targetOpportunityId)) {
      query.push({ _id: targetOpportunityId });
    }

    const opp = await Opportunity.findOne({ $or: query });

    if (!opp) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    const cId = opp.opportunityId || opp.id;

    // Record in Opportunity.appliedStudents
    const existingIndex = opp.appliedStudents.findIndex((a) => a.studentId === studentId);
    if (existingIndex !== -1) {
      opp.appliedStudents[existingIndex].status = applicationStatus;
      opp.appliedStudents[existingIndex].resumeId = resumeId;
      opp.appliedStudents[existingIndex].notes = studentNotes;
    } else {
      opp.appliedStudents.push({
        studentId,
        appliedAt: new Date(),
        status: applicationStatus,
        resumeId,
        notes: studentNotes,
      });
    }
    await opp.save();

    // Create or update OpportunityApplication tracker
    let appRecord = await OpportunityApplication.findOne({ studentId, opportunityId: cId });

    if (!appRecord) {
      appRecord = new OpportunityApplication({
        applicationId: `app-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        studentId,
        opportunityId: cId,
        opportunityTitle: opp.title,
        companyName: opp.companyName,
        opportunityType: opp.opportunityType,
        location: opp.location,
        stipendOrSalary: opp.stipendOrSalary,
        workMode: opp.workMode,
        applicationStatus,
        appliedExternally,
        appliedAt: new Date(),
        applicationDeadline: opp.applicationDeadline,
        interviewDate,
        resumeId,
        resumeFileName,
        studentNotes,
        timeline: [{ status: applicationStatus, timestamp: new Date(), note: studentNotes || 'Application recorded' }],
      });
    } else {
      appRecord.applicationStatus = applicationStatus;
      appRecord.appliedExternally = appliedExternally;
      if (resumeId) appRecord.resumeId = resumeId;
      if (resumeFileName) appRecord.resumeFileName = resumeFileName;
      if (studentNotes) appRecord.studentNotes = studentNotes;
      if (interviewDate) appRecord.interviewDate = interviewDate;
      appRecord.timeline.push({
        status: applicationStatus,
        timestamp: new Date(),
        note: studentNotes || `Status updated to ${applicationStatus}`,
      });
    }

    await appRecord.save();

    // Create In-App Notification safely
    try {
      await Notification.create({
        id: `notif-${Date.now()}`,
        studentId,
        title: 'Opportunity Application Tracked',
        message: `Your application for "${opp.title}" at ${opp.companyName} has been recorded with status "${applicationStatus}".`,
        type: 'opportunity',
        read: false,
      });
    } catch (notifErr) {
      console.warn('Could not create notification:', notifErr.message);
    }

    res.json({
      success: true,
      message: `Successfully recorded application for "${opp.title}" in your tracker!`,
      application: appRecord,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to record application: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 7. GET STUDENT APPLICATIONS (TRACKER LIST)
// ─────────────────────────────────────────────────────────────
exports.getStudentApplications = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { status = 'ALL', search = '' } = req.query;

    const query = { studentId };
    if (status && status !== 'ALL') {
      query.applicationStatus = status;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ opportunityTitle: regex }, { companyName: regex }, { studentNotes: regex }];
    }

    const applications = await OpportunityApplication.find(query).sort({ updatedAt: -1 }).lean();

    // Summary counts
    const statusCounts = {
      total: applications.length,
      Saved: 0,
      Applied: 0,
      UnderReview: 0,
      Shortlisted: 0,
      InterviewScheduled: 0,
      Selected: 0,
      Rejected: 0,
    };

    applications.forEach((app) => {
      const s = app.applicationStatus;
      statusCounts[s] = (statusCounts[s] || 0) + 1;
      if (s === 'Saved') statusCounts.Saved++;
      else if (s === 'Applied' || s === 'Ready to Apply') statusCounts.Applied++;
      else if (s === 'Application Under Review') statusCounts.UnderReview++;
      else if (s === 'Shortlisted') statusCounts.Shortlisted++;
      else if (s === 'Interview Scheduled') statusCounts.InterviewScheduled++;
      else if (s === 'Selected') statusCounts.Selected++;
      else if (s === 'Rejected') statusCounts.Rejected++;
    });

    const mappedApps = applications.map((app) => ({
      ...app,
      status: app.applicationStatus,
    }));

    res.json({
      success: true,
      total: applications.length,
      statusCounts,
      applications: mappedApps,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch student applications: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 8. UPDATE APPLICATION TRACKER RECORD
// ─────────────────────────────────────────────────────────────
exports.updateStudentApplication = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const targetApplicationId = req.params.applicationId || req.params.id;
    const applicationStatus = req.body.applicationStatus || req.body.status;
    const { studentNotes, interviewDate, resumeId, resumeFileName } = req.body;

    const query = [{ applicationId: targetApplicationId }];
    if (targetApplicationId && /^[0-9a-fA-F]{24}$/.test(targetApplicationId)) {
      query.push({ _id: targetApplicationId });
    }

    const app = await OpportunityApplication.findOne({
      $or: query,
      studentId,
    });

    if (!app) {
      return res.status(404).json({ error: 'Application record not found.' });
    }

    if (applicationStatus && applicationStatus !== app.applicationStatus) {
      app.applicationStatus = applicationStatus;
      app.timeline.push({
        status: applicationStatus,
        timestamp: new Date(),
        note: studentNotes || `Updated status to ${applicationStatus}`,
      });
    }

    if (studentNotes !== undefined) app.studentNotes = studentNotes;
    if (interviewDate !== undefined) app.interviewDate = interviewDate;
    if (resumeId) app.resumeId = resumeId;
    if (resumeFileName) app.resumeFileName = resumeFileName;

    await app.save();

    res.json({
      success: true,
      message: 'Application tracker record updated successfully.',
      application: app,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update application: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 9. DELETE / REMOVE APPLICATION TRACKER RECORD
// ─────────────────────────────────────────────────────────────
exports.deleteStudentApplication = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const targetApplicationId = req.params.applicationId || req.params.id;

    const query = [{ applicationId: targetApplicationId }];
    if (targetApplicationId && /^[0-9a-fA-F]{24}$/.test(targetApplicationId)) {
      query.push({ _id: targetApplicationId });
    }

    const app = await OpportunityApplication.findOneAndDelete({
      $or: query,
      studentId,
    });

    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    // Also remove from saved students if it was bookmarked
    await Opportunity.updateOne(
      { $or: [{ opportunityId: app.opportunityId }, { id: app.opportunityId }] },
      { $pull: { savedStudents: studentId } }
    );

    res.json({
      success: true,
      message: 'Application removed from tracker.',
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete application: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 10. RESUME MANAGEMENT (UPLOAD, LIST, DELETE)
// ─────────────────────────────────────────────────────────────
exports.getStudentResumes = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    let resumes = await StudentResume.find({ studentId }).sort({ uploadedAt: -1 }).lean();

    // If no resume uploaded yet, provide demo default academic resume
    if (resumes.length === 0) {
      const defaultResume = await StudentResume.create({
        resumeId: `res-${Date.now()}`,
        studentId,
        fileName: 'Student_Academic_Resume_2026.pdf',
        fileUrl: '/uploads/resumes/demo_student_resume.pdf',
        fileSize: 142800,
        headline: 'Undergraduate Engineering & Technical Resume',
        isDefault: true,
      });
      resumes = [defaultResume.toObject()];
    }

    res.json({
      success: true,
      resumes,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve resumes: ' + err.message });
  }
};

exports.uploadStudentResume = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { fileName, fileUrl, headline = 'Verified Technical Resume', fileSize = 150000 } = req.body;

    const resumeId = `res-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const newResume = await StudentResume.create({
      resumeId,
      studentId,
      fileName: fileName || `Resume_${new Date().toISOString().split('T')[0]}.pdf`,
      fileUrl: fileUrl || `/uploads/resumes/${resumeId}.pdf`,
      fileSize,
      headline,
      isDefault: true,
    });

    // Unset other defaults
    await StudentResume.updateMany(
      { studentId, resumeId: { $ne: resumeId } },
      { $set: { isDefault: false } }
    );

    res.json({
      success: true,
      message: 'Resume uploaded and set as default successfully!',
      resume: newResume,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to upload resume: ' + err.message });
  }
};

exports.deleteStudentResume = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { resumeId } = req.params;

    await StudentResume.deleteOne({ resumeId, studentId });
    res.json({ success: true, message: 'Resume deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete resume: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 11. COMPANY INFORMATION & DIRECTORY
// ─────────────────────────────────────────────────────────────
exports.getCompanyDirectory = async (req, res) => {
  try {
    const companies = await Company.find().sort({ verifiedOpportunitiesCount: -1, companyName: 1 }).lean();
    res.json({
      success: true,
      total: companies.length,
      companies,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch companies.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 12. ADMIN OPPORTUNITY MANAGEMENT ENDPOINTS
// ─────────────────────────────────────────────────────────────
exports.adminGetAnalytics = async (req, res) => {
  try {
    const [
      totalOpportunities,
      publishedCount,
      internshipsCount,
      jobsCount,
      tamilNaduCount,
      totalApplications,
      applicationsByStatus,
    ] = await Promise.all([
      Opportunity.countDocuments(),
      Opportunity.countDocuments({ publicationStatus: 'Published' }),
      Opportunity.countDocuments({ opportunityType: 'Internship' }),
      Opportunity.countDocuments({ opportunityType: 'Full-Time Job' }),
      Opportunity.countDocuments({ isTamilNaduPriority: true }),
      OpportunityApplication.countDocuments(),
      OpportunityApplication.aggregate([
        { $group: { _id: '$applicationStatus', count: { $sum: 1 } } },
      ]),
    ]);

    res.json({
      success: true,
      totalOpportunities,
      publishedCount,
      internshipsCount,
      jobsCount,
      tamilNaduCount,
      totalApplications,
      applicationsByStatus: applicationsByStatus.reduce((acc, curr) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {}),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load opportunity analytics.' });
  }
};

exports.adminGetOpportunities = async (req, res) => {
  try {
    const { search = '', type = '', status = '', page = 1, limit = 20 } = req.query;
    const query = {};

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ title: regex }, { companyName: regex }, { location: regex }];
    }

    if (type && type !== 'ALL') query.opportunityType = type;
    if (status && status !== 'ALL') query.publicationStatus = status;

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const [total, opportunities] = await Promise.all([
      Opportunity.countDocuments(query),
      Opportunity.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    ]);

    res.json({
      success: true,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      opportunities,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch admin opportunities.' });
  }
};

exports.adminCreateOpportunity = async (req, res) => {
  try {
    const oppId = `opp-adm-${Date.now()}`;
    const oppData = {
      ...req.body,
      opportunityId: oppId,
      id: oppId,
      publicationStatus: 'Published',
      verificationStatus: 'Verified',
      isVerified: true,
    };

    const newOpp = await Opportunity.create(oppData);
    res.status(201).json({
      success: true,
      message: 'Opportunity created successfully!',
      opportunity: newOpp,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create opportunity: ' + err.message });
  }
};

exports.adminUpdateOpportunity = async (req, res) => {
  try {
    const { opportunityId } = req.params;
    const opp = await Opportunity.findOneAndUpdate(
      { $or: [{ opportunityId }, { id: opportunityId }] },
      { $set: req.body },
      { new: true }
    );
    if (!opp) return res.status(404).json({ error: 'Opportunity not found.' });
    res.json({ success: true, message: 'Opportunity updated successfully.', opportunity: opp });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update opportunity.' });
  }
};

exports.adminUpdateStatus = async (req, res) => {
  try {
    const { opportunityId } = req.params;
    const { publicationStatus } = req.body;
    const opp = await Opportunity.findOneAndUpdate(
      { $or: [{ opportunityId }, { id: opportunityId }] },
      { $set: { publicationStatus } },
      { new: true }
    );
    if (!opp) return res.status(404).json({ error: 'Opportunity not found.' });
    res.json({ success: true, message: `Status updated to ${publicationStatus}.`, opportunity: opp });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status.' });
  }
};

exports.adminBulkImport = async (req, res) => {
  try {
    const { opportunities = [] } = req.body;
    if (!Array.isArray(opportunities) || opportunities.length === 0) {
      return res.status(400).json({ error: 'Invalid or empty opportunities array.' });
    }

    let importedCount = 0;
    for (const item of opportunities) {
      const oppId = item.opportunityId || `opp-imp-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      await Opportunity.findOneAndUpdate(
        { title: item.title, companyName: item.companyName },
        { ...item, opportunityId: oppId, id: oppId },
        { upsert: true, new: true }
      );
      importedCount++;
    }

    res.json({
      success: true,
      message: `Successfully imported ${importedCount} opportunities!`,
      importedCount,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to bulk import opportunities.' });
  }
};

exports.adminGetApplications = async (req, res) => {
  try {
    const { status = 'ALL', page = 1, limit = 25 } = req.query;
    const query = {};
    if (status && status !== 'ALL') query.applicationStatus = status;

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 25;
    const skip = (pageNum - 1) * limitNum;

    const [total, applications] = await Promise.all([
      OpportunityApplication.countDocuments(query),
      OpportunityApplication.find(query).sort({ updatedAt: -1 }).skip(skip).limit(limitNum).lean(),
    ]);

    res.json({
      success: true,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      applications,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch applications.' });
  }
};
