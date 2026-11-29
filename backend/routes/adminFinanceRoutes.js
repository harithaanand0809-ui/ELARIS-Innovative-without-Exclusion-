const express = require('express');
const router = express.Router();
const adminFinanceController = require('../controllers/adminFinanceController');

// Admin Platform Financial Management
router.get('/overview', adminFinanceController.getPlatformFinancialOverview);
router.get('/teachers', adminFinanceController.getTeacherEarningsBreakdown);
router.get('/classrooms', adminFinanceController.getClassroomCollections);
router.get('/config', adminFinanceController.getPlatformConfig);
router.put('/config', adminFinanceController.updatePlatformConfig);
router.get('/payouts', adminFinanceController.getAllPayoutRequests);
router.patch('/payouts/:payoutId/status', adminFinanceController.updatePayoutStatus);
router.post('/refund', adminFinanceController.recordRefund);

module.exports = router;
