const express = require('express');
const router = express.Router();
const {
  markAttendance,
  getMyAttendance,
  getMySubjectAttendance,
  getClassAttendance,
  editAttendance,
  getDefaulters,
  whatIfCalculator,
} = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.post('/', authorize('faculty', 'admin'), markAttendance);
router.get('/my', authorize('student'), getMyAttendance);
router.get('/my/subject/:subjectId', authorize('student'), getMySubjectAttendance);
router.get('/whatif', authorize('student'), whatIfCalculator);
router.get('/class/:sectionId/:subjectId', authorize('faculty', 'admin'), getClassAttendance);
router.get('/defaulters/:sectionId', authorize('faculty', 'admin'), getDefaulters);
router.put('/:id', authorize('faculty', 'admin'), editAttendance);

module.exports = router;
