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

const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173", 
        methods: ["GET", "POST"]
    }
});

app.use(cors()); 
app.use(express.json()); 

// --- MIDDLEWARE ---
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
            where: { [Op.or]: [email ? { email } : null, username ? { username } : null].filter(Boolean) } 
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

app.get('/api/auth/profile', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;

        // 1. Считаем ПОТРАЧЕНО (Остается как было)
        const spent = await Order.sum('totalPrice', { 
            where: { buyerId: userId } 
        }) || 0;

        // 2. Считаем ЗАРАБОТАНО (Исправлено!)
        const earned = await Order.sum('totalPrice', {
            include: [{
                model: Service,
                where: { userId: userId },
                attributes: [] // <--- ВАЖНО: говорим не доставать колонки Service
            }],
            where: { status: 'completed' }
        }) || 0;

        // 3. Получаем самого пользователя
        const user = await User.findByPk(userId, {
            attributes: ['id', 'username', 'email', 'createdAt'],
            include: Service
        });

        res.json({
            user,
            stats: { spent, earned }
        });

    } catch (error) {
        console.error("Ошибка статистики:", error);
        res.status(500).json({ error: "Ошибка при получении профиля" });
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
            ],
            order: [['createdAt', 'DESC']]
        }); 
        res.json(services);
    } catch (error) {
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
        const newService = await Service.create({ title, price, categoryId, userId: req.user.userId });

        const serviceWithData = await Service.findByPk(newService.id, {
            include: [
                { model: User, attributes: ['username'] }, 
                { model: Category, attributes: ['name'] }
            ]
        });

        io.emit('new_service_created', serviceWithData);
        res.status(201).json(serviceWithData);
    } catch (error) {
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
        const { price } = req.body;
        const service = await Service.findByPk(req.params.id);
        if (!service) return res.status(404).json({ error: "Не найдено" });
        if (service.userId !== req.user.userId) return res.status(403).json({ error: "Чужое!" });
        service.price = price;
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
        if (!service) return res.status(404).json({ error: 'Не найдено' });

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

            // 1. Отправляем сообщение
            io.to(`chat_${chat.id}`).emit('receive_message', systemMsg);

            // 2. ВОТ ЭТА СТРОКА НУЖНА: Сообщаем об обновлении статуса!
            io.to(`chat_${chat.id}`).emit('order_status_updated', order);
        }
        res.status(201).json(order);
    } catch (error) {
        res.status(500).json({ error: "Ошибка" });
    }
});

app.patch('/api/orders/:id/status', authenticateToken, async (req, res) => {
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
                chatId: chat.id,
                senderId: req.user.userId,
                content: content,
                type: 'system'
            });
            io.to(`chat_${chat.id}`).emit('receive_message', systemMsg);
            io.to(`chat_${chat.id}`).emit('order_status_updated', order);
        }
        res.json(order);
    } catch (error) {
        res.status(500).json({ error: "Ошибка сервера" });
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

// --- ЧАТЫ И КАТЕГОРИИ ---

app.get('/api/categories', async (req, res) => {
    try {
        const categories = await Category.findAll();
        res.json(categories);
    } catch (e) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

app.post('/api/chats', authenticateToken, async (req, res) => {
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
});

app.get('/api/chats', authenticateToken, async (req, res) => {
    try {
        const chats = await Chat.findAll({
            where: { [Op.or]: [{ buyerId: req.user.userId }, { sellerId: req.user.userId }] },
            include: [{ model: Service }, { model: User, as: 'buyer' }, { model: User, as: 'seller' }]
        });
        res.json(chats);
    } catch (e) {
        res.status(500).json({ error: "Ошибка" });
    }
});

app.get('/api/chats/:id', authenticateToken, async (req, res) => {
    try {
        const chat = await Chat.findByPk(req.params.id, {
            include: [{ model: Service }, { model: User, as: 'seller' }, { model: User, as: 'buyer' }]
        });
        const order = await Order.findOne({
            where: { serviceId: chat.serviceId, buyerId: chat.buyerId },
            order: [['createdAt', 'DESC']]
        });
        res.json({ chat, order });
    } catch (e) {
        res.status(500).json({ error: "Ошибка" });
    }
});

app.get('/api/chats/:chatId/messages', authenticateToken, async (req, res) => {
    try {
        const messages = await Message.findAll({
            where: { chatId: req.params.chatId },
            order: [['createdAt', 'ASC']],
            include: { model: User, as: 'sender', attributes: ['username'] }
        });
        res.json(messages);
    } catch (e) {
        res.status(500).json({ error: "Ошибка" });
    }
});

// --- SOCKET.IO ---
io.on('connection', (socket) => {
    socket.on('join_chat', (chatId) => {
        socket.join(`chat_${chatId}`);
    });

    socket.on('send_message', async (data) => {
        try {
            const { chatId, senderId, content } = data;
            const newMessage = await Message.create({ chatId, senderId, content });
            const msgWithSender = await Message.findByPk(newMessage.id, {
                include: { model: User, as: 'sender', attributes: ['username'] }
            });
            io.to(`chat_${chatId}`).emit('receive_message', msgWithSender);
        } catch (error) {
            console.error(error);
        }
    });
});

// --- ЗАПУСК ---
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