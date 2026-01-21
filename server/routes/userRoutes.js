const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authenticateToken = require('../middleware/authMiddleware');

// Все эти пути начинаются с /api/auth (так как мы указали это в index.js)
router.post('/check-email', userController.checkEmail);
router.post('/register', userController.register);
router.post('/login', userController.login);
router.get('/profile', authenticateToken, userController.getProfile);
router.patch('/update', authenticateToken, userController.updateProfile);

module.exports = router;