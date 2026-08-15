const express = require('express');
const router = express.Router();
const {
  getAllActivities,
  getActivity,
  createActivity,
  updateActivity,
  deleteActivity,
  getActivityQR,
  getParticipants,
} = require('../controllers/activityController');
const { protect, restrictTo } = require('../middleware/auth');
router.use(protect); // all routes require auth
router.get('/',    getAllActivities);
router.get('/:id', getActivity);
router.get('/:id/qr',           restrictTo('teacher'), getActivityQR);
router.get('/:id/participants',  restrictTo('teacher'), getParticipants);
router.post('/',     restrictTo('teacher'), createActivity);
router.patch('/:id', restrictTo('teacher'), updateActivity);
router.delete('/:id',restrictTo('teacher'), deleteActivity);
module.exports = router;