const express = require('express');
const router = express.Router();
const { downloadCertificate, getStudentCertificates } = require('../controllers/certificateController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/student/:studentId', getStudentCertificates);
router.get('/:participationId/download', downloadCertificate);

module.exports = router;
