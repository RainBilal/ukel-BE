const router = require('express').Router();
const { exportProductsPDF, exportOrdersExcel } = require('../controllers/exportController');
const { auth, adminOnly } = require('../middlewares/auth');

router.use(auth, adminOnly);
router.get('/products/pdf', exportProductsPDF);
router.get('/orders/excel', exportOrdersExcel);

module.exports = router;
