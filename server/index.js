require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const sequelize = require('./db'); 


// Импорт моделей для сидинга (наполнения базы)
const { User, Service, Order, Category, Chat, Message, Review } = require('./models/associations');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// 1. Инициализация Socket.io
const io = new Server(server, {
    cors: { origin: "http://localhost:5173", methods: ["GET", "POST"] }
});

// 2. Middleware: прокидываем сокеты в каждый запрос
app.use((req, res, next) => {
    req.io = io; 
    next();
});

app.use(cors()); 
app.use(express.json());


// 3. ПОДКЛЮЧЕНИЕ РОУТОВ (Карта твоего сайта)
const authRoutes = require('./routes/userRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const orderRoutes = require('./routes/orderRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const chatRoutes = require('./routes/chatRoutes');
const reviewRoutes = require('./routes/reviewRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/reviews', reviewRoutes);

// Главная заглушка
app.get('/', (req, res) => res.send('CS-Marketplace API is running...'));

// 4. ЛОГИКА SOCKET.IO (Оставляем тут или выносим в отдельный сервис)
io.on('connection', (socket) => {
    console.log('Новое подключение к сокету:', socket.id);

    // 1. Идентификация пользователя (создаем личную комнату)
    socket.on('identify', (userId) => {
        const roomName = `user_${userId}`;
        socket.join(roomName);
        console.log(`Пользователь ${userId} теперь в личной комнате: ${roomName}`);
    });

    socket.on('join_chat', (chatId) => {
        socket.join(`chat_${chatId}`);
    });

socket.on('send_message', async (data) => {
        try {
            const { chatId, senderId, content } = data;

            // 1. Сохраняем сообщение в базу
            const newMessage = await Message.create({ chatId, senderId, content });
            
            // Достаем сообщение с данными отправителя для красивого вывода
            const msgWithSender = await Message.findByPk(newMessage.id, {
                include: { model: User, as: 'sender', attributes: ['username'] }
            });

            // 2. Рассылаем всем ВНУТРИ чата (чтобы сообщение появилось в окне)
            io.to(`chat_${chatId}`).emit('receive_message', msgWithSender);

            // 3. ЛОГИКА УВЕДОМЛЕНИЙ (КРАСНАЯ ТОЧКА)
            // Находим данные чата, чтобы понять, кто второй участник
            const chat = await Chat.findByPk(chatId);
            
            if (chat) {
                // Определяем получателя:
                // Если отправил покупатель — получает продавец.
                // Если отправил продавец — получает покупатель.
                // Используем Number(), так как из сокетов ID иногда прилетает строкой.
                const receiverId = Number(senderId) === Number(chat.buyerId) 
                    ? chat.sellerId 
                    : chat.buyerId;

                console.log(`Отправитель: ${senderId}, Получатель уведомления: ${receiverId}`);

                // Отправляем сигнал в личную комнату получателя
                io.to(`user_${receiverId}`).emit('new_notification', {
                    chatId: chat.id,
                    senderName: msgWithSender.sender.username,
                    text: content
                });
            }
        } catch (error) {
            console.error("Ошибка сокетов при отправке:", error);
        }
    });

    socket.on('disconnect', () => {
        console.log('Пользователь отключился');
    });
});

// 5. ЗАПУСК С БАЗОЙ ДАННЫХ
async function start() {
    try {
        await sequelize.authenticate();
        await sequelize.sync({ alter: true });
        
        // Авто-создание категорий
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
            console.log(`🚀 Сервер запущен: http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Ошибка старта:', error);
    }
}

start();