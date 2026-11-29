const PaymentTransaction = require('../models/PaymentTransaction');
const PayoutRequest = require('../models/PayoutRequest');
const PlatformFinancialConfig = require('../models/PlatformFinancialConfig');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const paymentGatewayService = require('../services/paymentGatewayService');

/**
 * 1. Platform-wide Financial Overview
 */
exports.getPlatformFinancialOverview = async (req, res) => {
  try {
    const config = await paymentGatewayService.getConfig();

    const allTxns = await PaymentTransaction.find();
    let totalGross = 0;
    let totalCommission = 0;
    let totalDeductions = 0;
    let totalTeacherEarnings = 0;
    let successfulTxnCount = 0;
    let refundedCount = 0;
    let refundedAmount = 0;

    for (const t of allTxns) {
      if (t.status === 'SUCCESS') {
        totalGross += t.grossAmount;
        totalCommission += t.platformCommissionAmount;
        totalDeductions += t.applicableDeductions;
        totalTeacherEarnings += t.netTeacherEarnings;
        successfulTxnCount++;
      } else if (t.status === 'REFUNDED') {
        refundedCount++;
        refundedAmount += t.refundDetails?.refundAmount || t.grossAmount;
      }
    }

    const allPayouts = await PayoutRequest.find();
    let completedPayouts = 0;
    let pendingPayouts = 0;
    let pendingPayoutsCount = 0;

    for (const p of allPayouts) {
      if (p.status === 'Completed') {
        completedPayouts += p.requestedAmount;
      } else if (['Requested', 'Under Review', 'Processing'].includes(p.status)) {
        pendingPayouts += p.requestedAmount;
        pendingPayoutsCount++;
      }
    }

    return res.json({
      success: true,
      data: {
        totalGrossCollections: Number(totalGross.toFixed(2)),
        totalPlatformCommission: Number(totalCommission.toFixed(2)),
        totalTeacherEarnings: Number(totalTeacherEarnings.toFixed(2)),
        totalPayoutsDisbursed: Number(completedPayouts.toFixed(2)),
        pendingPayoutsAmount: Number(pendingPayouts.toFixed(2)),
        pendingPayoutsCount,
        successfulTxnCount,
        refundedCount,
        refundedAmount: Number(refundedAmount.toFixed(2)),
        commissionRate: config.defaultCommissionRate,
        minimumPayoutThreshold: config.minimumPayoutThreshold,
        nextScheduledPayout: config.nextScheduledPayout,
      },
    });
  } catch (err) {
    console.error('getPlatformFinancialOverview error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 2. Teacher-wise Earnings Breakdown
 */
exports.getTeacherEarningsBreakdown = async (req, res) => {
  try {
    const pipeline = [
      {
        $group: {
          _id: '$teacherId',
          teacherName: { $first: '$teacherName' },
          teacherEmail: { $first: '$teacherEmail' },
          grossTotal: {
            $sum: { $cond: [{ $eq: ['$status', 'SUCCESS'] }, '$grossAmount', 0] },
          },
          commissionTotal: {
            $sum: { $cond: [{ $eq: ['$status', 'SUCCESS'] }, '$platformCommissionAmount', 0] },
          },
          netEarnings: {
            $sum: { $cond: [{ $eq: ['$status', 'SUCCESS'] }, '$netTeacherEarnings', 0] },
          },
          successfulCount: {
            $sum: { $cond: [{ $eq: ['$status', 'SUCCESS'] }, 1, 0] },
          },
          refundedTotal: {
            $sum: { $cond: [{ $eq: ['$status', 'REFUNDED'] }, '$grossAmount', 0] },
          },
        },
      },
      { $sort: { netEarnings: -1 } },
    ];

    const teacherBreakdown = await PaymentTransaction.aggregate(pipeline);

    // Compute payouts disbursed for each teacher
    for (const item of teacherBreakdown) {
      const payouts = await PayoutRequest.find({ teacherId: item._id });
      const completed = payouts
        .filter((p) => p.status === 'Completed')
        .reduce((sum, p) => sum + p.requestedAmount, 0);
      const pending = payouts
        .filter((p) => ['Requested', 'Under Review', 'Processing'].includes(p.status))
        .reduce((sum, p) => sum + p.requestedAmount, 0);

      item.payoutsDisbursed = Number(completed.toFixed(2));
      item.payoutsPending = Number(pending.toFixed(2));
      item.availableBalance = Number(Math.max(0, item.netEarnings - completed - pending).toFixed(2));
    }

    return res.json({ success: true, count: teacherBreakdown.length, data: teacherBreakdown });
  } catch (err) {
    console.error('getTeacherEarningsBreakdown error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 3. Classroom Collections Breakdown
 */
exports.getClassroomCollections = async (req, res) => {
  try {
    const pipeline = [
      {
        $group: {
          _id: '$classroomId',
          classroomName: { $first: '$classroomName' },
          classroomType: { $first: '$classroomType' },
          teacherName: { $first: '$teacherName' },
          grossTotal: {
            $sum: { $cond: [{ $eq: ['$status', 'SUCCESS'] }, '$grossAmount', 0] },
          },
          commissionTotal: {
            $sum: { $cond: [{ $eq: ['$status', 'SUCCESS'] }, '$platformCommissionAmount', 0] },
          },
          netTeacherEarnings: {
            $sum: { $cond: [{ $eq: ['$status', 'SUCCESS'] }, '$netTeacherEarnings', 0] },
          },
          studentsCount: {
            $sum: { $cond: [{ $eq: ['$status', 'SUCCESS'] }, 1, 0] },
          },
        },
      },
      { $sort: { grossTotal: -1 } },
    ];

    const classrooms = await PaymentTransaction.aggregate(pipeline);
    return res.json({ success: true, count: classrooms.length, data: classrooms });
  } catch (err) {
    console.error('getClassroomCollections error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 4. Platform Config Management
 */
exports.getPlatformConfig = async (req, res) => {
  try {
    const config = await paymentGatewayService.getConfig();
    return res.json({ success: true, data: config });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.updatePlatformConfig = async (req, res) => {
  try {
    const { defaultCommissionRate, minimumPayoutThreshold, payoutCycle, nextScheduledPayout } = req.body;
    let config = await paymentGatewayService.getConfig();

    if (defaultCommissionRate !== undefined) config.defaultCommissionRate = Number(defaultCommissionRate);
    if (minimumPayoutThreshold !== undefined) config.minimumPayoutThreshold = Number(minimumPayoutThreshold);
    if (payoutCycle) config.payoutCycle = payoutCycle;
    if (nextScheduledPayout) config.nextScheduledPayout = new Date(nextScheduledPayout);

    config.updatedAt = new Date();
    await config.save();

    // Audit Log
    try {
      await AuditLog.create({
        logId: `log-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        actorId: req.user?.userId || 'admin',
        actorName: req.user?.name || 'Administrator',
        actorRole: 'admin',
        action: 'FINANCIAL_CONFIG_UPDATED',
        resourceType: 'PlatformFinancialConfig',
        resourceId: config.key,
        updatedValue: config,
      });
    } catch (e) {
      console.warn('AuditLog creation skipped:', e.message);
    }

    return res.json({ success: true, message: 'Platform financial settings updated.', data: config });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 5. Payout Requests (Admin view)
 */
exports.getAllPayoutRequests = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'ALL') {
      filter.status = status;
    }

    const payouts = await PayoutRequest.find(filter).sort({ createdAt: -1 });
    return res.json({ success: true, count: payouts.length, data: payouts });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 6. Update Payout Status (Approve / Reject / Process / Complete)
 */
exports.updatePayoutStatus = async (req, res) => {
  try {
    const { payoutId } = req.params;
    const { status, rejectionReason, transactionReference } = req.body;

    const payout = await PayoutRequest.findOne({ payoutId });
    if (!payout) {
      return res.status(404).json({ success: false, error: 'Payout request not found' });
    }

    const prevStatus = payout.status;
    payout.status = status;
    if (rejectionReason) payout.rejectionReason = rejectionReason;
    if (transactionReference) payout.transactionReference = transactionReference;
    payout.processedBy = req.user?.name || 'Finance Administrator';
    payout.processedAt = new Date();
    payout.updatedAt = new Date();
    await payout.save();

    // Notify Teacher
    try {
      await Notification.create({
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        studentId: payout.teacherId,
        title: `Payout Request ${status}`,
        message: status === 'Completed'
          ? `Your payout of ₹${payout.requestedAmount} has been disbursed successfully. Ref: ${transactionReference || payout.payoutId}.`
          : status === 'Rejected'
          ? `Your payout request of ₹${payout.requestedAmount} was rejected: ${rejectionReason || 'Administrative decision'}.`
          : `Your payout request of ₹${payout.requestedAmount} is now ${status}.`,
        type: 'payout',
        link: '/teacher/earnings',
      });
    } catch (e) {
      console.warn('Teacher payout notification skipped:', e.message);
    }

    // Audit Log
    try {
      await AuditLog.create({
        logId: `log-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        actorId: req.user?.userId || 'admin',
        actorName: req.user?.name || 'Administrator',
        actorRole: 'admin',
        action: `PAYOUT_STATUS_${status.toUpperCase()}`,
        resourceType: 'PayoutRequest',
        resourceId: payout.payoutId,
        previousValue: { status: prevStatus },
        updatedValue: { status, rejectionReason, transactionReference },
      });
    } catch (e) {
      console.warn('AuditLog creation skipped:', e.message);
    }

    return res.json({ success: true, message: `Payout status updated to ${status}`, data: payout });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 7. Record Refund
 */
exports.recordRefund = async (req, res) => {
  try {
    const { transactionId, refundAmount, reason } = req.body;
    const actorId = req.user?.userId || 'admin';

    const refunded = await paymentGatewayService.processRefund({
      transactionId,
      refundAmount: Number(refundAmount),
      reason,
      actorId,
    });

    return res.json({ success: true, message: 'Refund recorded successfully', data: refunded });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};
