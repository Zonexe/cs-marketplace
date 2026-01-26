const { Chat, Message, Service, User, Order, Review } = require('../models/associations');
const { Op } = require('sequelize');

// 1. Создать или найти существующий чат
exports.createChat = async (req, res) => {
    try {
        const { serviceId } = req.body;
        const service = await Service.findByPk(serviceId);
        
        if (!service) return res.status(404).json({ error: "Услуга не найдена" });

        const [chat] = await Chat.findOrCreate({
            where: { 
                serviceId: serviceId, 
                buyerId: req.user.userId, 
                sellerId: service.userId 
            }
        });
        res.json(chat);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка сервера при создании чата" });
    }
};

// 2. Список всех чатов текущего пользователя
exports.getUserChats = async (req, res) => {
    try {
        const chats = await Chat.findAll({
            where: { 
                [Op.or]: [{ buyerId: req.user.userId }, { sellerId: req.user.userId }] 
            },
            include: [
                { model: Service }, 
                { model: User, as: 'buyer', attributes: ['username'] }, 
                { model: User, as: 'seller', attributes: ['username'] }
            ],
            order: [['updatedAt', 'DESC']]
        });
        res.json(chats);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка при получении списка чатов" });
    }
};

// 3. Детальная информация о чате (услуга + последний заказ + статус отзыва)
exports.getChatDetails = async (req, res) => {
    try {
        // Ищем чат
        const chat = await Chat.findByPk(req.params.id, {
            include: [
                { model: Service }, 
                { model: User, as: 'seller', attributes: ['username'] }, 
                { model: User, as: 'buyer', attributes: ['username'] }
            ]
        });

        if (!chat) return res.status(404).json({ error: "Чат не найден" });

        // Ищем последний заказ по этой сделке
        const order = await Order.findOne({
            where: { serviceId: chat.serviceId, buyerId: chat.buyerId },
            order: [['createdAt', 'DESC']]
        });

        // Проверяем, оставлял ли покупатель уже отзыв
        const review = await Review.findOne({
            where: { serviceId: chat.serviceId, buyerId: chat.buyerId }
        });

        // Отправляем всё одним объектом
        res.json({ 
            chat, 
            order, 
            hasReview: !!review // Превращаем в true/false
        });
    } catch (error) {
        console.error("Ошибка в getChatDetails:", error);
        res.status(500).json({ error: "Ошибка сервера" });
    }
};

// 4. Получение истории сообщений для чата
exports.getMessages = async (req, res) => {
    try {
        const messages = await Message.findAll({
            where: { chatId: req.params.chatId },
            order: [['createdAt', 'ASC']],
            include: { model: User, as: 'sender', attributes: ['username'] }
        });
        res.json(messages);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка при загрузке сообщений" });
    }
};