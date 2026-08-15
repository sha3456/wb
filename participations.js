const express = require('express');
const router = express.Router();
const {
  scanQR,
  addManual,
  approve,
  reject,
  getParticipations,
  recordParentConsent,
  getPendingConsent,
  handleConsentLink,
} = require('../controllers/participationController');
const { protect, restrictTo } = require('../middleware/auth');

router.get('/consent-link', handleConsentLink);

router.use(protect);

router.get('/', getParticipations);
router.get('/pending-consent', restrictTo('teacher'), getPendingConsent);
router.post('/scan',   restrictTo('student'), scanQR);
router.post('/manual', restrictTo('teacher'), addManual);
router.patch('/:id/approve',         restrictTo('teacher'), approve);
router.patch('/:id/reject',          restrictTo('teacher'), reject);
router.patch('/:id/parent-consent',  restrictTo('teacher'), recordParentConsent);

module.exports = router;
