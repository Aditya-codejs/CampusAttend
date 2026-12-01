const express = require('express');
const router = express.Router();
const {
  getDepartments, createDepartment, updateDepartment, deleteDepartment,
  getCourses, createCourse, updateCourse, deleteCourse,
  getSections, createSection, updateSection, deleteSection,
  getSemesters, createSemester, updateSemester,
  getTimetables, createTimetable, updateTimetable, deleteTimetable,
} = require('../controllers/departmentController');
const { protect, optionalProtect, authorize } = require('../middleware/auth');

// Public read access to departments/courses/subjects for registration forms
router.get('/departments', getDepartments);
router.get('/courses', getCourses);
router.get('/sections', optionalProtect, getSections);
router.get('/semesters', getSemesters);

router.use(protect);

// Admin-only write operations
router.post('/departments', authorize('admin'), createDepartment);
router.put('/departments/:id', authorize('admin'), updateDepartment);
router.delete('/departments/:id', authorize('admin'), deleteDepartment);

router.post('/courses', authorize('admin'), createCourse);
router.put('/courses/:id', authorize('admin'), updateCourse);
router.delete('/courses/:id', authorize('admin'), deleteCourse);

router.post('/sections', authorize('admin'), createSection);
router.put('/sections/:id', authorize('admin'), updateSection);
router.delete('/sections/:id', authorize('admin'), deleteSection);

router.post('/semesters', authorize('admin'), createSemester);
router.put('/semesters/:id', authorize('admin'), updateSemester);

router.get('/timetables', protect, getTimetables);
router.post('/timetables', authorize('admin'), createTimetable);
router.put('/timetables/:id', authorize('admin'), updateTimetable);
router.delete('/timetables/:id', authorize('admin'), deleteTimetable);

module.exports = router;
