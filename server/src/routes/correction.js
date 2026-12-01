const express = require('express');
const router = express.Router();
const { submitCorrection, getMyCorrections, getPendingCorrections, replyToCorrection } = require('../controllers/correctionController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.post('/', authorize('student'), submitCorrection);
router.get('/my', authorize('student'), getMyCorrections);
router.get('/pending', authorize('faculty', 'admin'), getPendingCorrections);
router.put('/:id/reply', authorize('faculty', 'admin'), replyToCorrection);

module.exports = router;
