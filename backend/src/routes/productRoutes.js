const router = require('express').Router();
const { protect } = require('../middleware/auth');
const products = require('../controllers/productController');

router.get('/new-sellers', products.newSellers);
router.get('/', products.list);
router.get('/mine', protect, products.mine);
router.get('/:id', products.getOne);
router.post('/', protect, products.create);
router.patch('/:id', protect, products.update);
router.delete('/:id', protect, products.remove);
router.patch('/:id/status', protect, products.status);

module.exports = router;
