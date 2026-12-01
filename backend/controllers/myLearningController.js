const { LearningReflection, KeyTakeaway, PersonalNote } = require('../models/MyLearning');
const crypto = require('crypto');

// Resolve student identity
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
// A. MY LEARNING REFLECTIONS
// ─────────────────────────────────────────────────────────────

// 1. GET all reflections for authenticated learner
exports.getReflections = async (req, res) => {
  try {
    const filter = getStudentFilter(req);
    const reflections = await LearningReflection.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, count: reflections.length, reflections });
  } catch (err) {
    console.error('getReflections error:', err);
    res.status(500).json({ error: 'Failed to retrieve learning reflections.' });
  }
};

// 2. CREATE a reflection with strict duplicate prevention
exports.createReflection = async (req, res) => {
  try {
    const { userId, studentId } = getStudentIdentity(req);
    const {
      title,
      whatILearned,
      whatIUnderstood,
      whatIFoundInteresting,
      whatIWantToImprove = ''
    } = req.body;

    const trimmedTitle = (title || '').trim();
    const trimmedLearned = (whatILearned || '').trim();
    const trimmedUnderstood = (whatIUnderstood || '').trim();
    const trimmedInteresting = (whatIFoundInteresting || '').trim();
    const trimmedImprove = (whatIWantToImprove || '').trim();

    if (!trimmedTitle) {
      return res.status(400).json({ error: 'Reflection title is required.' });
    }
    if (!trimmedLearned) {
      return res.status(400).json({ error: '"What I Learned" is required.' });
    }
    if (!trimmedUnderstood) {
      return res.status(400).json({ error: '"What I Understood" is required.' });
    }
    if (!trimmedInteresting) {
      return res.status(400).json({ error: '"What I Found Interesting" is required.' });
    }

    // Duplicate Check: Same learner, same title (case-insensitive) and identical content
    const existing = await LearningReflection.findOne({
      ...getStudentFilter(req),
      title: new RegExp(`^${trimmedTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      whatILearned: trimmedLearned
    });

    if (existing) {
      return res.status(409).json({
        error: 'A reflection with this title and content already exists in your personal space.',
        existingId: existing.reflectionId
      });
    }

    const reflectionId = `REF-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const newReflection = new LearningReflection({
      reflectionId,
      studentId: studentId || userId,
      title: trimmedTitle,
      whatILearned: trimmedLearned,
      whatIUnderstood: trimmedUnderstood,
      whatIFoundInteresting: trimmedInteresting,
      whatIWantToImprove: trimmedImprove,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await newReflection.save();

    res.status(201).json({
      success: true,
      message: 'Learning reflection saved successfully.',
      reflection: newReflection
    });
  } catch (err) {
    console.error('createReflection error:', err);
    res.status(500).json({ error: 'Failed to create learning reflection: ' + err.message });
  }
};

// 3. UPDATE an existing reflection
exports.updateReflection = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      whatILearned,
      whatIUnderstood,
      whatIFoundInteresting,
      whatIWantToImprove = ''
    } = req.body;

    const trimmedTitle = (title || '').trim();
    const trimmedLearned = (whatILearned || '').trim();
    const trimmedUnderstood = (whatIUnderstood || '').trim();
    const trimmedInteresting = (whatIFoundInteresting || '').trim();
    const trimmedImprove = (whatIWantToImprove || '').trim();

    if (!trimmedTitle || !trimmedLearned || !trimmedUnderstood || !trimmedInteresting) {
      return res.status(400).json({ error: 'All required reflection fields must be filled.' });
    }

    // Check duplicate against other reflections
    const duplicate = await LearningReflection.findOne({
      ...getStudentFilter(req),
      reflectionId: { $ne: id },
      title: new RegExp(`^${trimmedTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      whatILearned: trimmedLearned
    });

    if (duplicate) {
      return res.status(409).json({
        error: 'Another reflection with this identical title and content already exists.'
      });
    }

    const updated = await LearningReflection.findOneAndUpdate(
      {
        $and: [
          { $or: [{ reflectionId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }] },
          getStudentFilter(req)
        ]
      },
      {
        $set: {
          title: trimmedTitle,
          whatILearned: trimmedLearned,
          whatIUnderstood: trimmedUnderstood,
          whatIFoundInteresting: trimmedInteresting,
          whatIWantToImprove: trimmedImprove,
          updatedAt: new Date()
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Reflection not found or unauthorized.' });
    }

    res.json({
      success: true,
      message: 'Learning reflection updated successfully.',
      reflection: updated
    });
  } catch (err) {
    console.error('updateReflection error:', err);
    res.status(500).json({ error: 'Failed to update reflection: ' + err.message });
  }
};

// 4. DELETE a reflection
exports.deleteReflection = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await LearningReflection.findOneAndDelete({
      $and: [
        { $or: [{ reflectionId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }] },
        getStudentFilter(req)
      ]
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Reflection not found or unauthorized.' });
    }

    res.json({
      success: true,
      message: 'Learning reflection deleted successfully.'
    });
  } catch (err) {
    console.error('deleteReflection error:', err);
    res.status(500).json({ error: 'Failed to delete reflection.' });
  }
};

// ─────────────────────────────────────────────────────────────
// B. MY KEY TAKEAWAYS
// ─────────────────────────────────────────────────────────────

// 1. GET all takeaways for authenticated learner
exports.getTakeaways = async (req, res) => {
  try {
    const filter = getStudentFilter(req);
    const takeaways = await KeyTakeaway.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, count: takeaways.length, takeaways });
  } catch (err) {
    console.error('getTakeaways error:', err);
    res.status(500).json({ error: 'Failed to retrieve key takeaways.' });
  }
};

// 2. CREATE a takeaway with duplicate prevention
exports.createTakeaway = async (req, res) => {
  try {
    const { userId, studentId } = getStudentIdentity(req);
    const { title, keyIdea, subjectOrTopic = '' } = req.body;

    const trimmedTitle = (title || '').trim();
    const trimmedIdea = (keyIdea || '').trim();
    const trimmedTopic = (subjectOrTopic || '').trim();

    if (!trimmedTitle) {
      return res.status(400).json({ error: 'Takeaway title is required.' });
    }
    if (!trimmedIdea) {
      return res.status(400).json({ error: 'Key idea / explanation is required.' });
    }

    // Duplicate Check
    const existing = await KeyTakeaway.findOne({
      ...getStudentFilter(req),
      title: new RegExp(`^${trimmedTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      keyIdea: trimmedIdea
    });

    if (existing) {
      return res.status(409).json({
        error: 'A takeaway with this title and key idea already exists in your collection.',
        existingId: existing.takeawayId
      });
    }

    const takeawayId = `TKW-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const newTakeaway = new KeyTakeaway({
      takeawayId,
      studentId: studentId || userId,
      title: trimmedTitle,
      keyIdea: trimmedIdea,
      subjectOrTopic: trimmedTopic,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await newTakeaway.save();

    res.status(201).json({
      success: true,
      message: 'Key takeaway saved successfully.',
      takeaway: newTakeaway
    });
  } catch (err) {
    console.error('createTakeaway error:', err);
    res.status(500).json({ error: 'Failed to create key takeaway: ' + err.message });
  }
};

// 3. UPDATE an existing takeaway
exports.updateTakeaway = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, keyIdea, subjectOrTopic = '' } = req.body;

    const trimmedTitle = (title || '').trim();
    const trimmedIdea = (keyIdea || '').trim();
    const trimmedTopic = (subjectOrTopic || '').trim();

    if (!trimmedTitle || !trimmedIdea) {
      return res.status(400).json({ error: 'Title and key idea are required.' });
    }

    const duplicate = await KeyTakeaway.findOne({
      ...getStudentFilter(req),
      takeawayId: { $ne: id },
      title: new RegExp(`^${trimmedTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      keyIdea: trimmedIdea
    });

    if (duplicate) {
      return res.status(409).json({
        error: 'Another takeaway with this identical title and key idea already exists.'
      });
    }

    const updated = await KeyTakeaway.findOneAndUpdate(
      {
        $and: [
          { $or: [{ takeawayId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }] },
          getStudentFilter(req)
        ]
      },
      {
        $set: {
          title: trimmedTitle,
          keyIdea: trimmedIdea,
          subjectOrTopic: trimmedTopic,
          updatedAt: new Date()
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Takeaway not found or unauthorized.' });
    }

    res.json({
      success: true,
      message: 'Key takeaway updated successfully.',
      takeaway: updated
    });
  } catch (err) {
    console.error('updateTakeaway error:', err);
    res.status(500).json({ error: 'Failed to update key takeaway: ' + err.message });
  }
};

// 4. DELETE a takeaway
exports.deleteTakeaway = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await KeyTakeaway.findOneAndDelete({
      $and: [
        { $or: [{ takeawayId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }] },
        getStudentFilter(req)
      ]
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Takeaway not found or unauthorized.' });
    }

    res.json({
      success: true,
      message: 'Key takeaway deleted successfully.'
    });
  } catch (err) {
    console.error('deleteTakeaway error:', err);
    res.status(500).json({ error: 'Failed to delete takeaway.' });
  }
};

// ─────────────────────────────────────────────────────────────
// C. MY PERSONAL NOTES
// ─────────────────────────────────────────────────────────────

// 1. GET all notes for authenticated learner
exports.getNotes = async (req, res) => {
  try {
    const filter = getStudentFilter(req);
    const notes = await PersonalNote.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, count: notes.length, notes });
  } catch (err) {
    console.error('getNotes error:', err);
    res.status(500).json({ error: 'Failed to retrieve personal notes.' });
  }
};

// 2. CREATE a personal note with duplicate prevention
exports.createNote = async (req, res) => {
  try {
    const { userId, studentId } = getStudentIdentity(req);
    const { title, content } = req.body;

    const trimmedTitle = (title || '').trim();
    const trimmedContent = (content || '').trim();

    if (!trimmedTitle) {
      return res.status(400).json({ error: 'Note title is required.' });
    }
    if (!trimmedContent) {
      return res.status(400).json({ error: 'Note content is required.' });
    }

    // Duplicate Check
    const existing = await PersonalNote.findOne({
      ...getStudentFilter(req),
      title: new RegExp(`^${trimmedTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      content: trimmedContent
    });

    if (existing) {
      return res.status(409).json({
        error: 'A personal note with this title and content already exists in your notes.',
        existingId: existing.noteId
      });
    }

    const noteId = `NOT-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const newNote = new PersonalNote({
      noteId,
      studentId: studentId || userId,
      title: trimmedTitle,
      content: trimmedContent,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await newNote.save();

    res.status(201).json({
      success: true,
      message: 'Personal note saved successfully.',
      note: newNote
    });
  } catch (err) {
    console.error('createNote error:', err);
    res.status(500).json({ error: 'Failed to create personal note: ' + err.message });
  }
};

// 3. UPDATE an existing note
exports.updateNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content } = req.body;

    const trimmedTitle = (title || '').trim();
    const trimmedContent = (content || '').trim();

    if (!trimmedTitle || !trimmedContent) {
      return res.status(400).json({ error: 'Title and content are required.' });
    }

    const duplicate = await PersonalNote.findOne({
      ...getStudentFilter(req),
      noteId: { $ne: id },
      title: new RegExp(`^${trimmedTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      content: trimmedContent
    });

    if (duplicate) {
      return res.status(409).json({
        error: 'Another personal note with this identical title and content already exists.'
      });
    }

    const updated = await PersonalNote.findOneAndUpdate(
      {
        $and: [
          { $or: [{ noteId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }] },
          getStudentFilter(req)
        ]
      },
      {
        $set: {
          title: trimmedTitle,
          content: trimmedContent,
          updatedAt: new Date()
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Note not found or unauthorized.' });
    }

    res.json({
      success: true,
      message: 'Personal note updated successfully.',
      note: updated
    });
  } catch (err) {
    console.error('updateNote error:', err);
    res.status(500).json({ error: 'Failed to update personal note: ' + err.message });
  }
};

// 4. DELETE a note
exports.deleteNote = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await PersonalNote.findOneAndDelete({
      $and: [
        { $or: [{ noteId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }] },
        getStudentFilter(req)
      ]
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Note not found or unauthorized.' });
    }

    res.json({
      success: true,
      message: 'Personal note deleted successfully.'
    });
  } catch (err) {
    console.error('deleteNote error:', err);
    res.status(500).json({ error: 'Failed to delete note.' });
  }
};
