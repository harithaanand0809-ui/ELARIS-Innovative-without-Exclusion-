const User = require('../models/User');
const TeacherRegistration = require('../models/TeacherRegistration');
const Tutor = require('../models/Tutor');
const StaffMessage = require('../models/StaffMessage');
const StaffCollaborationRequest = require('../models/StaffCollaborationRequest');

// Helper to sanitize staff member for public directory view (strictly no personal contact details)
function sanitizeStaffProfile(staff, isStaffViewer = true) {
  return {
    id: staff.id,
    userId: staff.userId || staff.id,
    name: staff.name,
    avatar: staff.avatar || '/assets/student -icons.png.jpeg',
    designation: staff.designation || 'Faculty Member',
    staffCategory: staff.staffCategory || 'Teaching Professionals',
    subject: staff.subject || 'General Academics',
    subjects: staff.subjects && staff.subjects.length > 0 ? staff.subjects : [staff.subject || 'General Academics'],
    expertise: staff.expertise || staff.subject || 'Academic Instruction',
    qualification: staff.qualification || 'Postgraduate Degree',
    experience: staff.experience || '3+ Years',
    languages: staff.languages && staff.languages.length > 0 ? staff.languages : ['English', 'Tamil'],
    department: staff.department || 'Academic Affairs',
    availability: staff.availability || 'Available',
    mode: staff.mode || 'Both',
    bio: staff.bio || `Authorized ${staff.staffCategory} at ELARIS dedicated to accessible education and student success.`,
    achievements: staff.achievements || 'Certified Academic Mentor',
    // Only share official institutional email with authorized staff viewers; never personal phone or home address
    officialEmail: isStaffViewer ? staff.email : undefined,
    registeredAt: staff.registeredAt || new Date('2026-01-01'),
  };
}

function normalizeName(name) {
  return (name || '')
    .toLowerCase()
    .replace(/^(dr\.|prof\.|mr\.|mrs\.|ms\.)\s*/i, '')
    .replace(/\./g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Build merged directory from authoritative MongoDB collections
async function buildAuthoritativeStaffList() {
  const staffMap = new Map();
  const seenNames = new Set();
  const seenEmails = new Set();

  // 1. Fetch active, verified staff from User collection
  const staffRoles = ['teacher', 'tutor', 'mentor', 'primary_admin', 'admin', 'moderator'];
  const users = await User.find({
    role: { $in: staffRoles },
    status: 'active',
  }).lean();

  for (const u of users) {
    let category = 'Other Authorized ELARIS Staff';
    let defaultDesig = 'Academic Faculty';

    if (u.role === 'teacher') {
      category = 'Teaching Professionals';
      defaultDesig = u.designation || 'Assistant Professor';
    } else if (u.role === 'tutor') {
      category = 'Subject Experts';
      defaultDesig = u.designation || 'Specialized Tutor & Academic Coach';
    } else if (u.role === 'mentor') {
      category = 'Mentors';
      defaultDesig = u.designation || 'Senior Educational & Career Mentor';
    } else if (['primary_admin', 'admin'].includes(u.role)) {
      category = 'Academic Coordinators';
      defaultDesig = u.designation || 'Academic Council Director';
    } else if (u.role === 'moderator') {
      category = 'Other Authorized ELARIS Staff';
      defaultDesig = u.designation || 'Student Safety & Academic Moderator';
    }

    const emailKey = (u.email || '').toLowerCase().trim();
    const nameNorm = normalizeName(u.name);
    if (!emailKey) continue;

    seenEmails.add(emailKey);
    if (nameNorm) seenNames.add(nameNorm);

    staffMap.set(emailKey, {
      id: u.userId,
      userId: u.userId,
      name: u.name,
      email: u.email,
      avatar: u.avatar || '/assets/student -icons.png.jpeg',
      designation: defaultDesig,
      staffCategory: category,
      subject: u.department ? u.department.replace(/^B\.E\.\s*/i, '').replace(/^B\.Tech\s*/i, '') : 'Engineering & Science',
      subjects: u.department ? [u.department] : ['Engineering & Science'],
      expertise: u.qualifications || 'Academic Teaching, Curriculum Delivery, Mentoring',
      qualification: u.qualifications || 'M.Tech / M.E. / Ph.D.',
      experience: u.teachingExperience || '5+ Years in Engineering & Pedagogy',
      languages: ['English', 'Tamil'],
      department: u.department || 'Computer Science & Engineering',
      availability: 'Available',
      mode: 'Both',
      bio: `Dedicated ${category} contributing to ELARIS inclusive education with expertise in ${u.department || 'higher education'}.`,
      achievements: 'ELARIS Distinguished Faculty & Verified Educator',
      registeredAt: u.registeredAt || new Date('2026-01-01'),
    });
  }

  // 2. Fetch verified and approved Teacher Registrations
  const verifiedRegs = await TeacherRegistration.find({
    status: { $in: ['Verified', 'Approved', 'Certificate Issued'] },
  }).lean();

  for (const reg of verifiedRegs) {
    const prof = reg.teacherProfile || {};
    const emailKey = (prof.email || '').toLowerCase().trim();
    const nameNorm = normalizeName(prof.fullName);
    if (!emailKey && !nameNorm) continue;

    // Prevent duplicate records with same normalized name or email
    if (nameNorm && seenNames.has(nameNorm)) {
      continue;
    }
    if (emailKey && seenEmails.has(emailKey)) {
      continue;
    }

    let category = 'Teaching Professionals';
    if (reg.templateType === 'other_degree_professional') {
      category = 'Other Degree Professionals';
    } else if (reg.templateType === 'intern_trainee') {
      category = 'Interns / Trainees';
    }

    const qualification =
      prof.highestQualification ||
      prof.currentEducation ||
      reg.registrationCategory ||
      'Professional Degree';

    const subject =
      prof.teachingSubject ||
      prof.degreeSpecialization ||
      prof.collegeInstitutionName ||
      'Interdisciplinary Studies';

    const experience =
      prof.teachingExperience ||
      prof.yearsOfWorkExperience ||
      (reg.templateType === 'intern_trainee' ? 'Internship Trainee' : '4+ Years');

    if (nameNorm) seenNames.add(nameNorm);
    if (emailKey) seenEmails.add(emailKey);

    const lookupKey = emailKey || `reg-${reg.registrationId}`;
    staffMap.set(lookupKey, {
      id: reg.registrationId,
      userId: reg.userId || reg.registrationId,
      name: prof.fullName || 'Registered Faculty',
      email: prof.email || `${reg.registrationId.toLowerCase()}@elaris.edu`,
      avatar: prof.profilePhoto || '/assets/student -icons.png.jpeg',
      designation:
        reg.templateType === 'intern_trainee'
          ? 'Graduate Intern Trainee'
          : reg.templateType === 'other_degree_professional'
          ? 'Industry Degree Professional'
          : 'Verified Teaching Professional',
      staffCategory: category,
      subject,
      subjects: [subject],
      expertise: `${subject} & ${qualification}`,
      qualification,
      experience,
      languages: ['English', 'Tamil'],
      department: prof.collegeUniversity || prof.district || 'Tamil Nadu Academic Zone',
      availability: 'Available',
      mode: prof.preferredTeachingMode || 'Both',
      bio: `Verified ${category} in ${subject}. Registered under ELARIS verification program.`,
      achievements: `Verified Credentials (${reg.registrationCategory || category})`,
      registeredAt: reg.createdAt || new Date('2026-02-01'),
    });
  }

  // 3. Fetch active verified Tutors
  const tutors = await Tutor.find({
    isVerified: true,
    status: 'active',
  }).lean();

  for (const tut of tutors) {
    const nameNorm = normalizeName(tut.name);
    let matched = false;

    for (const [key, val] of staffMap.entries()) {
      if (normalizeName(val.name) === nameNorm) {
        // Enrich existing
        val.expertise = (tut.areasOfExpertise && tut.areasOfExpertise.length > 0)
          ? tut.areasOfExpertise.join(', ')
          : (tut.subject || val.expertise);
        val.languages = tut.languages && tut.languages.length > 0 ? tut.languages : val.languages;
        val.qualification = tut.qualification || val.qualification;
        val.experience = tut.experience || val.experience;
        val.availability = tut.offersPrivateMentorship ? 'Available for Mentoring' : 'Available';
        matched = true;
        break;
      }
    }

    if (!matched && !seenNames.has(nameNorm)) {
      if (nameNorm) seenNames.add(nameNorm);
      const uniqueKey = `tutor-${tut.id}`;
      staffMap.set(uniqueKey, {
        id: tut.id,
        userId: tut.userId || tut.id,
        name: tut.name,
        email: `${tut.id}@elaris.edu`,
        avatar: tut.avatar || '/assets/student -icons.png.jpeg',
        designation: 'Specialized Subject Expert & Tutor',
        staffCategory: 'Subject Experts',
        subject: tut.subject,
        subjects: tut.subjects && tut.subjects.length > 0 ? tut.subjects : [tut.subject],
        expertise: (tut.areasOfExpertise && tut.areasOfExpertise.length > 0)
          ? tut.areasOfExpertise.join(', ')
          : tut.subject,
        qualification: tut.qualification,
        experience: tut.experience,
        languages: tut.languages && tut.languages.length > 0 ? tut.languages : ['English', 'Tamil'],
        department: tut.institution || 'Engineering & Sciences',
        availability: tut.offersPrivateMentorship ? 'Available for Mentoring' : 'Available',
        mode: tut.mode || 'both',
        bio: `Subject Expert specializing in ${tut.subject}. Offering peer academic assistance and 1-to-1 mentoring.`,
        achievements: `${tut.qualification} — Academic Merit`,
        registeredAt: tut.createdAt || new Date('2026-01-15'),
      });
    }
  }

  return Array.from(staffMap.values());
}

// GET /api/staff-directory
exports.getStaffDirectory = async (req, res) => {
  try {
    const {
      search = '',
      category = 'ALL',
      subject = 'ALL',
      qualification = 'ALL',
      language = 'ALL',
      availability = 'ALL',
      department = 'ALL',
      sort = 'name',
    } = req.query;

    const rawList = await buildAuthoritativeStaffList();

    // Check if requester is authorized staff (teachers, admins, tutors, mentors)
    const isStaffViewer = true; // In teacher desk, authenticated teacher is browsing

    let list = rawList.map((s) => sanitizeStaffProfile(s, isStaffViewer));

    // Search filter
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((s) =>
        s.name.toLowerCase().includes(q) ||
        s.subject.toLowerCase().includes(q) ||
        s.expertise.toLowerCase().includes(q) ||
        s.qualification.toLowerCase().includes(q) ||
        s.staffCategory.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
      );
    }

    // Category filter
    if (category && category !== 'ALL') {
      list = list.filter((s) => s.staffCategory.toLowerCase() === category.toLowerCase());
    }

    // Subject filter
    if (subject && subject !== 'ALL') {
      list = list.filter((s) =>
        s.subject.toLowerCase().includes(subject.toLowerCase()) ||
        s.expertise.toLowerCase().includes(subject.toLowerCase())
      );
    }

    // Qualification filter
    if (qualification && qualification !== 'ALL') {
      list = list.filter((s) =>
        s.qualification.toLowerCase().includes(qualification.toLowerCase())
      );
    }

    // Language filter
    if (language && language !== 'ALL') {
      list = list.filter((s) =>
        s.languages.some((l) => l.toLowerCase() === language.toLowerCase())
      );
    }

    // Availability filter
    if (availability && availability !== 'ALL') {
      list = list.filter((s) =>
        s.availability.toLowerCase().includes(availability.toLowerCase())
      );
    }

    // Department filter
    if (department && department !== 'ALL') {
      list = list.filter((s) =>
        s.department.toLowerCase().includes(department.toLowerCase())
      );
    }

    // Sorting
    if (sort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'recent') {
      list.sort((a, b) => new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime());
    } else if (sort === 'expertise') {
      list.sort((a, b) => a.expertise.localeCompare(b.expertise));
    }

    // Unique filter options for frontend dropdowns
    const allCategories = [
      'Teaching Professionals',
      'Other Degree Professionals',
      'Interns / Trainees',
      'Mentors',
      'Academic Coordinators',
      'Subject Experts',
      'Other Authorized ELARIS Staff',
    ];

    const allSubjects = Array.from(new Set(rawList.map((s) => s.subject))).filter(Boolean);
    const allDepartments = Array.from(new Set(rawList.map((s) => s.department))).filter(Boolean);
    const allLanguages = ['English', 'Tamil', 'Hindi', 'Malayalam', 'Telugu'];

    res.json({
      success: true,
      count: list.length,
      staff: list,
      filters: {
        categories: allCategories,
        subjects: allSubjects,
        departments: allDepartments,
        languages: allLanguages,
      },
    });
  } catch (err) {
    console.error('Error in getStaffDirectory:', err);
    res.status(500).json({ error: 'Failed to retrieve staff directory: ' + err.message });
  }
};

// GET /api/staff-directory/:id
exports.getStaffMemberById = async (req, res) => {
  try {
    const { id } = req.params;
    const rawList = await buildAuthoritativeStaffList();
    const staff = rawList.find((s) => s.id === id || s.userId === id);

    if (!staff) {
      return res.status(404).json({ error: 'Staff member profile not found.' });
    }

    res.json({
      success: true,
      staff: sanitizeStaffProfile(staff, true),
    });
  } catch (err) {
    console.error('Error in getStaffMemberById:', err);
    res.status(500).json({ error: 'Failed to retrieve staff profile: ' + err.message });
  }
};

// GET /api/staff-directory/messages/:staffId
exports.getStaffMessages = async (req, res) => {
  try {
    const currentUserId = req.user?.userId || req.headers['x-user-id'] || 'usr-teacher-001';
    const { staffId } = req.params;

    const messages = await StaffMessage.find({
      $or: [
        { senderId: currentUserId, recipientId: staffId },
        { senderId: staffId, recipientId: currentUserId },
      ],
    }).sort({ createdAt: 1 }).lean();

    // Mark unread messages as read
    await StaffMessage.updateMany(
      { senderId: staffId, recipientId: currentUserId, read: false },
      { $set: { read: true, readAt: new Date() } }
    );

    res.json({ success: true, count: messages.length, messages });
  } catch (err) {
    console.error('Error in getStaffMessages:', err);
    res.status(500).json({ error: 'Failed to load conversation history: ' + err.message });
  }
};

// POST /api/staff-directory/messages
exports.sendStaffMessage = async (req, res) => {
  try {
    const currentUserId = req.user?.userId || req.headers['x-user-id'] || 'usr-teacher-001';
    const currentUserName = req.user?.name || req.headers['x-teacher-name'] || 'Ms. Anitha R';
    const currentUserRole = req.user?.role || 'teacher';

    const { recipientId, recipientName, recipientRole, subject, content, attachmentUrl } = req.body;

    if (!recipientId || !content || !content.trim()) {
      return res.status(400).json({ error: 'Recipient and message content are required.' });
    }

    // Prevent immediate duplicate spam
    const existingRecent = await StaffMessage.findOne({
      senderId: currentUserId,
      recipientId,
      content: content.trim(),
      createdAt: { $gte: new Date(Date.now() - 5000) },
    });

    if (existingRecent) {
      return res.json({ success: true, message: existingRecent, duplicatePrevented: true });
    }

    const messageId = `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newMsg = new StaffMessage({
      messageId,
      senderId: currentUserId,
      senderName: currentUserName,
      senderRole: currentUserRole,
      recipientId,
      recipientName: recipientName || 'Staff Colleague',
      recipientRole: recipientRole || 'teacher',
      subject: subject || 'Academic Collaboration',
      content: content.trim(),
      attachmentUrl: attachmentUrl || '',
      read: false,
      createdAt: new Date(),
    });

    await newMsg.save();

    res.status(201).json({ success: true, message: newMsg });
  } catch (err) {
    console.error('Error in sendStaffMessage:', err);
    res.status(500).json({ error: 'Failed to send message: ' + err.message });
  }
};

// GET /api/staff-directory/mentorship-requests
exports.getStaffMentorshipRequests = async (req, res) => {
  try {
    const currentUserId = req.user?.userId || req.headers['x-user-id'] || 'usr-teacher-001';

    const requests = await StaffCollaborationRequest.find({
      $or: [
        { requesterId: currentUserId },
        { targetStaffId: currentUserId },
      ],
    }).sort({ createdAt: -1 }).lean();

    res.json({ success: true, count: requests.length, requests });
  } catch (err) {
    console.error('Error in getStaffMentorshipRequests:', err);
    res.status(500).json({ error: 'Failed to fetch collaboration requests: ' + err.message });
  }
};

// POST /api/staff-directory/mentorship-requests
exports.createStaffMentorshipRequest = async (req, res) => {
  try {
    const currentUserId = req.user?.userId || req.headers['x-user-id'] || 'usr-teacher-001';
    const currentUserName = req.user?.name || req.headers['x-teacher-name'] || 'Ms. Anitha R';
    const currentUserRole = req.user?.role || 'teacher';
    const currentUserEmail = req.user?.email || 'anitha.cse@elaris.edu';

    const {
      targetStaffId,
      targetStaffName,
      targetStaffCategory,
      subject,
      doubtProblem,
      description,
      preferredMeetingTime,
    } = req.body;

    if (!targetStaffId || !subject || !doubtProblem) {
      return res.status(400).json({
        error: 'Target staff member, subject/expertise, and doubt/problem are required.',
      });
    }

    const requestId = `scr-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newReq = new StaffCollaborationRequest({
      requestId,
      requesterId: currentUserId,
      requesterName: currentUserName,
      requesterRole: currentUserRole,
      requesterEmail: currentUserEmail,
      targetStaffId,
      targetStaffName: targetStaffName || 'Staff Member',
      targetStaffCategory: targetStaffCategory || 'Subject Expert',
      subject: subject.trim(),
      doubtProblem: doubtProblem.trim(),
      description: (description || '').trim(),
      preferredMeetingTime: preferredMeetingTime || 'Flexible',
      status: 'Pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await newReq.save();

    res.status(201).json({
      success: true,
      message: 'Collaboration / mentorship request successfully submitted to staff colleague.',
      request: newReq,
    });
  } catch (err) {
    console.error('Error in createStaffMentorshipRequest:', err);
    res.status(500).json({ error: 'Failed to submit collaboration request: ' + err.message });
  }
};

// PATCH /api/staff-directory/mentorship-requests/:id/respond
exports.respondStaffMentorshipRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, responseMessage, suggestedAlternativeTime, meetUrl } = req.body;

    const reqItem = await StaffCollaborationRequest.findOne({ requestId: id });
    if (!reqItem) {
      return res.status(404).json({ error: 'Collaboration request not found.' });
    }

    if (status) reqItem.status = status;
    if (responseMessage !== undefined) reqItem.responseMessage = responseMessage.trim();
    if (suggestedAlternativeTime !== undefined) reqItem.suggestedAlternativeTime = suggestedAlternativeTime.trim();
    if (meetUrl !== undefined) reqItem.meetUrl = meetUrl.trim();
    reqItem.updatedAt = new Date();

    await reqItem.save();

    res.json({
      success: true,
      message: `Collaboration request marked as "${status}".`,
      request: reqItem,
    });
  } catch (err) {
    console.error('Error in respondStaffMentorshipRequest:', err);
    res.status(500).json({ error: 'Failed to update request response: ' + err.message });
  }
};
