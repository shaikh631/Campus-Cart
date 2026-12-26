const router = require('express').Router();
const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const { protect } = require('../middleware/auth');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, ['image/jpeg','image/png','image/webp'].includes(file.mimetype))
});

router.post('/', protect, upload.array('images', 5), async (req, res, next) => {
  try {
    if (!process.env.CLOUDINARY_CLOUD_NAME) throw Object.assign(new Error('Cloudinary is not configured'), { statusCode: 503 });
    if (!req.files?.length) throw Object.assign(new Error('No valid images received'), { statusCode: 400 });
    const uploads = await Promise.all(req.files.map((file) => new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream({ folder: 'campus-cart/products', resource_type: 'image' }, (error, result) => error ? reject(error) : resolve({ url: result.secure_url, publicId: result.public_id })).end(file.buffer);
    })));
    res.status(201).json({ success: true, data: { images: uploads } });
  } catch (error) { next(error); }
});

module.exports = router;
