const express = require('express');
const router = express.Router();
const { studentPDF, studentCSV, adminPDF, adminCSV } = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/student/pdf', authorize('student'), studentPDF);
router.get('/student/csv', authorize('student'), studentCSV);
router.get('/admin/pdf', authorize('admin'), adminPDF);
router.get('/admin/csv', authorize('admin'), adminCSV);

module.exports = router;
