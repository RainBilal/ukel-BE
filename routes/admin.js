const router = require('express').Router();
const { getAllOrders, updateOrderStatus, verifyPayment, getAllPayments, getDashboard } = require('../controllers/adminController');
const { auth, adminOnly } = require('../middlewares/auth');

router.use(auth, adminOnly);
router.get('/dashboard', getDashboard);
router.get('/orders', getAllOrders);
router.patch('/orders/:id/status', updateOrderStatus);
router.get('/payments', getAllPayments);
router.patch('/payments/:id/verify', verifyPayment);

module.exports = router;
