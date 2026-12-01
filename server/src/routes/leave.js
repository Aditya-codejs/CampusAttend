const express = require('express');
const router = express.Router();
const { submitLeave, getMyLeaves, getPendingLeaves, reviewLeave, verifyLeave } = require('../controllers/leaveController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/verify/:code', verifyLeave); // Public

router.use(protect);
router.post('/', authorize('student'), upload.array('attachments', 5), submitLeave);
router.get('/my', authorize('student'), getMyLeaves);
router.get('/pending', authorize('faculty', 'admin'), getPendingLeaves);
router.put('/:id/review', authorize('faculty', 'admin'), reviewLeave);

module.exports = router;
