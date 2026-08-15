const express = require('express');
const router = express.Router();
const {
  getAllStudents,
  getStudent,
  createStudent,
  updateUser,
  deleteStudent,
} = require('../controllers/userController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect);

router.get('/',     restrictTo('teacher'), getAllStudents);
router.post('/',    restrictTo('teacher'), createStudent);
router.get('/me',   getStudent);               // student fetches own profile
router.get('/:id',  restrictTo('teacher'), getStudent);
router.patch('/:id', updateUser);              // teacher or self
router.delete('/:id', restrictTo('teacher'), deleteStudent);

module.exports = router;
