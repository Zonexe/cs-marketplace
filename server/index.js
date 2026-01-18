require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./db'); 
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const http = require('http');
const { Server } = require('socket.io');
const { Op } = require('sequelize');


const { User, Service, Order, Category, Chat, Message } = require('./models/associations');

const SECRET_KEY = process.env.JWT_SECRET;
const app = express();
const server = http.createServer(app); 
const PORT = process.env.PORT || 3000;

// Инициализация Socket.io
const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173", 
        methods: ["GET", "POST"]
    }
});

app.use(cors()); 
app.use(express.json()); 

// --- MIDDLEWARE (ЗАЩИТА МАРШРУТОВ) ---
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
        console.error("Ошибка при логине:", error);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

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
                { model: Category, attributes: ['name'] }
            ]
        }); 
        res.json(services);
    } catch (error) {
        console.error("ПОЛНАЯ ОШИБКА ТУТ:", error); // Добавь эту строку!
        res.status(500).json({ error: "Ошибка БД" });
    }
});

app.get('/api/my-services', authenticateToken, async (req, res) => {
    try {
        const services = await Service.findAll({ where: { userId: req.user.userId } });
        res.json(services); 
    } catch (error) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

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
        console.error(error);
        res.status(500).json({ error: "Ошибка создания услуги" });
    }
});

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

// --- ЗАКАЗЫ (ORDERS) ---

app.post('/api/orders', authenticateToken, async (req, res) => {
    try {
        const { serviceId } = req.body;
        const service = await Service.findByPk(serviceId);
        if (!service) return res.status(404).json({ error: 'Услуга не найдена' });
        if (service.userId === req.user.userId) return res.status(403).json({ error: 'Нельзя купить свой товар' });

        // 1. Создаем заказ
        const order = await Order.create({
            serviceId: service.id,
            buyerId: req.user.userId,
            totalPrice: service.price, 
            status: 'paid' 
        });

        // 2. Находим чат между этими людьми по этой услуге
        const chat = await Chat.findOne({
            where: { serviceId: service.id, buyerId: req.user.userId }
        });

        if (chat) {
            // 3. Создаем системное сообщение
            const systemMsg = await Message.create({
                chatId: chat.id,
                senderId: req.user.userId, // Формально отправитель - покупатель
                content: `✅ ЗАКАЗ ОПЛАЧЕН. Номер заказа: #${order.id}`,
                type: 'system' // ВОТ ОНО - ОТЛИЧИЕ!
            });

            // 4. Мгновенно шлем в сокеты
            io.to(`chat_${chat.id}`).emit('receive_message', systemMsg);
        }

        res.status(201).json(order);
    } catch (error) {
        res.status(500).json({ error: "Ошибка" });
    }
});

app.get('/api/my-purchases', authenticateToken, async (req, res) => {
    try{
        const purchases = await Order.findAll({
            where: { buyerId: req.user.userId },
            include: [{ model: Service, include: { model: User, attributes: ['username'] } }]
        });
        res.json(purchases);
    } catch (error){
        res.status(500).json({error:"Ошибка при выводе покупок"});
    }
});

app.get('/api/my-sales', authenticateToken, async (req, res) => {
    try {
        const sales = await Order.findAll({
            include: [
                { model: Service, where: { userId: req.user.userId }, attributes: ['title', 'price'] },
                { model: User, as: 'buyer', attributes: ['username', 'email'] }
            ]
        });
        res.json(sales);
    } catch (error) {
        res.status(500).json({ error: "Ошибка при получении списка продаж" });
    }
});

// --- КАТЕГОРИИ ---

app.get('/api/categories', async (req, res) => {
    try {
        const categories = await Category.findAll();
        res.json(categories);
    } catch (e) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// --- SOCKET.IO (МЕССЕНДЖЕР) ---

// Логика Socket.io
io.on('connection', (socket) => {
    console.log('Пользователь подключился к сокетам:', socket.id);

    // 1. Вход в комнату чата
    // Когда пользователь открывает переписку, он сообщает серверу ID чата
    socket.on('join_chat', (chatId) => {
        socket.join(`chat_${chatId}`); // Создаем виртуальную комнату только для этого чата
        console.log(`Пользователь зашел в комнату: chat_${chatId}`);
    });

    // 2. Отправка сообщения
    socket.on('send_message', async (data) => {
        try {
            const { chatId, senderId, content } = data;

            // Сохраняем сообщение в базу данных, чтобы оно не пропало
            const newMessage = await Message.create({
                chatId,
                senderId,
                content
            });

            // Достаем сообщение еще раз, но уже с данными отправителя (для красоты на фронтенде)
            const messageWithSender = await Message.findByPk(newMessage.id, {
                include: { model: User, as: 'sender', attributes: ['username'] }
            });

            // Рассылаем сообщение ВСЕМ, кто сейчас находится в этой комнате
            io.to(`chat_${chatId}`).emit('receive_message', messageWithSender);

        } catch (error) {
            console.error('Ошибка при отправке сообщения:', error);
        }
    });

    socket.on('disconnect', () => {
        console.log('Пользователь отключился');
    });
});

app.post('/api/chats', authenticateToken, async (req, res) => {
    try {
        const { serviceId } = req.body;
        const service = await Service.findByPk(serviceId);
        if (!service) return res.status(404).json({ error: "Услуга не найдена" });

        // findOrCreate возвращает МАССИВ [чат, создано_ли]
        const [chat, created] = await Chat.findOrCreate({
            where: {
                serviceId: serviceId,
                buyerId: req.user.userId,
                sellerId: service.userId 
            }
        });

        // ОТПРАВЛЯЕМ ТОЛЬКО ОБЪЕКТ ЧАТА
        res.json(chat); 
    } catch (error) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

app.get('/api/chats', authenticateToken, async (req, res) => {
    try {
        // 1. Ищем ВСЕ чаты, где текущий пользователь либо покупатель, либо продавец
        const chats = await Chat.findAll({
            where: {
                [Op.or]: [
                    { buyerId: req.user.userId },
                    { sellerId: req.user.userId }
                ]
            },
            // 2. Подтягиваем данные, чтобы на фронтенде было имя и название товара
            include: [
                { model: Service, attributes: ['title'] },
                { model: User, as: 'buyer', attributes: ['username'] },
                { model: User, as: 'seller', attributes: ['username'] }
            ],
            order: [['updatedAt', 'DESC']] // Самые свежие переписки будут вверху
        });

        // 3. Отправляем массив чатов
        res.json(chats);

    } catch (e) {
        console.error(e);
        res.status(500).json({ error: "Ошибка при получении списка чатов" });
    }
});

app.get('/api/chats/:id', authenticateToken, async (req, res) => {
    try {
        const chat = await Chat.findByPk(req.params.id, {
            include: [
                { model: Service },
                { model: User, as: 'seller', attributes: ['username'] },
                { model: User, as: 'buyer', attributes: ['username'] }
            ]
        });
        res.json(chat);
    } catch (e) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

app.get('/api/chats/:chatId/messages', authenticateToken, async (req, res) => {
    try {
        const messages = await Message.findAll({
            where: { chatId: req.params.chatId },
            // Добавим сортировку по времени создания (от старых к новым)
            order: [['createdAt', 'ASC']],
            // Можно подтянуть имя отправителя, чтобы фронтенду было легче
            include: { model: User, as: 'sender', attributes: ['username'] }
        });
        res.json(messages);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: "Ошибка при получении сообщений" });
    }
});

// --- ЗАПУСК СЕРВЕРА ---
async function start() {
    try {
        await sequelize.authenticate();
        await sequelize.sync({ alter: true });
        
        const count = await Category.count();
        if (count === 0) {
            await Category.bulkCreate([
                { name: 'Персональные тренировки' },
                { name: 'Разбор карт / Демок' },
                { name: 'Буст ELO' },
                { name: 'Тренировки команд' }
            ]);
            console.log('Категории созданы!');
        }

        server.listen(PORT, () => {
            console.log(`Сервер и Чат запущены на http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Ошибка старта:', error);
    }
}

start();