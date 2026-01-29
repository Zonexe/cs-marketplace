const { Review, Order, Service, User, sequelize } = require('../models/associations');

// Вспомогательная функция для пересчета рейтинга (не экспортируем, она внутренняя)
const updateUserRating = async (sellerId) => {
    try {
        const stats = await Review.findOne({
            where: { sellerId },
            attributes: [
                [sequelize.fn('AVG', sequelize.col('rating')), 'avgRating'],
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            raw: true
        });

        await User.update({
            // Округляем до 1 знака после запятой
            rating: parseFloat(stats.avgRating || 0).toFixed(1),
            reviewsCount: stats.count || 0
        }, { where: { id: sellerId } });
        
        console.log(`Рейтинг пользователя ${sellerId} обновлен.`);
    } catch (error) {
        console.error("Ошибка при обновлении рейтинга:", error);
    }
};

// 1. Создание отзыва
exports.createReview = async (req, res) => {
    try {
        const { serviceId, rating, comment } = req.body;
        const buyerId = req.user.userId;

        // Проверка: завершен ли заказ?
        const order = await Order.findOne({
            where: { serviceId, buyerId, status: 'completed' }
        });

        if (!order) {
            return res.status(403).json({ error: "Вы можете оставить отзыв только после завершения заказа" });
        }

        // Проверка: не оставляли ли отзыв ранее?
        const alreadyReviewed = await Review.findOne({ where: { serviceId, buyerId } });
        if (alreadyReviewed) {
            return res.status(400).json({ error: "Вы уже оставили отзыв" });
        }

        const service = await Service.findByPk(serviceId);

        // Создаем отзыв
        const review = await Review.create({
            rating,
            comment,
            serviceId,
            buyerId,
            sellerId: service.userId
        });

        // ВАЖНО: После создания отзыва пересчитываем рейтинг продавца!
        await updateUserRating(review.sellerId);

        res.status(201).json(review);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка при создании отзыва" });
    }
};

// 2. Получение отзывов продавца
exports.getSellerReviews = async (req, res) => {
    try {
        const { sellerId } = req.params;
        const reviews = await Review.findAll({
            where: { sellerId },
            include: { model: User, as: 'author', attributes: ['username'] },
            order: [['createdAt', 'DESC']]
        });
        res.json(reviews);
    } catch (error) {
        res.status(500).json({ error: "Ошибка при получении отзывов" });
    }
};