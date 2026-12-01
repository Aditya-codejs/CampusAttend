const express = require('express');
const router = express.Router();
const {
  getFacultyApprovals,
  reviewFacultyApproval,
  getAttendanceRegistry,
  approveAttendanceEdit,
  condoneShortage,
  getAllUsers,
  toggleUserActive,
  updateFacultyAssignments,
  getAuditLogs,
  getDashboardStats,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

router.get('/faculty-approvals', getFacultyApprovals);
router.put('/faculty-approvals/:id', reviewFacultyApproval);
router.get('/attendance', getAttendanceRegistry);
router.put('/attendance/:id/approve-edit', approveAttendanceEdit);
router.put('/attendance/:studentId/condone', condoneShortage);
router.get('/users', getAllUsers);
router.put('/users/:id/toggle-active', toggleUserActive);
router.put('/users/:id/assignments', updateFacultyAssignments);
router.get('/audit-logs', getAuditLogs);
router.get('/stats', getDashboardStats);

module.exports = router;
