const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const auth = require('../middleware/authMiddleware');

router.post('/', auth, orderController.createOrder);
router.get('/my-purchases', auth, orderController.getMyPurchases);
router.get('/my-sales', auth, orderController.getMySales);
router.patch('/:id/status', auth, orderController.updateStatus);

module.exports = router;