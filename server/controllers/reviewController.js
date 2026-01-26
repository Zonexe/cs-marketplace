const { Review, Order, Service, User } = require('../models/associations');

exports.createReview = async (req, res) => {
    try {
        const { serviceId, rating, comment } = req.body;
        const buyerId = req.user.userId;

        // 1. ПРОВЕРКА: А купил ли этот пользователь данную услугу и завершена ли сделка?
        const order = await Order.findOne({
            where: { 
                serviceId, 
                buyerId, 
                status: 'completed' // Это критично!
            }
        });

        if (!order) {
            return res.status(403).json({ error: "Вы можете оставить отзыв только после завершения заказа" });
        }

        // 2. ПРОВЕРКА: Не оставлял ли он отзыв уже?
        const alreadyReviewed = await Review.findOne({ where: { serviceId, buyerId } });
        if (alreadyReviewed) {
            return res.status(400).json({ error: "Вы уже оставили отзыв на эту услугу" });
        }

        // 3. Получаем sellerId из услуги
        const service = await Service.findByPk(serviceId);

        // 4. Создаем отзыв
        const review = await Review.create({
            rating,
            comment,
            serviceId,
            buyerId,
            sellerId: service.userId
        });

        res.status(201).json(review);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка при создании отзыва" });
    }
};

// Получить все отзывы конкретного продавца (для его профиля)
exports.getChatDetails = async (req, res) => {
    try {
        const chat = await Chat.findByPk(req.params.id, {
            include: [{ model: Service }, { model: User, as: 'seller' }, { model: User, as: 'buyer' }]
        });

        const order = await Order.findOne({
            where: { serviceId: chat.serviceId, buyerId: chat.buyerId },
            order: [['createdAt', 'DESC']]
        });

        
        // Ищем, оставлял ли этот покупатель отзыв на эту услугу
        const review = await Review.findOne({
            where: { serviceId: chat.serviceId, buyerId: chat.buyerId }
        });

 
        res.json({ 
            chat, 
            order, 
            hasReview: !!review 
        });
    } catch (error) {
        res.status(500).json({ error: "Ошибка" });
    }
};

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
        console.error(error);
        res.status(500).json({ error: "Ошибка при получении отзывов" });
    }
};