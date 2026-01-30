const { Service, User, Category, sequelize } = require('../models/associations');
const { Op } = require('sequelize'); // Нам понадобится оператор Op для поиска

// 1. Получить все услуги (для главной страницы)
exports.getAllServices = async (req, res) => {
    try {
        const { categoryId, search, sort, page = 1 } = req.query;
        
        // 1. Настройка пагинации
        const limit = 10; // Сколько товаров на одной странице
        const offset = (page - 1) * limit; // Сколько товаров пропустить

        const whereCondition = {};
        if (categoryId) whereCondition.categoryId = categoryId;

        // 2. Умный поиск (использует созданный GIN индекс)
        if (search) {
            whereCondition.title = { [Op.iLike]: `%${search}%` };
        }

        // 3. Сортировка
        let orderRule = [['createdAt', 'DESC']];
        if (sort === 'price_asc') orderRule = [['price', 'ASC']];
        if (sort === 'price_desc') orderRule = [['price', 'DESC']];
        if (sort === 'rating') orderRule = [[{ model: User }, 'rating', 'DESC']];

        // 4. Запрос findAndCountAll возвращает и данные (rows), и общее число (count)
        const { count, rows } = await Service.findAndCountAll({
            where: whereCondition,
            limit: limit,
            offset: offset,
            include: [
                { model: User, attributes: ['username', 'rating', 'reviewsCount'] },
                { model: Category, attributes: ['name'] }
            ],
            order: orderRule,
            distinct: true // Нужно для корректного подсчета при использовании include
        });

        // Отдаем данные и мета-информацию о страницах
        res.json({
            services: rows,
            totalCount: count,
            totalPages: Math.ceil(count / limit),
            currentPage: parseInt(page)
        });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: "Ошибка БД" });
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