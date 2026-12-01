const Class = require('../models/Class');
const Enrollment = require('../models/Enrollment');
const PublicClassroom = require('../models/PublicClassroom');
const PrivateClassroom = require('../models/PrivateClassroom');

// GET /api/classes/public
// Returns ONLY published, active, non-demo, non-deleted public classrooms (guaranteed single unique card per classroom)
exports.getPublicClasses = async (req, res) => {
  try {
    const { q, subject, department, mode } = req.query;
    const filter = {
      isPublic: true,
      status: 'published',
      isDemoData: { $ne: true },
      isDeleted: { $ne: true },
    };

    if (subject && subject !== 'all') {
      filter.subject = subject;
    }
    if (department && department !== 'all') {
      filter.department = department;
    }
    if (mode && mode !== 'all') {
      filter.mode = mode;
    }
    if (q) {
      const regex = new RegExp(q, 'i');
      filter.$or = [
        { className: regex },
        { subject: regex },
        { teacher: regex },
        { department: regex },
        { description: regex },
        { day: regex },
      ];
    }

    const rawClasses = await Class.find(filter).sort({ publishedAt: -1, createdAt: -1 });

    // Robust deduplication:
    // 1. By unique classroom ID (cls.id || cls._id)
    // 2. By unique teacher-assignment signature (teacher + subject + day + startTime + department)
    const seenIds = new Set();
    const seenSignatures = new Set();
    const uniqueClasses = [];

    for (const cls of rawClasses) {
      const classId = String(cls.id || cls._id);
      if (seenIds.has(classId)) {
        continue;
      }

      const sig = `${(cls.teacher || '').trim().toLowerCase()}__${(cls.subject || '').trim().toLowerCase()}__${(cls.day || '').trim().toLowerCase()}__${(cls.startTime || '').trim().toLowerCase()}__${(cls.department || '').trim().toLowerCase()}`;

      if (seenSignatures.has(sig)) {
        // Duplicate teacher-assignment record in DB: mark archived so it does not recur
        Class.updateOne({ _id: cls._id }, { $set: { isDeleted: true, status: 'archived' } }).catch(() => {});
        continue;
      }

      seenIds.add(classId);
      seenSignatures.add(sig);

      // Deduplicate learning materials within the classroom
      const plainObj = cls.toObject ? cls.toObject() : cls;
      if (Array.isArray(plainObj.learningMaterials)) {
        // Merge any uploaded materials for this classroom
        try {
          const teacherStudyMaterialsController = require('./teacherStudyMaterialsController');
          if (teacherStudyMaterialsController.getMaterialsForClassroom) {
            const extra = teacherStudyMaterialsController.getMaterialsForClassroom(cls.id);
            extra.forEach((em) => {
              if (!plainObj.learningMaterials.some((m) => (typeof m === 'string' ? m : m.title) === em.title)) {
                plainObj.learningMaterials.push({
                  title: em.title,
                  url: em.fileUrl,
                  type: em.materialType,
                });
              }
            });
          }
        } catch (mErr) {}

        const seenMats = new Set();
        plainObj.learningMaterials = plainObj.learningMaterials.filter((m) => {
          const title = typeof m === 'string' ? m.trim() : (m.title || '').trim();
          if (!title || seenMats.has(title.toLowerCase())) return false;
          seenMats.add(title.toLowerCase());
          return true;
        });
      }

      // Sync accurate enrolled count from Enrollment collection
      const activeEnrollments = await Enrollment.countDocuments({ classId: cls.id });
      if (activeEnrollments > plainObj.enrolled) {
        plainObj.enrolled = activeEnrollments;
      }

      uniqueClasses.push(plainObj);
    }

    res.json({ success: true, classes: uniqueClasses });
  } catch (err) {
    console.error('Error fetching public classes:', err);
    res.status(500).json({ error: 'Failed to retrieve classes from database.' });
  }
};

// POST /api/classes/public
// Allows authenticated teachers to create and publish/assign a public classroom
// Automatically prevents duplicate records if an identical class exists
exports.createPublicClass = async (req, res) => {
  try {
    const {
      className,
      teacher,
      teacherId,
      subject,
      department,
      grade,
      description,
      targetAudience,
      learningMaterials,
      day,
      startTime,
      endTime,
      capacity,
      mode,
      meetUrl,
      status = 'published',
    } = req.body;

    if (!teacher || !subject || !department || !day || !startTime || !endTime) {
      return res.status(400).json({ error: 'Please fill in all mandatory classroom details.' });
    }

    const capNum = parseInt(capacity, 10);
    if (isNaN(capNum) || capNum <= 0) {
      return res.status(400).json({ error: 'Classroom capacity must be greater than 0.' });
    }

    let validMeetUrl = null;
    let hasValidMeetUrl = false;
    if (meetUrl && typeof meetUrl === 'string' && meetUrl.trim().startsWith('https://meet.google.com/')) {
      validMeetUrl = meetUrl.trim();
      hasValidMeetUrl = true;
    }

    // Process & deduplicate learning materials
    const materialsSet = new Set();
    const materials = Array.isArray(learningMaterials)
      ? learningMaterials.map((m) => {
          if (typeof m === 'string') {
            return { title: m.trim(), type: 'Document', url: '', uploadedAt: new Date() };
          }
          return {
            title: m.title ? m.title.trim() : 'Learning Material',
            type: m.type || 'Document',
            url: m.url || '',
            uploadedAt: new Date(),
          };
        }).filter((m) => {
          const t = m.title.toLowerCase();
          if (m.title.length === 0 || materialsSet.has(t)) return false;
          materialsSet.add(t);
          return true;
        })
      : [];

    const isPublished = status !== 'draft';

    // DUPLICATE PREVENTION:
    // Check if an existing, active class with the same teacher, subject, department, day, and startTime exists
    const teacherRegex = new RegExp(`^${teacher.trim()}$`, 'i');
    const subjectRegex = new RegExp(`^${subject.trim()}$`, 'i');
    const deptRegex = new RegExp(`^${department.trim()}$`, 'i');
    const dayRegex = new RegExp(`^${day.trim()}$`, 'i');
    const startTimeRegex = new RegExp(`^${startTime.trim()}$`, 'i');

    const existingClass = await Class.findOne({
      teacher: teacherRegex,
      subject: subjectRegex,
      department: deptRegex,
      day: dayRegex,
      startTime: startTimeRegex,
      isDeleted: { $ne: true },
    });

    if (existingClass) {
      // Update existing record rather than creating duplicate classroom
      existingClass.className = className ? className.trim() : existingClass.className;
      existingClass.teacher = teacher.trim();
      if (teacherId) existingClass.teacherId = teacherId;
      existingClass.grade = grade ? grade.trim() : existingClass.grade;
      existingClass.description = description !== undefined ? description.trim() : existingClass.description;
      existingClass.targetAudience = targetAudience || existingClass.targetAudience;
      if (materials.length > 0) existingClass.learningMaterials = materials;
      existingClass.endTime = endTime.trim();
      existingClass.capacity = capNum;
      existingClass.mode = mode || existingClass.mode;
      if (validMeetUrl !== null) {
        existingClass.meetUrl = validMeetUrl;
        existingClass.hasValidMeetUrl = hasValidMeetUrl;
      }
      existingClass.status = isPublished ? 'published' : 'draft';
      existingClass.isPublic = true;
      existingClass.updatedAt = new Date();
      await existingClass.save();

      return res.status(200).json({
        success: true,
        message: 'Existing classroom updated with latest schedule and details.',
        class: existingClass,
      });
    }

    const newClass = await Class.create({
      id: `cls-${Date.now()}`,
      className: className ? className.trim() : subject.trim(),
      teacher: teacher.trim(),
      teacherId: teacherId || '',
      subject: subject.trim(),
      department: department.trim(),
      grade: grade ? grade.trim() : 'All Years',
      description: description ? description.trim() : '',
      targetAudience: targetAudience || 'All Eligible Students',
      learningMaterials: materials,
      day: day.trim(),
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      capacity: capNum,
      enrolled: 0,
      mode: mode || 'online',
      meetUrl: validMeetUrl,
      hasValidMeetUrl,
      status: isPublished ? 'published' : 'draft',
      isPublic: true,
      isDemoData: false,
      isDeleted: false,
      createdAt: new Date(),
      publishedAt: isPublished ? new Date() : null,
      updatedAt: new Date(),
    });

    res.status(201).json({ success: true, class: newClass });
  } catch (err) {
    console.error('Error creating public class:', err);
    res.status(500).json({ error: 'Database error creating public class.' });
  }
};

// GET /api/classes/teacher/my-classes
// Returns classes created by a teacher for management in Teacher Portal
exports.getTeacherClasses = async (req, res) => {
  try {
    const { teacherId, teacher } = req.query;
    const filter = { isDeleted: { $ne: true } };

    if (teacherId && teacher) {
      filter.$or = [{ teacherId }, { teacher }];
    } else if (teacherId) {
      filter.teacherId = teacherId;
    } else if (teacher) {
      filter.teacher = teacher;
    }

    const classes = await Class.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, classes });
  } catch (err) {
    console.error('Error fetching teacher classes:', err);
    res.status(500).json({ error: 'Database error fetching teacher classes.' });
  }
};

// GET /api/classes/:id
exports.getClassById = async (req, res) => {
  try {
    const { id } = req.params;
    const target = await Class.findOne({ id, isDeleted: { $ne: true } });
    if (!target) return res.status(404).json({ error: 'Class not found.' });

    // Students cannot view unpublished or draft classes directly
    const userRole = req.headers['x-user-role'];
    if (userRole === 'student' && target.status !== 'published') {
      return res.status(403).json({ error: 'This class has not been published by the instructor.' });
    }

    res.json({ success: true, class: target });
  } catch (err) {
    res.status(500).json({ error: 'Database error fetching class.' });
  }
};

// PUT /api/classes/:id
// Teacher updates class details
exports.updateClass = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body, updatedAt: new Date() };

    if (updateData.capacity) {
      updateData.capacity = parseInt(updateData.capacity, 10);
    }
    if (updateData.meetUrl) {
      if (typeof updateData.meetUrl === 'string' && updateData.meetUrl.trim().startsWith('https://meet.google.com/')) {
        updateData.meetUrl = updateData.meetUrl.trim();
        updateData.hasValidMeetUrl = true;
      } else {
        updateData.meetUrl = null;
        updateData.hasValidMeetUrl = false;
      }
    }

    const updated = await Class.findOneAndUpdate({ id }, updateData, { new: true });
    if (!updated) return res.status(404).json({ error: 'Class not found.' });

    res.json({ success: true, class: updated });
  } catch (err) {
    console.error('Error updating class:', err);
    res.status(500).json({ error: 'Database error updating class.' });
  }
};

// PATCH /api/classes/:id/status
// Toggle class between published and unpublished
exports.toggleClassStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const target = await Class.findOne({ id });
    if (!target) return res.status(404).json({ error: 'Class not found.' });

    const newStatus = status || (target.status === 'published' ? 'unpublished' : 'published');
    target.status = newStatus;
    if (newStatus === 'published' && !target.publishedAt) {
      target.publishedAt = new Date();
    }
    target.updatedAt = new Date();
    await target.save();

    res.json({ success: true, class: target, status: newStatus });
  } catch (err) {
    res.status(500).json({ error: 'Database error updating status.' });
  }
};

// DELETE /api/classes/:id
// Deletes classroom and associated enrollments
exports.deleteClass = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Class.findOneAndDelete({ id });
    if (!deleted) return res.status(404).json({ error: 'Class not found.' });

    await Enrollment.deleteMany({ classId: id });
    res.json({ success: true, message: 'Classroom deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Database error deleting classroom.' });
  }
};

// GET /api/classes/enrollments
exports.getEnrollments = async (req, res) => {
  try {
    let studentId = req.query.studentId;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      try {
        const { verifyAccessToken } = require('../utils/auth');
        const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
        if (decoded && decoded.userId) {
          studentId = decoded.userId;
        }
      } catch (e) {}
    }

    let filter = {};
    if (studentId) {
      const User = require('../models/User');
      const user = await User.findOne({
        $or: [{ userId: studentId }, { studentId }, { portalLearnerId: studentId }],
      });
      const ids = new Set([studentId]);
      if (user) {
        if (user.userId) ids.add(user.userId);
        if (user.studentId) ids.add(user.studentId);
        if (user.portalLearnerId) ids.add(user.portalLearnerId);
      }
      filter = { studentId: { $in: Array.from(ids) } };
    }
    const rawEnrollments = await Enrollment.find(filter).sort({ enrolledAt: -1 });

    // Deduplicate enrollments by classId + studentId
    const seen = new Set();
    const enrollments = [];
    for (const e of rawEnrollments) {
      const key = `${e.classId}__${e.studentId}`;
      if (!seen.has(key)) {
        seen.add(key);
        enrollments.push(e);
      }
    }

    res.json({ success: true, enrollments });
  } catch (err) {
    res.status(500).json({ error: 'Database error fetching enrollments.' });
  }
};

// POST /api/classes/enroll
exports.enrollClass = async (req, res) => {
  try {
    const { classId } = req.body;
    let studentId = req.body.studentId;
    let studentName = req.body.studentName;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      try {
        const { verifyAccessToken } = require('../utils/auth');
        const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
        if (decoded && decoded.userId) {
          studentId = decoded.userId;
          studentName = decoded.name || studentName;
        }
      } catch (e) {}
    }
    if (!studentId) studentId = 'student-001';
    if (!studentName) studentName = 'Student';

    if (!classId) return res.status(400).json({ error: 'Class ID is required.' });

    const mongoose = require('mongoose');
    const query = mongoose.Types.ObjectId.isValid(classId)
      ? { $or: [{ id: classId }, { _id: classId }], isDeleted: { $ne: true } }
      : { id: classId, isDeleted: { $ne: true } };

    const targetClass = await Class.findOne(query);
    if (!targetClass) return res.status(404).json({ error: 'Class not found.' });

    if (targetClass.status !== 'published') {
      return res.status(400).json({ error: 'This class is currently not open for enrollment.' });
    }

    const existing = await Enrollment.findOne({
      classId: targetClass.id,
      studentId,
    });

    const currentCount = await Enrollment.countDocuments({ classId: targetClass.id });

    if (existing) {
      return res.json({
        success: true,
        alreadyEnrolled: true,
        message: 'Already enrolled in this class.',
        enrolledCount: currentCount,
        capacity: targetClass.capacity,
      });
    }

    if (targetClass.capacity && currentCount >= targetClass.capacity) {
      return res.status(400).json({ error: 'This class has reached maximum capacity.' });
    }

    const enrollment = await Enrollment.create({
      id: `enr-${Date.now()}`,
      classId: targetClass.id,
      studentId,
      studentName,
      enrolledAt: new Date(),
    });

    const newEnrolledCount = currentCount + 1;
    targetClass.enrolled = newEnrolledCount;
    await targetClass.save();

    res.json({
      success: true,
      message: 'Successfully enrolled!',
      enrollment,
      enrolledCount: newEnrolledCount,
      capacity: targetClass.capacity,
    });
  } catch (err) {
    res.status(500).json({ error: 'Database error processing enrollment.' });
  }
};

// GET /api/classes/public-classroom
exports.getPublicClassroom = async (req, res) => {
  try {
    let classroom = await PublicClassroom.findOne({ key: 'primary' });
    if (!classroom) classroom = await PublicClassroom.create({ key: 'primary' });
    res.json({ success: true, classroom });
  } catch (err) {
    res.status(500).json({ error: 'Database error fetching public classroom.' });
  }
};

// POST /api/classes/public-classroom/meet-url
exports.updateMeetUrl = async (req, res) => {
  try {
    const { meetUrl } = req.body;
    let classroom = await PublicClassroom.findOne({ key: 'primary' });
    if (!classroom) classroom = new PublicClassroom({ key: 'primary' });

    if (meetUrl && typeof meetUrl === 'string' && meetUrl.trim().startsWith('https://meet.google.com/')) {
      classroom.meetUrl = meetUrl.trim();
      classroom.hasConfiguredMeetUrl = true;
    } else {
      classroom.meetUrl = null;
      classroom.hasConfiguredMeetUrl = false;
    }
    classroom.updatedAt = new Date();
    await classroom.save();

    res.json({ success: true, classroom });
  } catch (err) {
    res.status(500).json({ error: 'Database error updating Google Meet link.' });
  }
};

// ─────────────────────────────────────────────────────────────
// TEACHER PRIVATE CLASSROOM MANAGEMENT
// ─────────────────────────────────────────────────────────────

// GET /api/classes/teacher/private-classes
exports.getTeacherPrivateClasses = async (req, res) => {
  try {
    const { teacherId, teacher } = req.query;
    const filter = { isDeleted: { $ne: true } };

    if (teacherId && teacher) {
      filter.$or = [{ teacherId }, { teacherName: teacher }];
    } else if (teacherId) {
      filter.teacherId = teacherId;
    } else if (teacher) {
      filter.teacherName = teacher;
    }

    const classrooms = await PrivateClassroom.find(filter).sort({ createdAt: -1 });

    // Attach accurate metrics
    const list = classrooms.map((c) => {
      const obj = c.toObject();
      obj.enrolledCount = (obj.members || []).length;
      obj.availableSeats = Math.max(0, (obj.capacity || 40) - obj.enrolledCount);
      return obj;
    });

    res.json({ success: true, classes: list });
  } catch (err) {
    console.error('Error fetching teacher private classes:', err);
    res.status(500).json({ error: 'Database error fetching private classrooms.' });
  }
};

// POST /api/classes/teacher/private-classes
exports.createTeacherPrivateClass = async (req, res) => {
  try {
    const {
      className,
      teacher,
      teacherId,
      subject,
      department,
      academicYear,
      description,
      schedule,
      capacity,
      meetUrl,
      materials,
      customCode,
    } = req.body;

    if (!className || !teacher || !subject || !department) {
      return res.status(400).json({ error: 'Classroom name, teacher, subject, and department are required.' });
    }

    // Generate unique code if not provided
    const prefix = (subject || 'ELARIS').replace(/[^a-zA-Z]/g, '').substr(0, 4).toUpperCase();
    let code = customCode ? customCode.trim().toUpperCase() : `ELARIS-${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Ensure code uniqueness
    let existingCode = await PrivateClassroom.findOne({ code });
    while (existingCode) {
      code = `ELARIS-${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
      existingCode = await PrivateClassroom.findOne({ code });
    }

    const classId = `pvt-${Date.now()}`;
    const validMeet = meetUrl && meetUrl.trim().startsWith('https://meet.google.com/') ? meetUrl.trim() : null;

    const materialsList = Array.isArray(materials) ? materials : (
      typeof materials === 'string'
        ? materials.split(',').map((s) => s.trim()).filter(Boolean).map((t) => ({ title: t, type: 'Document' }))
        : []
    );

    const newPrivateClass = await PrivateClassroom.create({
      classId,
      code,
      className: className.trim(),
      subject: subject.trim(),
      teacherName: teacher.trim(),
      teacherId: teacherId || '',
      department: department.trim(),
      academicYear: academicYear || '2025-2026',
      description: description ? description.trim() : '',
      capacity: parseInt(capacity, 10) || 40,
      schedule: schedule || 'Mondays & Wednesdays (10:00 AM – 11:30 AM)',
      status: 'ACTIVE',
      members: [],
      enrollments: [],
      meetUrl: validMeet,
      hasValidMeetUrl: !!validMeet,
      learningMaterials: materialsList,
      assignments: [],
      announcements: [{
        title: 'Welcome to Private Classroom',
        message: `Welcome to ${className.trim()}! Please review the syllabus and schedule.`,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      }],
      isDeleted: false,
      createdAt: new Date(),
    });

    res.status(201).json({ success: true, classroom: newPrivateClass });
  } catch (err) {
    console.error('Error creating private class:', err);
    res.status(500).json({ error: 'Database error creating private classroom.' });
  }
};

// POST /api/classes/teacher/private-classes/:classId/regenerate-code
exports.regenerateInviteCode = async (req, res) => {
  try {
    const { classId } = req.params;
    const target = await PrivateClassroom.findOne({ classId });
    if (!target) return res.status(404).json({ error: 'Classroom not found.' });

    const prefix = (target.subject || 'ELARIS').replace(/[^a-zA-Z]/g, '').substr(0, 4).toUpperCase();
    const newCode = `ELARIS-${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;

    target.code = newCode;
    target.updatedAt = new Date();
    await target.save();

    res.json({ success: true, message: `New invitation code generated: ${newCode}`, code: newCode });
  } catch (err) {
    res.status(500).json({ error: 'Database error regenerating code.' });
  }
};

// PATCH /api/classes/teacher/private-classes/:classId/status
exports.togglePrivateClassStatus = async (req, res) => {
  try {
    const { classId } = req.params;
    const { status } = req.body;
    const target = await PrivateClassroom.findOne({ classId });
    if (!target) return res.status(404).json({ error: 'Classroom not found.' });

    target.status = status || (target.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
    target.updatedAt = new Date();
    await target.save();

    res.json({ success: true, message: `Classroom status updated to ${target.status}`, status: target.status });
  } catch (err) {
    res.status(500).json({ error: 'Database error updating status.' });
  }
};
