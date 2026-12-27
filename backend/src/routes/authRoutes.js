const router = require('express').Router();
const { protect } = require('../middleware/auth');
const auth = require('../controllers/authController');

router.post('/register', auth.register);
router.post('/login', auth.login);
router.post('/forgot-password', auth.forgotPassword);
router.post('/reset-password', auth.resetPassword);
router.post('/logout', auth.logout);
router.get('/me', protect, auth.me);
router.get('/socket-token', protect, auth.socketToken);
router.get('/profile', protect, (req, res) => res.json({ success: true, data: { user: req.user } }));
router.patch('/profile', protect, auth.profile);

module.exports = router;
