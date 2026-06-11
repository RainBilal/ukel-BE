const router = require('express').Router();
const { getAll, create, update, remove } = require('../controllers/categoryController');
const { auth, adminOnly } = require('../middlewares/auth');

router.get('/', getAll);
router.post('/', auth, adminOnly, create);
router.put('/:id', auth, adminOnly, update);
router.delete('/:id', auth, adminOnly, remove);

module.exports = router;
