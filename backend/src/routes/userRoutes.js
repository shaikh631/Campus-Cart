const router = require('express').Router();
const { protect } = require('../middleware/auth');
const auth = require('../controllers/authController');
const { isValidUpiId } = require('../services/paymentMethods');

router.use(protect);
router.get('/profile', (req, res) => res.json({ success: true, data: { user: req.user } }));
router.patch('/profile', auth.profile);
router.get('/payment-preferences', (req, res) => res.json({
  success: true,
  data: {
    upiId: req.user.upiId || '',
    paymentPreferences: {
      upiEnabled: req.user.paymentPreferences?.upiEnabled === true,
      cashOnPickupEnabled: req.user.paymentPreferences?.cashOnPickupEnabled !== false
    }
  }
}));
router.patch('/payment-preferences', async (req, res, next) => {
  try {
    const body = req.body || {};
    if (typeof body !== 'object' || Array.isArray(body)) {
      throw Object.assign(new Error('Payment preferences must be an object'), { statusCode: 400 });
    }
    const user = req.user;
    const upiId = body.upiId === undefined ? (user.upiId || '') : String(body.upiId).trim();
    const currentPreferences = user.paymentPreferences || {};
    const requestedPreferences = body.paymentPreferences;
    if (requestedPreferences !== undefined
      && (!requestedPreferences || typeof requestedPreferences !== 'object' || Array.isArray(requestedPreferences))) {
      throw Object.assign(new Error('Payment preferences must be an object'), { statusCode: 400 });
    }
    const upiEnabled = body.upiEnabled === undefined
      ? requestedPreferences?.upiEnabled === undefined
        ? currentPreferences.upiEnabled === true
        : requestedPreferences.upiEnabled
      : body.upiEnabled;
    const cashOnPickupEnabled = body.cashOnPickupEnabled === undefined
      ? requestedPreferences?.cashOnPickupEnabled === undefined
        ? currentPreferences.cashOnPickupEnabled !== false
        : requestedPreferences.cashOnPickupEnabled
      : body.cashOnPickupEnabled;

    if (typeof upiEnabled !== 'boolean' || typeof cashOnPickupEnabled !== 'boolean') {
      throw Object.assign(new Error('Payment preferences must be true or false'), { statusCode: 400 });
    }
    if (upiId && !isValidUpiId(upiId)) {
      throw Object.assign(new Error('Enter a valid UPI ID'), { statusCode: 400 });
    }
    if (upiEnabled && !upiId) {
      throw Object.assign(new Error('Add a UPI ID before enabling UPI payments'), { statusCode: 400 });
    }

    user.upiId = upiId;
    user.paymentPreferences = { upiEnabled, cashOnPickupEnabled };
    await user.save();
    res.json({
      success: true,
      data: {
        upiId: user.upiId,
        paymentPreferences: user.paymentPreferences
      }
    });
  } catch (error) { next(error); }
});

module.exports = router;
