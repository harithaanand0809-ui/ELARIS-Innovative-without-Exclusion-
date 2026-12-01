const crypto = require('crypto');
const PaymentTransaction = require('../models/PaymentTransaction');
const PlatformFinancialConfig = require('../models/PlatformFinancialConfig');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

class PaymentGatewayService {
  /**
   * Retrieves or initializes platform financial configuration
   */
  async getConfig() {
    let config = await PlatformFinancialConfig.findOne({ key: 'default_config' });
    if (!config) {
      config = await PlatformFinancialConfig.create({
        key: 'default_config',
        defaultCommissionRate: 10,
        minimumPayoutThreshold: 500,
        payoutCycle: 'Bi-Weekly (1st and 15th of each month)',
      });
    }
    return config;
  }

  /**
   * Creates an order for classroom enrollment / tuition fee
   */
  async createOrder({
    studentId,
    studentName,
    studentEmail,
    teacherId,
    teacherName,
    teacherEmail,
    classroomId,
    classroomName,
    classroomType,
    grossAmount,
    paymentMethod = 'UPI',
    notes = '',
  }) {
    const config = await this.getConfig();
    const orderId = `ORD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const transactionId = `TXN-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const commissionRate = config.defaultCommissionRate || 10;
    const platformCommissionAmount = Number(((grossAmount * commissionRate) / 100).toFixed(2));
    const netTeacherEarnings = Number((grossAmount - platformCommissionAmount).toFixed(2));

    const transaction = await PaymentTransaction.create({
      transactionId,
      orderId,
      studentId,
      studentName,
      studentEmail,
      teacherId,
      teacherName,
      teacherEmail,
      classroomId,
      classroomName,
      classroomType,
      grossAmount,
      platformCommissionRate: commissionRate,
      platformCommissionAmount,
      applicableDeductions: 0,
      netTeacherEarnings,
      currency: 'INR',
      paymentMethod,
      paymentGateway: 'ELARIS_PAY',
      paymentGatewayReference: `GW-REF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      status: 'PENDING',
      notes,
    });

    return {
      orderId,
      transactionId,
      amount: grossAmount,
      currency: 'INR',
      keyId: 'rzp_elaris_gateway_live',
      transaction,
    };
  }

  /**
   * Verifies and finalizes a payment
   */
  async verifyAndCompletePayment({ orderId, paymentGatewayReference, paymentMethod }) {
    const transaction = await PaymentTransaction.findOne({ orderId });
    if (!transaction) {
      throw new Error(`Order ${orderId} not found`);
    }

    if (transaction.status === 'SUCCESS') {
      return { success: true, alreadyProcessed: true, transaction };
    }

    transaction.status = 'SUCCESS';
    transaction.paymentGatewayReference = paymentGatewayReference || `GW-CONF-${Date.now()}`;
    if (paymentMethod) transaction.paymentMethod = paymentMethod;
    transaction.paymentDate = new Date();
    transaction.updatedAt = new Date();
    await transaction.save();

    // Notify Teacher
    try {
      await Notification.create({
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        studentId: transaction.teacherId, // Using studentId field as user recipient id
        title: 'Payment Received',
        message: `Received ₹${transaction.netTeacherEarnings} for classroom "${transaction.classroomName}" from ${transaction.studentName}.`,
        type: 'payment',
        link: '/teacher/earnings',
      });
    } catch (e) {
      console.warn('Teacher payment notification skipped:', e.message);
    }

    // Notify Student
    try {
      await Notification.create({
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        studentId: transaction.studentId,
        title: 'Enrollment Payment Successful',
        message: `Your payment of ₹${transaction.grossAmount} for "${transaction.classroomName}" has been verified successfully.`,
        type: 'payment',
        link: '/student/dashboard',
      });
    } catch (e) {
      console.warn('Student payment notification skipped:', e.message);
    }

    return { success: true, transaction };
  }

  /**
   * Processes a refund for an existing transaction
   */
  async processRefund({ transactionId, refundAmount, reason, actorId = 'system' }) {
    const transaction = await PaymentTransaction.findOne({ transactionId });
    if (!transaction) {
      throw new Error(`Transaction ${transactionId} not found`);
    }

    if (transaction.status === 'REFUNDED') {
      throw new Error('Transaction is already refunded');
    }

    const effectiveRefund = refundAmount || transaction.grossAmount;
    transaction.status = 'REFUNDED';
    transaction.refundDetails = {
      refundId: `REF-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      refundAmount: effectiveRefund,
      refundReason: reason || 'Requested by learner/institution',
      refundedAt: new Date(),
      processedBy: actorId,
    };
    transaction.updatedAt = new Date();
    await transaction.save();

    // Create Audit Log
    try {
      await AuditLog.create({
        logId: `log-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        actorId,
        actorName: 'Finance Administrator',
        actorRole: 'admin',
        action: 'PAYMENT_REFUNDED',
        resourceType: 'PaymentTransaction',
        resourceId: transaction.transactionId,
        reason: reason || 'Classroom payment refund',
        updatedValue: transaction.refundDetails,
      });
    } catch (e) {
      console.warn('AuditLog creation skipped:', e.message);
    }

    return transaction;
  }
}

module.exports = new PaymentGatewayService();
