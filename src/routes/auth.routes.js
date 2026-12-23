const express = require('express');
const router = express.Router();
const { login, getMe, logout } = require('../controllers/auth.controller');
const { auth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { loginSchema } = require('../validators/auth.validator');
const rateLimit = require('express-rate-limit');

// تحديد معدل محاولات تسجيل الدخول
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 دقيقة
  max: 10, // 10 محاولات كحد أقصى
  message: {
    success: false,
    message: 'محاولات تسجيل دخول كثيرة جداً. حاول مرة أخرى بعد 15 دقيقة',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/login', loginLimiter, validate(loginSchema), login);
router.get('/me', auth, getMe);
router.post('/logout', auth, logout);

module.exports = router;
