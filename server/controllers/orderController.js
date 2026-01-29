const { Order, Service, User, Chat, Message, sequelize } = require('../models/associations');

// Создать заказ
exports.createOrder = async (req, res) => {
    // 2. Начинаем транзакцию
    const t = await sequelize.transaction();

    try {
        const { serviceId } = req.body;

        // Важно: во все запросы поиска тоже передаем транзакцию, 
        // чтобы данные были "заморожены" для нас на время сделки
        const buyer = await User.findByPk(req.user.userId, { transaction: t });
        const service = await Service.findByPk(serviceId, { transaction: t });

        if (!service) {
            await t.rollback(); // Отменяем всё, если услуги нет
            return res.status(404).json({ error: 'Услуга не найдена' });
        }

        if (service.userId === req.user.userId) {
            await t.rollback(); // Отменяем всё, если это свой товар
            return res.status(403).json({ error: 'Нельзя купить свой товар' });
        }

        if (buyer.balance < service.price) {
            await t.rollback(); // Отменяем всё, если мало денег
            return res.status(400).json({ error: "Недостаточно средств!" });
        }

        // 3. Списываем деньги (передаем транзакцию)
        buyer.balance -= service.price;
        await buyer.save({ transaction: t });

        // 4. Создаем заказ (передаем транзакцию)
        const order = await Order.create({
            serviceId: service.id,
            buyerId: req.user.userId,
            totalPrice: service.price, 
            status: 'paid' 
        }, { transaction: t });

        // 5. Создаем системное сообщение (тоже часть транзакции)
        const chat = await Chat.findOne({ 
            where: { serviceId: service.id, buyerId: req.user.userId },
            transaction: t 
        });

        if (chat) {
            await Message.create({
                chatId: chat.id, 
                senderId: req.user.userId,
                content: `✅ ЗАКАЗ ОПЛАЧЕН. С баланса списано ${service.price} ₽`,
                type: 'system'
            }, { transaction: t });
        }

        // --- ФИНАЛ: Если мы дошли до сюда без ошибок, сохраняем всё в базу ---
        await t.commit();

        // Только ПОСЛЕ коммита отправляем уведомления в сокеты
        if (chat) {
            req.io.to(`chat_${chat.id}`).emit('receive_message', { type: 'system', content: `✅ ЗАКАЗ ОПЛАЧЕН` });
            req.io.to(`chat_${chat.id}`).emit('order_status_updated', order);
        }

        res.status(201).json(order);

    } catch (error) {

        await t.rollback();
        console.error("ОШИБКА ТРАНЗАКЦИИ:", error);
        res.status(500).json({ error: "Ошибка сервера при оплате" });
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


exports.updateStatus = async (req, res) => {
    
    const t = await sequelize.transaction();
    
    try {
        const { newStatus } = req.body;

        
        const order = await Order.findByPk(req.params.id, { 
            include: [Service],
            transaction: t 
        });

        if (!order) {
            await t.rollback();
            return res.status(404).json({ error: "Заказ не найден" });
        }

        if (order.status === 'completed') {
            
            await t.rollback();
            return res.status(400).json({ error: "Заказ уже завершен" });
        }

        
        if (newStatus === 'completed') {
            const seller = await User.findByPk(order.Service.userId, { transaction: t });
            
            if (seller) {
                seller.balance += order.totalPrice;
                
                await seller.save({ transaction: t });
                console.log(`Продавцу ${seller.username} начислено ${order.totalPrice} ₽`);
            }
        }

        
        order.status = newStatus;
        await order.save({ transaction: t });

        
        await t.commit();


        const chat = await Chat.findOne({ 
            where: { serviceId: order.serviceId, buyerId: order.buyerId } 
        });

        if (chat) {
            const content = newStatus === 'delivered' 
                ? "🚀 Продавец выполнил заказ. Покупатель, подтвердите получение!" 
                : "🎉 Сделка успешно завершена! Деньги переведены продавцу.";
            
            
            const systemMsg = await Message.create({
                chatId: chat.id,
                senderId: req.user.userId,
                content: content,
                type: 'system'
            });

            req.io.to(`chat_${chat.id}`).emit('receive_message', systemMsg);
            req.io.to(`chat_${chat.id}`).emit('order_status_updated', order);
        }

        res.json(order);

    } catch (error) {
        
        if (t) await t.rollback();
        console.error("ОШИБКА ОБНОВЛЕНИЯ СТАТУСА:", error);
        res.status(500).json({ error: "Ошибка сервера" });
    }
};
