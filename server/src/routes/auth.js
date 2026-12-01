const express = require('express');
const router = express.Router();
const {
  registerStudent,
  registerFaculty,
  login,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/register/student', registerStudent);
router.post('/register/faculty', registerFaculty);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.put('/reset-password/:token', resetPassword);

router.get('/me', protect, getMe);
router.put('/me', protect, upload.single('profilePicture'), updateProfile);
router.put('/me/password', protect, changePassword);

module.exports = router;
