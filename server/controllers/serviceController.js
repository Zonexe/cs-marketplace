const { Service, User, Category } = require('../models/associations');

exports.getAllServices = async (req, res) => {
    try {
        const { categoryId } = req.query;
        const where = categoryId ? { categoryId } : {};
        const services = await Service.findAll({
            where,
            include: [
                { model: User, attributes: ['username'] },
                { model: Category, attributes: ['name'] }
            ],
            order: [['createdAt', 'DESC']]
        });
        res.json(services);
    } catch (e) {
        res.status(500).json({ error: "Ошибка БД" });
    }
};

exports.getMyServices = async (req, res) => {
    try {
        const services = await Service.findAll({ where: { userId: req.user.userId } });
        res.json(services);
    } catch (e) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
};

exports.createService = async (req, res) => {
    try {
        const { title, price, categoryId } = req.body;
        const newService = await Service.create({ title, price, categoryId, userId: req.user.userId });
        
        const serviceWithData = await Service.findByPk(newService.id, {
            include: [{ model: User, attributes: ['username'] }, { model: Category, attributes: ['name'] }]
        });

        // Используем req.io, который мы прокинули в index.js
        req.io.emit('new_service_created', serviceWithData);
        
        res.status(201).json(serviceWithData);
    } catch (e) {
        res.status(500).json({ error: "Ошибка создания" });
    }
};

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
        res.status(500).json({ error: "Ошибка" });
    }
};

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
        res.status(500).json({ error: "Ошибка" });
    }
};