const { Order, Service, User, Chat, Message } = require('../models/associations');

// Создать заказ
exports.createOrder = async (req, res) => {
    try {
        const { serviceId } = req.body;
        const service = await Service.findByPk(serviceId);
        if (!service) return res.status(404).json({ error: 'Услуга не найдена' });
        if (service.userId === req.user.userId) return res.status(403).json({ error: 'Нельзя купить свой товар' });

        const order = await Order.create({
            serviceId: service.id,
            buyerId: req.user.userId,
            totalPrice: service.price, 
            status: 'paid' 
        });

        const chat = await Chat.findOne({ where: { serviceId: service.id, buyerId: req.user.userId } });
        if (chat) {
            const systemMsg = await Message.create({
                chatId: chat.id,
                senderId: req.user.userId,
                content: `✅ ЗАКАЗ ОПЛАЧЕН. Номер заказа: #${order.id}`,
                type: 'system'
            });
            req.io.to(`chat_${chat.id}`).emit('receive_message', systemMsg);
            req.io.to(`chat_${chat.id}`).emit('order_status_updated', order);
        }
        res.status(201).json(order);
    } catch (error) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
};

// Мои покупки
exports.getMyPurchases = async (req, res) => {
    try {
        const purchases = await Order.findAll({
            where: { buyerId: req.user.userId },
            include: [{ model: Service, include: { model: User, attributes: ['username'] } }]
        });
        res.json(purchases);
    } catch (error) {
        res.status(500).json({ error: "Ошибка" });
    }
};

// Мои продажи
exports.getMySales = async (req, res) => {
    try {
        const sales = await Order.findAll({
            include: [
                { model: Service, where: { userId: req.user.userId }, attributes: ['title', 'price'] },
                { model: User, as: 'buyer', attributes: ['username', 'email'] }
            ]
        });
        res.json(sales);
    } catch (error) {
        res.status(500).json({ error: "Ошибка" });
    }
};

// Обновить статус (delivered / completed)
exports.updateStatus = async (req, res) => {
    try {
        const { newStatus } = req.body;
        const order = await Order.findByPk(req.params.id, { include: [{ model: Service }] });
        if (!order) return res.status(404).json({ error: "Заказ не найден" });

        order.status = newStatus;
        await order.save();

        const chat = await Chat.findOne({ where: { serviceId: order.serviceId, buyerId: order.buyerId } });
        if (chat) {
            const content = newStatus === 'delivered' 
                ? "🚀 Продавец выполнил заказ. Покупатель, подтвердите получение!" 
                : "🎉 Сделка успешно завершена!";
            
            const systemMsg = await Message.create({
                chatId: chat.id, senderId: req.user.userId, content, type: 'system'
            });
            req.io.to(`chat_${chat.id}`).emit('receive_message', systemMsg);
            req.io.to(`chat_${chat.id}`).emit('order_status_updated', order);
        }
        res.json(order);
    } catch (error) {
        res.status(500).json({ error: "Ошибка" });
    }
};