const { Service, User, Category } = require('../models/associations');

// 1. Получить все услуги (для главной страницы)
exports.getAllServices = async (req, res) => {
    try {
        const { categoryId } = req.query;
        const where = categoryId ? { categoryId } : {};
        const services = await Service.findAll({
            where,
            include: [
                // Подтягиваем имя продавца и его актуальный рейтинг
                { model: User, attributes: ['username', 'rating', 'reviewsCount'] },
                { model: Category, attributes: ['name'] }
            ],
            order: [['createdAt', 'DESC']]
        });
        res.json(services);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: "Ошибка БД при получении услуг" });
    }
};

// 2. Получить только мои услуги
exports.getMyServices = async (req, res) => {
    try {
        const services = await Service.findAll({ where: { userId: req.user.userId } });
        res.json(services);
    } catch (e) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
};

// 3. Создать новую услугу
exports.createService = async (req, res) => {
    try {
        const { title, price, categoryId } = req.body;
        
        // Создаем в базе
        const newService = await Service.create({ 
            title, 
            price, 
            categoryId, 
            userId: req.user.userId 
        });
        
        // Достаем заново со всеми данными (включая рейтинг автора) для сокетов
        const serviceWithData = await Service.findByPk(newService.id, {
            include: [
                { model: User, attributes: ['username', 'rating', 'reviewsCount'] }, 
                { model: Category, attributes: ['name'] }
            ]
        });

        // Рассылаем всем через Socket.io (req.io прокинут в index.js)
        req.io.emit('new_service_created', serviceWithData);
        
        res.status(201).json(serviceWithData);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: "Ошибка при создании услуги" });
    }
};

// 4. Удалить услугу
exports.deleteService = async (req, res) => {
    try {
        const service = await Service.findByPk(req.params.id);
        if (service && service.userId === req.user.userId) {
            await service.destroy();
            res.json({ message: "Удалено" });
        } else {
            res.status(403).json({ error: "Запрещено" });
        }
    } catch (e) {
        res.status(500).json({ error: "Ошибка при удалении" });
    }
};

// 5. Обновить цену
exports.updateService = async (req, res) => {
    try {
        const { price } = req.body;
        const service = await Service.findByPk(req.params.id);
        if (service && service.userId === req.user.userId) {
            service.price = price;
            await service.save();
            res.json(service);
        } else {
            res.status(403).json({ error: "Запрещено" });
        }
    } catch (e) {
        res.status(500).json({ error: "Ошибка при обновлении" });
    }
};