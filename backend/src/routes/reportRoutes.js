const router = require('express').Router();
const { protect } = require('../middleware/auth');
const Report = require('../models/Report');

router.post('/', protect, async (req, res, next) => {
  try {
    const { product, reason, description } = req.body;
    if (!product || !reason) throw Object.assign(new Error('Product and reason are required'), { statusCode: 400 });
    const report = await Report.create({ reporter: req.user._id, product, reason, description });
    res.status(201).json({ success: true, data: { report } });
  } catch (error) { next(error); }
});

module.exports = router;
