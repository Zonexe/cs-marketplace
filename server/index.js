require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./db'); 
const { User, Service, Order, Category } = require('./models/associations');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const SECRET_KEY = process.env.JWT_SECRET;
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors()); 
app.use(express.json()); 

// --- MIDDLEWARE (ОХРАНА) ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; 
    if (!token) return res.status(401).json({ error: "Требуется авторизация" });

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.status(403).json({ error: "Токен недействителен" });
        req.user = user;
        next();
    });
};

// --- ОБЩИЕ МАРШРУТЫ ---
app.get('/', (req, res) => {
    res.send('<h1>Бэкенд CS-Marketplace запущен!</h1>');
});

// --- АВТОРИЗАЦИЯ И ПРОФИЛЬ ---

app.post('/api/auth/check-email', async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ where: { email } });
        res.json({ exists: !!user });
    } catch (error) {
        res.status(500).json({ error: "Ошибка при проверке почты" });
    }
});

//-------------------------------------------------------------------------------------------------------------------------------------

app.post('/api/users', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const newUser = await User.create({ username, email, password: hashedPassword });
        const userResponse = newUser.toJSON();
        delete userResponse.password;
        res.status(201).json(userResponse); 
    } catch (error) {
        res.status(400).json({ error: "Ошибка при регистрации" });
    }
});

//-------------------------------------------------------------------------------------------------------------------------------------

app.post('/api/login', async (req, res) => {
    try {
        const { email, username, password } = req.body;
        const user = await User.findOne({ 
            where: { [require('sequelize').Op.or]: [email ? { email } : null, username ? { username } : null].filter(Boolean) } 
        });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: "Неверный логин или пароль" });
        }
        const token = jwt.sign({ userId: user.id, role: user.role }, SECRET_KEY, { expiresIn: '24h' });
        res.json({ token, username: user.username, id: user.id });
    } catch (error) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

//-------------------------------------------------------------------------------------------------------------------------------------

app.get('/api/auth/profile', authenticateToken, async (req, res) => {
    try {
        const user = await User.findByPk(req.user.userId, {
            attributes: ['id', 'username', 'email', 'createdAt'],
            include: Service 
        });
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

//-------------------------------------------------------------------------------------------------------------------------------------

app.patch('/api/auth/update', authenticateToken, async (req, res) => {
    try {
        const { newUsername, newPassword } = req.body;
        const user = await User.findByPk(req.user.userId);
        if (!user) return res.status(404).json({ error: "Пользователь не найден" });

        if (newUsername && newUsername !== user.username) user.username = newUsername;
        if (newPassword) {
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(newPassword, salt);
        }
        await user.save();
        res.json({ message: "Успешно", user: { id: user.id, username: user.username, email: user.email } });
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') return res.status(400).json({ error: "Ник занят" });
        res.status(500).json({ error: "Ошибка обновления" });
    }
});

// --- УСЛУГИ (SERVICES) ---

app.get('/api/services', async (req, res) => {
    try {
        const services = await Service.findAll({
            include: [
                { model: User, attributes: ['username'] },
                { model: Category, attributes: ['name'] } // Убедись, что это здесь есть!
            ]
        }); 
        res.json(services);
    } catch (error) {
        res.status(500).json({ error: "Ошибка БД" });
    }
});

//-------------------------------------------------------------------------------------------------------------------------------------

app.get('/api/my-services', authenticateToken, async (req, res) => {
    try {
        const services = await Service.findAll({ where: { userId: req.user.userId } });
        res.json(services); 
    } catch (error) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

//-------------------------------------------------------------------------------------------------------------------------------------

app.post('/api/services', authenticateToken, async (req, res) => {
    try {
        // 1. Достаем categoryId из присланных данных
        const { title, price, categoryId } = req.body; 

        const newService = await Service.create({ 
            title, 
            price, 
            categoryId, // 2. ОБЯЗАТЕЛЬНО записываем его в базу
            userId: req.user.userId 
        });
        res.status(201).json(newService);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка создания услуги" });
    }
});

//-------------------------------------------------------------------------------------------------------------------------------------

app.delete('/api/services/:id', authenticateToken, async (req, res) => {
    try {
        const service = await Service.findByPk(req.params.id);
        if (!service) return res.status(404).json({ error: "Не найдено" });
        if (service.userId !== req.user.userId) return res.status(403).json({ error: "Чужое!" });
        await service.destroy();
        res.json({ message: "Удалено" });
    } catch (error) {
        res.status(500).json({ error: "Ошибка" });
    }
});

//-------------------------------------------------------------------------------------------------------------------------------------

app.patch('/api/services/:id', authenticateToken, async (req, res) => {
    try {
        const { title, price } = req.body;
        const service = await Service.findByPk(req.params.id);
        if (!service) return res.status(404).json({ error: "Не найдено" });
        if (service.userId !== req.user.userId) return res.status(403).json({ error: "Чужое!" });
        if (title) service.title = title;
        if (price) service.price = price;
        await service.save();
        res.json(service);
    } catch (error) {
        res.status(500).json({ error: "Ошибка" });
    }
});

//-------------------------------------------------------------------------------------------------------------------------------------
app.post('/api/orders', authenticateToken, async (req, res) => {
    try {
        const { serviceId } = req.body;
        const service = await Service.findByPk(serviceId);

        if (!service) return res.status(404).json({ error: 'Услуга не найдена' });

        if (service.userId === req.user.userId) {
            return res.status(403).json({ error: 'Нельзя купить свой товар' });
        }

        // ПРОВЕРЬ: используется ли здесь заглавная буква 'Order'?
        const order = await Order.create({
            serviceId: service.id,
            buyerId: req.user.userId,
            totalPrice: service.price, 
            status: 'paid' 
        });

        res.status(201).json(order);
    } catch (error) {
        console.error("ОШИБКА ТУТ:", error); // ЭТО ПОМОЖЕТ НАМ УВИДЕТЬ ПРИЧИНУ В ТЕРМИНАЛЕ
        res.status(500).json({ error: "Ошибка при оформлении заказа" });
    }
});
//-------------------------------------------------------------------------------------------------------------------------------------

app.get( '/api/my-purchases',authenticateToken,async (req,res) => {

    try{
        const purchases = await Order.findAll({
    where: { buyerId: req.user.userId },
    include: [
        {
            model: Service,
            include: { model: User, attributes: ['username'] } // Кто продал
        }
    ]
})
res.json(purchases);
    } catch (error){
        res.status(500).json({error:"Ошибка при выводе покупок"})
    }


});

//-------------------------------------------------------------------------------------------------------------------------------------
app.get('/api/categories', async (req, res) => {
    try {
        const categories = await Category.findAll();
        res.json(categories);
    } catch (e) {
        res.status(500).json({ error: "Ошибка при получении категорий" });
    }
});
//-------------------------------------------------------------------------------------------------------------------------------------
app.post('/api/services', authenticateToken, async (req, res) => {
    try {
        const { title, price, categoryId } = req.body;
        const newService = await Service.create({ 
            title, 
            price, 
            categoryId, 
            userId: req.user.userId 
        });
        res.status(201).json(newService);
    } catch (error) {
        res.status(500).json({ error: "Ошибка создания услуги" });
    }
});

//-------------------------------------------------------------------------------------------------------------------------------------

app.get('/api/my-sales', authenticateToken, async (req, res) => {
    try {
        const sales = await Order.findAll({
            include: [
                {
                    model: Service,
                    where: { userId: req.user.userId }, // Ищем только ЗАКАЗЫ моих услуг
                    attributes: ['title', 'price']
                },
                {
                    model: User,
                    as: 'buyer', // Кто купил у меня
                    attributes: ['username', 'email']
                }
            ]
        });
        res.json(sales);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка при получении списка продаж" });
    }
});

//-------------------------------------------------------------------------------------------------------------------------------------

// --- ЗАПУСК ---
async function start() {
    try {
        await sequelize.authenticate();
        await sequelize.sync({ alter: true });
        console.log('Подключение к PostgreSQL успешно!');


const count = await Category.count();
        if (count === 0) {
            await Category.bulkCreate([
                { name: 'Персональные тренировки' },
                { name: 'Разбор карт / Демок' },
                { name: 'Буст ELO' },
                { name: 'Тренировки команд' }
            ]);
            console.log('Начальные категории для CS-Marketplace созданы!');
        }
        // ------------------------

        app.listen(PORT, () => console.log(`Сервер: http://localhost:${PORT}`));
    } catch (error) {
        console.error('Критическая ошибка:', error);
    }
}

start();