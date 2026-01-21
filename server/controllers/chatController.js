const { Chat, Message, Service, User, Order } = require('../models/associations');
const { Op } = require('sequelize');

// Создать или найти чат
exports.createChat = async (req, res) => {
    try {
        const { serviceId } = req.body;
        const service = await Service.findByPk(serviceId);
        const [chat] = await Chat.findOrCreate({
            where: { serviceId: serviceId, buyerId: req.user.userId, sellerId: service.userId }
        });
        res.json(chat);
    } catch (error) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
};

// Список всех чатов пользователя
exports.getUserChats = async (req, res) => {
    try {
        const chats = await Chat.findAll({
            where: { [Op.or]: [{ buyerId: req.user.userId }, { sellerId: req.user.userId }] },
            include: [{ model: Service }, { model: User, as: 'buyer' }, { model: User, as: 'seller' }]
        });
        res.json(chats);
    } catch (error) {
        res.status(500).json({ error: "Ошибка" });
    }
};

// Данные одного чата + последний заказ
exports.getChatDetails = async (req, res) => {
    try {
        const chat = await Chat.findByPk(req.params.id, {
            include: [{ model: Service }, { model: User, as: 'seller' }, { model: User, as: 'buyer' }]
        });
        const order = await Order.findOne({
            where: { serviceId: chat.serviceId, buyerId: chat.buyerId },
            order: [['createdAt', 'DESC']]
        });
        res.json({ chat, order });
    } catch (error) {
        res.status(500).json({ error: "Ошибка" });
    }
};

// История сообщений
exports.getMessages = async (req, res) => {
    try {
        const messages = await Message.findAll({
            where: { chatId: req.params.chatId },
            order: [['createdAt', 'ASC']],
            include: { model: User, as: 'sender', attributes: ['username'] }
        });
        res.json(messages);
    } catch (error) {
        res.status(500).json({ error: "Ошибка" });
    }
};