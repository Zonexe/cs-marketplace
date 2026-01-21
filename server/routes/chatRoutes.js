const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const auth = require('../middleware/authMiddleware');

router.post('/', auth, chatController.createChat);
router.get('/', auth, chatController.getUserChats);
router.get('/:id', auth, chatController.getChatDetails);
router.get('/:chatId/messages', auth, chatController.getMessages);

module.exports = router;