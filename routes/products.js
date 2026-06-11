const router = require('express').Router();
const { getAll, getOne, create, update, remove } = require('../controllers/productController');
const { auth, adminOnly } = require('../middlewares/auth');
const { uploadProduct } = require('../middlewares/upload');

router.get('/', getAll);
router.get('/:id', getOne);

// CUKUP MASUKKAN uploadProduct SAJA (Hapus .single('image'))
router.post('/', auth, adminOnly, uploadProduct, create);
router.put('/:id', auth, adminOnly, uploadProduct, update);

router.delete('/:id', auth, adminOnly, remove);

module.exports = router;