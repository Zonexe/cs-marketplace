const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const auth = require('../middleware/authMiddleware');

router.get('/', serviceController.getAllServices);
router.get('/my', auth, serviceController.getMyServices);
router.post('/', auth, serviceController.createService);
router.delete('/:id', auth, serviceController.deleteService);
router.patch('/:id', auth, serviceController.updateService);

module.exports = router;