const router = require('express').Router();
const { protect } = require('../middleware/auth');
const auth = require('../controllers/authController');

router.use(protect);
router.get('/profile', (req, res) => res.json({ success: true, data: { user: req.user } }));
router.patch('/profile', auth.profile);

module.exports = router;
