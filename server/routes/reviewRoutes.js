const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const auth = require('../middleware/authMiddleware');

// Оставить отзыв (только для залогиненных)
router.post('/', auth, reviewController.createReview);

// Посмотреть отзывы продавца (доступно всем)
router.get('/seller/:sellerId', reviewController.getSellerReviews);

module.exports = router;