const router = require('express').Router();
// 1. Fungsi yang di-import adalah uploadProof dan getMyPayments
const { uploadProof, getMyPayments } = require('../controllers/paymentController');
const { auth } = require('../middlewares/auth');
const { uploadPayment } = require('../middlewares/upload');

// 2. SESUAIKAN: Ganti paymentController.create menjadi uploadProof
router.post('/:orderId', auth, uploadPayment, uploadProof);
router.get('/', auth, getMyPayments);

module.exports = router;