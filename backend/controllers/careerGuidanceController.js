const CareerPathway = require('../models/CareerPathway');
const StudentCareerPlan = require('../models/StudentCareerPlan');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const { generateGeminiContent } = require('../utils/geminiAi');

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

// Helper: Get or initialize Student Career Plan
const getOrCreateCareerPlan = async (studentId) => {
  let plan = await StudentCareerPlan.findOne({ studentId });
  if (!plan) {
    plan = await StudentCareerPlan.create({
      studentId,
      selectedCareerIds: [],
      savedRoadmaps: [],
      completedRoadmapSteps: [],
      savedCertifications: [],
      completedProjects: [],
      personalNotes: [],
      preferenceAssessment: {
        preferredTypes: ['Technical'],
        technicalInterests: ['Programming', 'Artificial Intelligence'],
        preferredIndustry: 'Technology & Engineering',
        careerPace: 'Steady',
        updatedAt: new Date(),
      },
      progressPercentage: 0,
    });
  }
  return plan;
};

// ─────────────────────────────────────────────────────────────
// 1. GET CAREERS (PAGINATED, FILTERED, SEARCHABLE)
// ─────────────────────────────────────────────────────────────
exports.getCareers = async (req, res) => {
  try {
    const {
      search = '',
      category = '',
      department = '',
      careerType = '',
      educationLevel = '',
      skill = '',
      sortBy = 'recommended',
      page = 1,
      limit = 24,
    } = req.query;

    const query = { publicationStatus: 'Published' };

    // Search filter
    if (search && search.trim()) {
      const s = search.trim();
      const regex = new RegExp(s, 'i');
      query.$or = [
        { title: regex },
        { category: regex },
        { shortDescription: regex },
        { coreSkills: regex },
        { technicalSkills: regex },
        { toolsAndTechnologies: regex },
        { relevantDepartments: regex },
        { specializations: regex },
      ];
    }

    // Category filter
    if (category && category !== 'ALL') {
      const cleanCat = category.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.category = { $regex: new RegExp(`^${cleanCat}$`, 'i') };
    }

    // Department filter
    if (department && department !== 'ALL') {
      query.relevantDepartments = { $in: [new RegExp(department, 'i'), 'All Departments'] };
    }

    // Career Type filter
    if (careerType && careerType !== 'ALL') {
      query.careerType = careerType;
    }

    // Education Level filter
    if (educationLevel && educationLevel !== 'ALL') {
      query.educationLevels = { $in: [new RegExp(educationLevel, 'i')] };
    }

    // Skill filter
    if (skill && skill !== 'ALL') {
      const sRegex = new RegExp(skill, 'i');
      query.$or = [{ coreSkills: sRegex }, { technicalSkills: sRegex }, { toolsAndTechnologies: sRegex }];
    }

    // Sorting
    let sortOptions = { title: 1 };
    if (sortBy === 'alphabetical') {
      sortOptions = { title: 1 };
    } else if (sortBy === 'recent') {
      sortOptions = { createdAt: -1 };
    } else if (sortBy === 'department') {
      sortOptions = { relevantDepartments: 1, title: 1 };
    } else if (sortBy === 'difficulty') {
      sortOptions = { difficultyLevel: 1, title: 1 };
    } else {
      // Default: Priority to Tamil Nadu government exams, then category & title
      sortOptions = { isTamilNaduPriority: -1, title: 1 };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 24));
    const skip = (pageNum - 1) * limitNum;

    const [total, careers] = await Promise.all([
      CareerPathway.countDocuments(query),
      CareerPathway.find(query)
        .select('-roadmapSteps -suggestedProjects -higherEducationOptions -dailyResponsibilities')
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum)
        .lean(),
    ]);

    res.json({
      success: true,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      limit: limitNum,
      careers,
    });
  } catch (err) {
    console.error('getCareers error:', err);
    res.status(500).json({ error: 'Failed to retrieve career pathways: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 2. GET SINGLE CAREER BY ID (COMPLETE DETAILS & ROADMAP)
// ─────────────────────────────────────────────────────────────
exports.getCareerById = async (req, res) => {
  try {
    const { id } = req.params;
    const career = await CareerPathway.findOne({
      $or: [{ careerId: id }, { id }],
      publicationStatus: 'Published',
    }).lean();

    if (!career) {
      return res.status(404).json({ error: 'Career pathway not found.' });
    }

    // If authenticated student, attach saved status and completed steps
    const studentId = getStudentId(req);
    const plan = await StudentCareerPlan.findOne({ studentId });
    const isSaved = plan ? plan.selectedCareerIds.includes(career.careerId || career.id) : false;
    const isPrimary = plan && plan.primaryCareerGoal ? plan.primaryCareerGoal.careerId === (career.careerId || career.id) : false;

    // Overlay completed steps for roadmap
    const completedStepNumbers = plan
      ? plan.completedRoadmapSteps
          .filter((s) => s.careerId === (career.careerId || career.id))
          .map((s) => s.stepNumber)
      : [];

    const enrichedRoadmap = (career.roadmapSteps || []).map((step) => ({
      ...step,
      isCompleted: completedStepNumbers.includes(step.step),
    }));

    res.json({
      success: true,
      career: {
        ...career,
        isSaved,
        isPrimary,
        roadmapSteps: enrichedRoadmap,
        completedStepsCount: completedStepNumbers.length,
        totalStepsCount: (career.roadmapSteps || []).length,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve career details.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 3. GET CATEGORIES & FACET METRICS
// ─────────────────────────────────────────────────────────────
exports.getCategories = async (req, res) => {
  try {
    const [categoryCounts, totalPublished, departmentAgg] = await Promise.all([
      CareerPathway.aggregate([
        { $match: { publicationStatus: 'Published' } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      CareerPathway.countDocuments({ publicationStatus: 'Published' }),
      CareerPathway.distinct('relevantDepartments', { publicationStatus: 'Published' }),
    ]);

    const categories = categoryCounts.map((c) => ({
      name: c._id,
      category: c._id,
      count: c.count,
    }));

    const departments = departmentAgg.filter(Boolean).sort();

    res.json({
      success: true,
      totalPublished,
      categories,
      departments,
      distinctDepartments: departments,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve career categories.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 4. PERSONALIZED CAREER RECOMMENDATIONS
// ─────────────────────────────────────────────────────────────
exports.getRecommendedCareers = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const [user, profile, plan] = await Promise.all([
      User.findOne({ userId: studentId }),
      StudentProfile.findOne({ studentId }),
      getOrCreateCareerPlan(studentId),
    ]);

    const dept = (profile && profile.department) || (user && user.department) || 'Computer Science';
    const interests = (plan.preferenceAssessment && plan.preferenceAssessment.technicalInterests) || ['Programming', 'Artificial Intelligence'];
    const preferredTypes = (plan.preferenceAssessment && plan.preferenceAssessment.preferredTypes) || ['Technical'];

    // 1. Recommended Careers (Profile & Interests Match)
    const recommendedQuery = {
      publicationStatus: 'Published',
      $or: [
        { relevantDepartments: { $in: [new RegExp(dept, 'i'), 'All Departments'] } },
        { coreSkills: { $in: interests.map((i) => new RegExp(i, 'i')) } },
        { careerType: { $in: preferredTypes } },
      ],
    };

    const recommendedList = await CareerPathway.find(recommendedQuery)
      .select('careerId id title category careerType shortDescription coreSkills relevantDepartments requiredEducationalQualification')
      .limit(16)
      .lean();

    // Assign dynamic match tags
    const recommendedWithTags = recommendedList.map((c) => {
      const deptMatch = c.relevantDepartments.some((d) => new RegExp(dept, 'i').test(d) || d === 'All Departments');
      const skillMatch = c.coreSkills.some((s) => interests.some((i) => new RegExp(i, 'i').test(s)));

      let matchTag = 'Potential Career Match';
      if (deptMatch && skillMatch) {
        matchTag = 'Strong Profile Match';
      } else if (deptMatch) {
        matchTag = 'Relevant to Your Department';
      } else if (skillMatch) {
        matchTag = 'Interest Alignment';
      } else {
        matchTag = 'Additional Skills Required';
      }

      return {
        ...c,
        matchTag,
      };
    });

    // 2. Department Careers (Strictly student's academic background)
    const departmentCareers = await CareerPathway.find({
      publicationStatus: 'Published',
      relevantDepartments: { $in: [new RegExp(dept, 'i'), 'All Departments'] },
    })
      .select('careerId id title category careerType shortDescription coreSkills relevantDepartments requiredEducationalQualification')
      .limit(12)
      .lean();

    // 3. Other Career Possibilities (Outside department)
    const otherPossibilities = await CareerPathway.find({
      publicationStatus: 'Published',
      relevantDepartments: { $nin: [new RegExp(dept, 'i')] },
    })
      .select('careerId id title category careerType shortDescription coreSkills relevantDepartments requiredEducationalQualification')
      .limit(12)
      .lean();

    res.json({
      success: true,
      studentProfile: {
        department: dept,
        yearOfStudy: (profile && profile.academicYear) || '1st Year',
        interests,
        preferredTypes,
      },
      recommendedCareers: recommendedWithTags,
      departmentCareers,
      otherPossibilities,
    });
  } catch (err) {
    console.error('getRecommendedCareers error:', err);
    res.status(500).json({ error: 'Failed to retrieve recommendations: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 5. GET LEARNING ROADMAP FOR A CAREER
// ─────────────────────────────────────────────────────────────
exports.getRoadmap = async (req, res) => {
  try {
    const { careerId } = req.params;
    const career = await CareerPathway.findOne({
      $or: [{ careerId }, { id: careerId }],
      publicationStatus: 'Published',
    }).select('careerId id title category roadmapSteps coreSkills toolsAndTechnologies').lean();

    if (!career) {
      return res.status(404).json({ error: 'Career pathway not found.' });
    }

    const studentId = getStudentId(req);
    const plan = await StudentCareerPlan.findOne({ studentId });
    const completedStepNumbers = plan
      ? plan.completedRoadmapSteps
          .filter((s) => s.careerId === (career.careerId || career.id))
          .map((s) => s.stepNumber)
      : [];

    const steps = (career.roadmapSteps || []).map((step, idx) => ({
      ...step,
      stepNumber: step.step || step.stepNumber || (idx + 1),
      level: step.level || (step.title ? step.title.split('–')[0]?.trim() : `Level ${idx + 1}`),
      isCompleted: completedStepNumbers.includes(step.step || step.stepNumber || (idx + 1)),
    }));

    const completedCount = completedStepNumbers.length;
    const totalCount = steps.length || 5;
    const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    res.json({
      success: true,
      careerId: career.careerId || career.id,
      careerTitle: career.title,
      title: career.title,
      category: career.category,
      steps,
      roadmapSteps: steps,
      completedCount,
      totalCount,
      totalSteps: totalCount,
      progressPercent,
      progressPercentage: progressPercent,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve learning roadmap.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 6. GET GOVERNMENT EXAMINATIONS PATHWAYS
// ─────────────────────────────────────────────────────────────
exports.getGovernmentExams = async (req, res) => {
  try {
    const govtCareers = await CareerPathway.find({
      category: 'GOVERNMENT & PUBLIC SERVICES',
      publicationStatus: 'Published',
    })
      .sort({ isTamilNaduPriority: -1, title: 1 })
      .lean();

    res.json({
      success: true,
      total: govtCareers.length,
      tamilNaduCount: govtCareers.filter((g) => g.isTamilNaduPriority || g.title.includes('TNPSC') || g.title.includes('Tamil Nadu')).length,
      examinations: govtCareers,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve government examinations.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 7. GET STUDENT CAREER PLAN & PROGRESS TRACKER
// ─────────────────────────────────────────────────────────────
exports.getStudentCareerPlan = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const plan = await getOrCreateCareerPlan(studentId);

    // Populate saved careers
    const savedCareers = await CareerPathway.find({
      careerId: { $in: plan.selectedCareerIds },
    })
      .select('careerId id title category shortDescription coreSkills roadmapSteps')
      .lean();

    // Calculate overall progress across active saved roadmaps
    const totalRoadmaps = plan.savedRoadmaps.length;
    let overallProgress = plan.progressPercentage || 0;

    if (plan.primaryCareerGoal && plan.primaryCareerGoal.careerId) {
      const primaryCareer = await CareerPathway.findOne({ careerId: plan.primaryCareerGoal.careerId }).select('roadmapSteps');
      if (primaryCareer && primaryCareer.roadmapSteps && primaryCareer.roadmapSteps.length > 0) {
        const completed = plan.completedRoadmapSteps.filter((s) => s.careerId === plan.primaryCareerGoal.careerId).length;
        overallProgress = Math.round((completed / primaryCareer.roadmapSteps.length) * 100);
        plan.progressPercentage = overallProgress;
        await plan.save();
      }
    }

    const planData = {
      ...plan.toObject(),
      savedCareersList: savedCareers,
      progressPercentage: overallProgress,
    };

    res.json({
      success: true,
      plan: planData,
      careerPlan: planData,
      bookmarkedCareers: savedCareers,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve student career plan.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 8. UPDATE STUDENT CAREER PLAN (PREFERENCES / GOALS / NOTES)
// ─────────────────────────────────────────────────────────────
exports.updateStudentCareerPlan = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const plan = await getOrCreateCareerPlan(studentId);
    const {
      primaryCareerGoal,
      preferenceAssessment,
      personalNote,
      personalNotes,
      savedCertification,
      completedProject,
    } = req.body;

    if (primaryCareerGoal) {
      plan.primaryCareerGoal = primaryCareerGoal;
    }

    if (Array.isArray(personalNotes)) {
      plan.personalNotes = personalNotes.map((n) => ({
        id: n.id || `note-${Date.now()}-${Math.random()}`,
        title: n.title || 'Career Note',
        content: n.content || n.note || '',
        note: n.note || n.content || '',
        careerId: n.careerId || '',
        updatedAt: new Date(),
      }));
    } else if (personalNote && (personalNote.content || personalNote.note)) {
      plan.personalNotes.push({
        id: personalNote.id || `note-${Date.now()}`,
        title: personalNote.title || 'Career Note',
        content: personalNote.content || personalNote.note,
        note: personalNote.note || personalNote.content,
        careerId: personalNote.careerId || '',
        updatedAt: new Date(),
      });
    }

    if (savedCertification && savedCertification.certName) {
      const exists = plan.savedCertifications.some((c) => c.certName === savedCertification.certName);
      if (!exists) {
        plan.savedCertifications.push({
          certName: savedCertification.certName,
          issuer: savedCertification.issuer || '',
          careerId: savedCertification.careerId || '',
          status: savedCertification.status || 'PLANNED',
          completedAt: savedCertification.status === 'COMPLETED' ? new Date() : null,
        });
      }
    }

    if (completedProject && completedProject.projectTitle) {
      plan.completedProjects.push({
        projectTitle: completedProject.projectTitle,
        careerId: completedProject.careerId || '',
        projectUrl: completedProject.projectUrl || '',
        repoUrl: completedProject.repoUrl || '',
        notes: completedProject.notes || '',
        completedAt: new Date(),
      });
    }

    plan.updatedAt = new Date();
    await plan.save();

    res.json({
      success: true,
      message: 'Career plan updated successfully.',
      plan: plan,
      careerPlan: plan,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update career plan: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 9. TOGGLE ROADMAP STEP COMPLETION (PERSISTED IN MONGODB)
// ─────────────────────────────────────────────────────────────
exports.toggleRoadmapStep = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { careerId, stepNumber, stepTitle, completed, isCompleted, notes } = req.body;
    const isStepDone = isCompleted !== undefined ? Boolean(isCompleted) : Boolean(completed);

    if (!careerId || stepNumber === undefined) {
      return res.status(400).json({ error: 'careerId and stepNumber are required.' });
    }

    const plan = await getOrCreateCareerPlan(studentId);
    const stepNum = parseInt(stepNumber, 10);

    const existingIndex = plan.completedRoadmapSteps.findIndex(
      (s) => s.careerId === careerId && s.stepNumber === stepNum
    );

    if (isStepDone && existingIndex === -1) {
      // Mark step completed
      plan.completedRoadmapSteps.push({
        careerId,
        stepNumber: stepNum,
        stepTitle: stepTitle || `Step ${stepNum}`,
        completedAt: new Date(),
        notes: notes || '',
      });
    } else if (!isStepDone && existingIndex !== -1) {
      // Unmark step
      plan.completedRoadmapSteps.splice(existingIndex, 1);
    }

    // Recalculate progress for this career
    const career = await CareerPathway.findOne({ careerId }).select('roadmapSteps');
    const totalSteps = (career && career.roadmapSteps && career.roadmapSteps.length) || 5;
    const completedForThisCareer = plan.completedRoadmapSteps.filter((s) => s.careerId === careerId).length;
    const careerProgress = Math.round((completedForThisCareer / totalSteps) * 100);

    // If this is primary career goal, update overall progress
    if (plan.primaryCareerGoal && plan.primaryCareerGoal.careerId === careerId) {
      plan.progressPercentage = careerProgress;
    }

    plan.updatedAt = new Date();
    await plan.save();

    res.json({
      success: true,
      message: completed ? 'Learning step marked as completed! Progress saved.' : 'Step marked as in progress.',
      careerId,
      stepNumber: stepNum,
      isCompleted: completed,
      careerProgress,
      totalCompletedSteps: plan.completedRoadmapSteps.length,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle roadmap step.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 10. TOGGLE CAREER BOOKMARK / SAVE
// ─────────────────────────────────────────────────────────────
exports.toggleCareerBookmark = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { id } = req.params;

    const career = await CareerPathway.findOne({ $or: [{ careerId: id }, { id }] });
    if (!career) return res.status(404).json({ error: 'Career pathway not found.' });

    const cId = career.careerId || career.id;
    const plan = await getOrCreateCareerPlan(studentId);

    const isSaved = plan.selectedCareerIds.includes(cId);
    if (isSaved) {
      plan.selectedCareerIds = plan.selectedCareerIds.filter((cid) => cid !== cId);
      career.savedStudents = career.savedStudents.filter((s) => s !== studentId);
    } else {
      plan.selectedCareerIds.push(cId);
      if (!career.savedStudents.includes(studentId)) {
        career.savedStudents.push(studentId);
      }
    }

    await Promise.all([plan.save(), career.save()]);

    res.json({
      success: true,
      saved: !isSaved,
      isSaved: !isSaved,
      careerId: cId,
      message: !isSaved ? `"${career.title}" added to your saved careers!` : `"${career.title}" removed from saved careers.`,
      selectedCareerIds: plan.selectedCareerIds,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to bookmark career.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 11. CAREER GUIDANCE AI ASSISTANT (GEMINI INTEGRATION)
// ─────────────────────────────────────────────────────────────
exports.askCareerAi = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { prompt, careerTitle, careerCategory } = req.body;

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ error: 'Question or prompt is required.' });
    }

    const [user, profile, plan] = await Promise.all([
      User.findOne({ userId: studentId }),
      StudentProfile.findOne({ studentId }),
      StudentCareerPlan.findOne({ studentId }),
    ]);

    const studentContext = `Student Information:
- Name: ${user ? user.name : 'Student'}
- Department: ${(profile && profile.department) || (user && user.department) || 'Engineering'}
- Year of Study: ${(profile && profile.academicYear) || '2nd Year'}
- Current Career Focus: ${careerTitle || (plan && plan.primaryCareerGoal ? plan.primaryCareerGoal.title : 'General Career Exploration')}
- Category: ${careerCategory || 'Technology'}
- Known Skills: ${(profile && profile.learningGoals ? profile.learningGoals.join(', ') : 'Programming, Problem Solving')}`;

    const systemPrompt = `You are the ELARIS Career Guidance & Inclusive Pathways AI Advisor.
Your mission is to provide rigorous, actionable, and encouraging educational guidance to Indian students, with a special emphasis on students from government institutions, rural backgrounds, and diverse technical departments.
Guidelines:
1. Stay focused strictly on career roadmaps, technical skills, certifications, government exams (UPSC/TNPSC/GATE), and higher studies.
2. Structure your answer with clear headers, bullet points, and actionable next steps.
3. Recommend verified learning resources (NPTEL, SWAYAM, freeCodeCamp, Microsoft Learn, AICTE).
4. Never provide fake salary guarantees or false employment promises.
5. If discussing government exams in Tamil Nadu, mention relevant TNPSC / TRB options appropriately.
Keep your response professional, helpful, and concise (under 300 words).`;

    // Attempt Gemini call if API key exists
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== 'YOUR_GEMINI_API_KEY') {
      try {
        const fullPrompt = `${studentContext}\n\nStudent Question: ${prompt}`;
        const responseText = await generateGeminiContent(
          [{ text: fullPrompt }],
          systemPrompt,
          'gemini-2.5-flash'
        );
        return res.json({
          success: true,
          answer: responseText,
          source: 'Gemini AI Career Engine',
        });
      } catch (geminiErr) {
        console.warn('Gemini call failed, utilizing structured expert fallback:', geminiErr.message);
      }
    }

    // Graceful fallback advice based on context
    const fallbackAdvice = `Based on your academic profile in ${(profile && profile.department) || 'Engineering'}, here is your recommended guidance for "${careerTitle || 'Career Development'}":

1. **Foundational Focus**: Prioritize mastering core domain principles through NPTEL and SWAYAM free curriculum tracks.
2. **Key Skills to Develop**: Focus on industry-standard tools and continuous practical problem solving. Build at least 2 public capstone projects on GitHub.
3. **Certifications**: Consider foundational associate certifications (e.g., AWS, Azure, NPTEL Elite certification) to validate your competence.
4. **Government & Higher Study Options**: If interested in public service, prepare for TNPSC / UPSC / GATE examinations alongside your regular coursework.

Explore the step-by-step roadmap in the Learning Roadmaps tab to track your progress!`;

    res.json({
      success: true,
      answer: fallbackAdvice,
      source: 'ELARIS Career Knowledge Base',
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to process AI career query: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 12. ADMIN ANALYTICS & CAREER MANAGEMENT
// ─────────────────────────────────────────────────────────────
exports.adminGetAnalytics = async (req, res) => {
  try {
    const [totalCareers, publishedCount, categoriesCount, totalPlans, topSaved] = await Promise.all([
      CareerPathway.countDocuments(),
      CareerPathway.countDocuments({ publicationStatus: 'Published' }),
      CareerPathway.distinct('category'),
      StudentCareerPlan.countDocuments(),
      CareerPathway.find({ publicationStatus: 'Published' }).sort({ 'savedStudents.length': -1 }).limit(5).select('title category savedStudents'),
    ]);

    res.json({
      success: true,
      totalCareers,
      publishedCount,
      categoriesCount: categoriesCount.length,
      totalPlans,
      topSaved,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load career analytics.' });
  }
};

exports.adminGetCareers = async (req, res) => {
  try {
    const { search = '', category = '', page = 1, limit = 20 } = req.query;
    const query = {};

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ title: regex }, { category: regex }, { shortDescription: regex }];
    }

    if (category && category !== 'ALL') {
      query.category = category;
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const [total, careers] = await Promise.all([
      CareerPathway.countDocuments(query),
      CareerPathway.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    ]);

    res.json({
      success: true,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      careers,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch admin careers.' });
  }
};

exports.adminCreateCareer = async (req, res) => {
  try {
    const careerData = req.body;
    const careerId = `cp-custom-${Date.now()}`;
    const newCareer = await CareerPathway.create({
      ...careerData,
      id: careerId,
      careerId,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    res.status(201).json({
      success: true,
      message: 'Career pathway successfully created.',
      career: newCareer,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create career: ' + err.message });
  }
};

exports.adminUpdateCareer = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await CareerPathway.findOneAndUpdate(
      { $or: [{ careerId: id }, { id }] },
      { ...req.body, updatedAt: new Date() },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Career not found.' });

    res.json({
      success: true,
      message: 'Career pathway updated.',
      career: updated,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update career.' });
  }
};

exports.adminUpdateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const updated = await CareerPathway.findOneAndUpdate(
      { $or: [{ careerId: id }, { id }] },
      { publicationStatus: status, updatedAt: new Date() },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Career not found.' });

    res.json({
      success: true,
      message: `Status updated to ${status}.`,
      career: updated,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status.' });
  }
};

exports.adminBulkImport = async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Items array is required for bulk import.' });
    }

    let inserted = 0;
    let duplicates = 0;

    for (const item of items) {
      const exists = await CareerPathway.findOne({ title: item.title, category: item.category });
      if (exists) {
        duplicates++;
        continue;
      }

      const id = `cp-import-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      await CareerPathway.create({
        ...item,
        id,
        careerId: id,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      inserted++;
    }

    res.json({
      success: true,
      message: `Bulk import completed: ${inserted} imported, ${duplicates} duplicates skipped.`,
      inserted,
      duplicates,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to bulk import careers: ' + err.message });
  }
};
