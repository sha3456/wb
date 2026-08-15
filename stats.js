const express = require('express');
const router = express.Router();
const {
  getOverview,
  getLeaderboard,
  getMonthlyStats,
  getMedalDistribution,
  getStudentStats,
} = require('../controllers/statsController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect);

router.get('/overview',            restrictTo('teacher'), getOverview);
router.get('/leaderboard',         restrictTo('teacher'), getLeaderboard);
router.get('/monthly',             restrictTo('teacher'), getMonthlyStats);
router.get('/medals-distribution', restrictTo('teacher'), getMedalDistribution);
router.get('/student/:id',         getStudentStats); 

module.exports = router;
