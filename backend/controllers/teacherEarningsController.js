const PaymentTransaction = require('../models/PaymentTransaction');
const PayoutRequest = require('../models/PayoutRequest');
const PlatformFinancialConfig = require('../models/PlatformFinancialConfig');
const Class = require('../models/Class');
const PrivateClassroom = require('../models/PrivateClassroom');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');
const PublicClassroomNgoPayment = require('../models/PublicClassroomNgoPayment');
const PrivateClassroomStudentPayment = require('../models/PrivateClassroomStudentPayment');
const paymentGatewayService = require('../services/paymentGatewayService');

// Helper to resolve current teacher context
const resolveTeacher = async (req) => {
  if (req.user) {
    return {
      teacherId: req.user.userId || String(req.user._id),
      teacherName: req.user.name || 'Ms. Anitha R',
      teacherEmail: req.user.email || 'anitha.cse@elaris.edu',
    };
  }
  const fallbackId = req.headers['x-user-id'] || 'usr-teacher-001';
  const user = await User.findOne({ $or: [{ userId: fallbackId }, { email: 'anitha.cse@elaris.edu' }] });
  if (user) {
    return {
      teacherId: user.userId || 'usr-teacher-001',
      teacherName: user.name || 'Ms. Anitha R',
      teacherEmail: user.email || 'anitha.cse@elaris.edu',
    };
  }
  return {
    teacherId: 'usr-teacher-001',
    teacherName: 'Ms. Anitha R',
    teacherEmail: 'anitha.cse@elaris.edu',
  };
};

/**
 * =========================================================================
 * MODULE 1: PUBLIC CLASSROOM PAYMENTS — NGO TO TEACHER
 * =========================================================================
 */

/**
 * GET /api/teacher/earnings/public-ngo
 * Retrieves public classroom NGO agreements, payment terms, and NGO-to-teacher payment history.
 * Students NEVER pay for public classrooms.
 */
exports.getPublicNgoPayments = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);

    // Find all public classes taught by this teacher
    const classes = await Class.find({
      isPublic: true,
      isDeleted: { $ne: true },
      $or: [
        { teacherId: teacher.teacherId },
        { teacher: new RegExp(teacher.teacherName, 'i') },
        { teacher: 'Ms. Anitha R' },
      ],
    });

    const classrooms = [];
    const allTransactions = [];

    for (const cls of classes) {
      const classId = cls.id || String(cls._id);

      let ngoRecord = await PublicClassroomNgoPayment.findOne({
        classroomId: classId,
      });

      // If no agreement record exists yet, return clean unconfigured agreement state
      if (!ngoRecord) {
        classrooms.push({
          classroomId: classId,
          classroomName: cls.className || cls.subject,
          subject: cls.subject,
          department: cls.department,
          assignedTeacher: teacher.teacherName,
          teachingPeriod: 'Academic Term 2025–2026',
          hasAgreement: false,
          ngoName: 'No NGO Assigned',
          agreementReference: 'No payment agreement configured',
          agreedAmount: 0,
          paymentFrequency: 'Monthly',
          amountPaid: 0,
          pendingAmount: 0,
          lastPaymentDate: null,
          agreementStatus: 'No Agreement',
          transactions: [],
        });
      } else {
        classrooms.push({
          classroomId: classId,
          classroomName: cls.className || cls.subject,
          subject: cls.subject,
          department: cls.department,
          assignedTeacher: ngoRecord.teacherName || teacher.teacherName,
          teachingPeriod: ngoRecord.teachingPeriod || 'Academic Term 2025–2026',
          hasAgreement: ngoRecord.hasAgreement,
          ngoName: ngoRecord.ngoName || 'No NGO Assigned',
          agreementReference: ngoRecord.hasAgreement ? ngoRecord.agreementReference : 'No payment agreement configured',
          agreedAmount: ngoRecord.agreedAmount || 0,
          paymentFrequency: ngoRecord.paymentFrequency || 'Monthly',
          amountPaid: ngoRecord.amountPaid || 0,
          pendingAmount: ngoRecord.pendingAmount || 0,
          lastPaymentDate: ngoRecord.lastPaymentDate,
          agreementStatus: ngoRecord.agreementStatus || (ngoRecord.hasAgreement ? 'Active' : 'No Agreement'),
          transactions: ngoRecord.transactions || [],
        });

        if (ngoRecord.transactions && ngoRecord.transactions.length > 0) {
          for (const tx of ngoRecord.transactions) {
            allTransactions.push({
              transactionId: tx.transactionId,
              ngoName: ngoRecord.ngoName,
              classroomName: cls.className || cls.subject,
              paymentPeriod: tx.paymentPeriod,
              paymentDate: tx.paymentDate,
              amount: tx.amount,
              paymentReference: tx.paymentReference,
              status: tx.status,
              notes: tx.notes,
            });
          }
        }
      }
    }

    allTransactions.sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));

    return res.json({
      success: true,
      teacher,
      data: {
        classrooms,
        paymentHistory: allTransactions,
        totalNgoIncome: classrooms.reduce((sum, c) => sum + (c.amountPaid || 0), 0),
        totalPendingNgoDisbursements: classrooms.reduce((sum, c) => sum + (c.pendingAmount || 0), 0),
      },
    });
  } catch (err) {
    console.error('getPublicNgoPayments error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * POST /api/teacher/earnings/record-ngo-payment
 * Records an authorized NGO payment to a teacher for a public classroom.
 */
exports.recordNgoPayment = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const {
      classroomId,
      ngoName = 'Tamil Nadu Digital Education Foundation (NGO Partner)',
      agreementReference = 'NGO-AGR-ELARIS-042',
      teachingPeriod = 'Academic Term 2025–2026',
      agreedAmount = 25000,
      paymentFrequency = 'Monthly',
      amount = 25000,
      paymentPeriod = 'October 2026',
      paymentReference = `NGO-NEFT-${Date.now()}`,
      status = 'Paid',
      notes = 'Monthly grant disbursement for public education services',
    } = req.body;

    const cls = await Class.findOne({ id: classroomId });

    const classroomName = cls ? (cls.className || cls.subject) : 'Data Structures and Algorithms';
    const subject = cls ? cls.subject : 'Computer Science';

    let record = await PublicClassroomNgoPayment.findOne({
      classroomId,
      teacherId: teacher.teacherId,
    });

    if (!record) {
      record = new PublicClassroomNgoPayment({
        classroomId,
        classroomName,
        subject,
        teacherId: teacher.teacherId,
        teacherName: teacher.teacherName,
        hasAgreement: true,
        ngoName,
        teachingPeriod,
        agreementReference,
        agreedAmount: Number(agreedAmount),
        paymentFrequency,
        amountPaid: 0,
        pendingAmount: Number(agreedAmount),
        agreementStatus: 'Active',
        transactions: [],
      });
    } else {
      record.hasAgreement = true;
      record.ngoName = ngoName;
      record.agreementReference = agreementReference;
      record.agreedAmount = Number(agreedAmount);
      record.teachingPeriod = teachingPeriod;
      record.paymentFrequency = paymentFrequency;
    }

    const txId = `NGO-TXN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const numAmount = Number(amount);

    record.transactions.unshift({
      transactionId: txId,
      paymentReference,
      paymentPeriod,
      paymentDate: new Date(),
      amount: numAmount,
      paymentMethod: 'Direct Bank Transfer (NEFT/RTGS)',
      status,
      notes,
    });

    if (status === 'Paid') {
      record.amountPaid = (record.amountPaid || 0) + numAmount;
      record.pendingAmount = Math.max(0, (record.agreedAmount || 0) - record.amountPaid);
      record.lastPaymentDate = new Date();
      if (record.pendingAmount === 0) {
        record.agreementStatus = 'Fully Disbursed';
      }
    }

    record.updatedAt = new Date();
    await record.save();

    return res.status(201).json({
      success: true,
      message: 'NGO public classroom payment recorded successfully',
      data: record,
    });
  } catch (err) {
    console.error('recordNgoPayment error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * =========================================================================
 * MODULE 2: PRIVATE CLASSROOM PAYMENTS — STUDENT TO TEACHER
 * =========================================================================
 */

/**
 * GET /api/teacher/earnings/private-classrooms
 * Returns all private classrooms assigned to the authenticated teacher with enrollment & fee summaries.
 */
exports.getPrivateClassroomsPaymentOverview = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);

    const privateClasses = await PrivateClassroom.find({
      isDeleted: { $ne: true },
      $or: [
        { teacherId: teacher.teacherId },
        { teacherName: new RegExp(teacher.teacherName, 'i') },
        { teacherName: 'Ms. Anitha R' },
      ],
    });

    const classrooms = [];

    for (const pcls of privateClasses) {
      const classId = pcls.classId;
      const configuredFee = 1500; // standard private course fee

      // Sync existing student payments
      const studentRecords = await PrivateClassroomStudentPayment.find({ classroomId: classId });

      // Check enrolled students from enrollments array or Enrollment model
      const enrollments = pcls.enrollments || [];
      const enrolledStudentIds = new Set(enrollments.map((e) => e.studentId));
      if (pcls.members) {
        pcls.members.forEach((m) => enrolledStudentIds.add(m));
      }

      // Ensure enrolled students exist in PrivateClassroomStudentPayment
      for (const enr of enrollments) {
        const exists = studentRecords.find((s) => s.studentId === enr.studentId);
        if (!exists) {
          const newRec = await PrivateClassroomStudentPayment.create({
            classroomId: classId,
            className: pcls.className,
            subject: pcls.subject,
            teacherId: teacher.teacherId,
            teacherName: teacher.teacherName,
            configuredFee,
            paymentFrequency: 'Per Course',
            paymentPeriod: 'Fall Semester 2026',
            studentId: enr.studentId,
            studentName: enr.studentName || 'Enrolled Student',
            amountPaid: 0,
            outstandingBalance: configuredFee,
            paymentStatus: 'Pending',
            paymentHistory: [],
          });
          studentRecords.push(newRec);
        }
      }

      // Compute summary metrics for this private classroom
      const totalEnrolled = studentRecords.length;
      let fullyPaidCount = 0;
      let partiallyPaidCount = 0;
      let pendingCount = 0;
      let overdueCount = 0;
      let failedCount = 0;
      let waivedCount = 0;
      let totalAmountCollected = 0;
      let totalOutstandingAmount = 0;

      for (const s of studentRecords) {
        totalAmountCollected += s.amountPaid || 0;
        totalOutstandingAmount += s.outstandingBalance || 0;

        if (s.paymentStatus === 'Paid') fullyPaidCount++;
        else if (s.paymentStatus === 'Partially Paid') partiallyPaidCount++;
        else if (s.paymentStatus === 'Pending') pendingCount++;
        else if (s.paymentStatus === 'Overdue') overdueCount++;
        else if (s.paymentStatus === 'Failed') failedCount++;
        else if (s.paymentStatus === 'Fee Waived') waivedCount++;
      }

      classrooms.push({
        classroomId: classId,
        className: pcls.className,
        subject: pcls.subject,
        code: pcls.code,
        department: pcls.department,
        totalEnrolledStudents: totalEnrolled,
        configuredStudentFee: configuredFee,
        paymentFrequency: 'Per Course',
        paymentPeriod: 'Fall Semester 2026',
        summary: {
          totalEnrolledStudents: totalEnrolled,
          fullyPaidStudents: fullyPaidCount,
          partiallyPaidStudents: partiallyPaidCount,
          pendingPayments: pendingCount,
          overduePayments: overdueCount,
          failedPayments: failedCount,
          waivedPayments: waivedCount,
          totalAmountCollected,
          totalOutstandingAmount,
        },
      });
    }

    return res.json({
      success: true,
      teacher,
      count: classrooms.length,
      data: classrooms,
    });
  } catch (err) {
    console.error('getPrivateClassroomsPaymentOverview error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * GET /api/teacher/earnings/private-students/:classroomId
 * Retrieves student-wise payment records for a selected private classroom.
 * Shows every student: Paid, Partially Paid, Pending, Overdue, Failed, Waived.
 */
exports.getPrivateClassroomStudents = async (req, res) => {
  try {
    const { classroomId } = req.params;
    const teacher = await resolveTeacher(req);

    const pcls = await PrivateClassroom.findOne({ classId: classroomId });
    if (!pcls) {
      return res.status(404).json({ success: false, error: 'Private classroom not found' });
    }

    const configuredFee = 1500;
    const studentRecords = await PrivateClassroomStudentPayment.find({ classroomId }).sort({ studentName: 1 });

    // Also sync any recent payment transaction from Aravind Swaminathan or test payments
    const recentTxns = await PaymentTransaction.find({
      classroomId,
      classroomType: 'PRIVATE',
      status: 'SUCCESS',
    });

    for (const tx of recentTxns) {
      let record = studentRecords.find((s) => s.studentId === tx.studentId || s.studentName === tx.studentName);
      if (!record) {
        record = await PrivateClassroomStudentPayment.create({
          classroomId,
          className: pcls.className,
          subject: pcls.subject,
          teacherId: teacher.teacherId,
          teacherName: teacher.teacherName,
          configuredFee,
          paymentFrequency: 'Per Course',
          paymentPeriod: 'Fall Semester 2026',
          studentId: tx.studentId,
          studentName: tx.studentName,
          studentEmail: tx.studentEmail,
          amountPaid: tx.grossAmount,
          outstandingBalance: Math.max(0, configuredFee - tx.grossAmount),
          lastPaymentDate: tx.paymentDate || new Date(),
          paymentStatus: tx.grossAmount >= configuredFee ? 'Paid' : 'Partially Paid',
          paymentHistory: [
            {
              transactionId: tx.transactionId,
              orderId: tx.orderId,
              paymentDate: tx.paymentDate || new Date(),
              paymentPeriod: 'Full Course 2026',
              amountPaid: tx.grossAmount,
              paymentMethod: tx.paymentMethod || 'UPI',
              paymentReference: tx.paymentGatewayReference || `TX-${tx.transactionId}`,
              status: 'Paid',
              notes: 'Verified classroom tuition fee payment',
            },
          ],
        });
        studentRecords.push(record);
      }
    }

    // Compute summary
    const totalEnrolled = studentRecords.length;
    let fullyPaidCount = 0;
    let partiallyPaidCount = 0;
    let pendingCount = 0;
    let totalAmountCollected = 0;
    let totalOutstandingAmount = 0;

    const studentList = studentRecords.map((s) => {
      totalAmountCollected += s.amountPaid || 0;
      totalOutstandingAmount += s.outstandingBalance || 0;

      if (s.paymentStatus === 'Paid') fullyPaidCount++;
      else if (s.paymentStatus === 'Partially Paid') partiallyPaidCount++;
      else if (s.paymentStatus === 'Pending') pendingCount++;

      return {
        studentId: s.studentId,
        studentName: s.studentName,
        studentEmail: s.studentEmail,
        classroom: s.className,
        classroomId: s.classroomId,
        feeAmount: s.configuredFee,
        amountPaid: s.amountPaid,
        outstandingBalance: s.outstandingBalance,
        lastPaymentDate: s.lastPaymentDate,
        paymentStatus: s.paymentStatus,
        historyCount: s.paymentHistory?.length || 0,
      };
    });

    return res.json({
      success: true,
      classroom: {
        classroomId: pcls.classId,
        className: pcls.className,
        subject: pcls.subject,
        code: pcls.code,
        configuredStudentFee: configuredFee,
        paymentFrequency: 'Per Course',
        paymentPeriod: 'Fall Semester 2026',
      },
      summary: {
        totalEnrolledStudents: totalEnrolled,
        fullyPaidStudents: fullyPaidCount,
        partiallyPaidStudents: partiallyPaidCount,
        pendingPayments: pendingCount,
        totalAmountCollected,
        totalOutstandingAmount,
      },
      students: studentList,
    });
  } catch (err) {
    console.error('getPrivateClassroomStudents error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * GET /api/teacher/earnings/private-students/:classroomId/student/:studentId
 * Individual Student Payment History
 */
exports.getStudentPaymentHistory = async (req, res) => {
  try {
    const { classroomId, studentId } = req.params;

    const record = await PrivateClassroomStudentPayment.findOne({
      classroomId,
      studentId,
    });

    if (!record) {
      return res.status(404).json({ success: false, error: 'Student payment record not found' });
    }

    return res.json({
      success: true,
      data: {
        studentName: record.studentName,
        studentId: record.studentId,
        studentEmail: record.studentEmail,
        privateClassroomName: record.className,
        configuredFee: record.configuredFee,
        totalAmountPaid: record.amountPaid,
        outstandingBalance: record.outstandingBalance,
        paymentStatus: record.paymentStatus,
        paymentHistory: record.paymentHistory || [],
      },
    });
  } catch (err) {
    console.error('getStudentPaymentHistory error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * POST /api/teacher/earnings/record-student-payment
 * Records a student payment (full, partial, or fee waiver)
 */
exports.recordStudentPayment = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const {
      classroomId,
      studentId,
      studentName,
      studentEmail = '',
      amountPaid = 1500,
      paymentMethod = 'UPI',
      paymentPeriod = 'Fall Semester 2026',
      status = 'Paid',
      isWaived = false,
      waivedReason = '',
    } = req.body;

    const pcls = await PrivateClassroom.findOne({ classId: classroomId });
    const className = pcls ? pcls.className : 'Private Classroom';
    const configuredFee = 1500;

    let record = await PrivateClassroomStudentPayment.findOne({
      classroomId,
      studentId,
    });

    if (!record) {
      record = new PrivateClassroomStudentPayment({
        classroomId,
        className,
        subject: pcls?.subject || 'Engineering',
        teacherId: teacher.teacherId,
        teacherName: teacher.teacherName,
        configuredFee,
        paymentFrequency: 'Per Course',
        paymentPeriod,
        studentId,
        studentName,
        studentEmail,
        amountPaid: 0,
        outstandingBalance: configuredFee,
        paymentStatus: 'Pending',
        paymentHistory: [],
      });
    }

    if (isWaived) {
      record.paymentStatus = 'Fee Waived';
      record.feeWaivedReason = waivedReason || 'Merit / Institutional Scholarship Waiver';
      record.outstandingBalance = 0;
    } else {
      const numAmount = Number(amountPaid);
      const txId = `STU-TXN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

      record.paymentHistory.push({
        transactionId: txId,
        orderId: `ORD-${Date.now()}`,
        paymentDate: new Date(),
        paymentPeriod,
        amountPaid: numAmount,
        paymentMethod,
        paymentReference: `UPI-REF-${Date.now()}`,
        status,
        notes: 'Verified tuition installment',
      });

      if (status === 'Paid') {
        record.amountPaid = (record.amountPaid || 0) + numAmount;
        record.outstandingBalance = Math.max(0, record.configuredFee - record.amountPaid);
        record.lastPaymentDate = new Date();

        if (record.outstandingBalance === 0) {
          record.paymentStatus = 'Paid';
        } else if (record.amountPaid > 0) {
          record.paymentStatus = 'Partially Paid';
        }
      } else if (status === 'Failed') {
        record.paymentStatus = 'Failed';
      }
    }

    record.updatedAt = new Date();
    await record.save();

    return res.status(201).json({
      success: true,
      message: 'Student payment record updated successfully',
      data: record,
    });
  } catch (err) {
    console.error('recordStudentPayment error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Payout Request and Legacy Compatibility
 */
exports.getTeacherPayoutHistory = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const payouts = await PayoutRequest.find({
      $or: [{ teacherId: teacher.teacherId }, { teacherEmail: teacher.teacherEmail }],
    }).sort({ createdAt: -1 });

    return res.json({ success: true, count: payouts.length, data: payouts });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.requestPayout = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const { requestedAmount, payoutMethod = 'BANK_TRANSFER', accountDetails } = req.body;

    if (!requestedAmount || requestedAmount <= 0) {
      return res.status(400).json({ success: false, error: 'Please enter a valid payout amount.' });
    }

    const rawAccount = accountDetails?.accountNumber || '123456789012';
    const maskedAcc = `•••• •••• •••• ${rawAccount.slice(-4)}`;
    const payoutId = `PAY-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const payout = await PayoutRequest.create({
      payoutId,
      teacherId: teacher.teacherId,
      teacherName: teacher.teacherName,
      teacherEmail: teacher.teacherEmail,
      requestedAmount,
      payoutMethod,
      accountDetailsMasked: {
        accountNumberMasked: maskedAcc,
        ifscCode: accountDetails?.ifscCode || 'HDFC0001234',
        bankName: accountDetails?.bankName || 'HDFC Bank',
        accountHolderName: accountDetails?.accountHolderName || teacher.teacherName,
        upiIdMasked: accountDetails?.upiId || 'anitha••••@upi',
      },
      status: 'Requested',
    });

    return res.status(201).json({ success: true, data: payout });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};
