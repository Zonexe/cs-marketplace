require('dotenv').config();
const express = require('express');
const cors = require('cors'); // 1. Сначала импортируем библиотеку
const sequelize = require('./db'); 
const { User, Service } = require('./models/associations');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const SECRET_KEY = process.env.JWT_SECRET;

const app = express();
const PORT = process.env.PORT || 3000;  // 2. ТОЛЬКО ТЕПЕРЬ создаем само приложение app

// 3. И только ПОСЛЕ создания app используем прослойки (middleware)
app.use(cors()); 
app.use(express.json()); 

// 1. Главная
app.get('/', (req, res) => {
    res.send('<h1>Бэкенд CS-Marketplace: База данных и Связи настроены!</h1>');
});

const authenticateToken = (req, res, next) => {
    // 1. Пытаемся достать заголовок Authorization
    const authHeader = req.headers['authorization'];
    
    // 2. Проверяем, что он есть и начинается с "Bearer "
    // (метод split(' ') разделит строку "Bearer токен" на массив из двух элементов)
    const token = authHeader && authHeader.split(' ')[1]; 

    if (!token) {
        return res.status(401).json({ error: "Требуется авторизация" });
    }

    // 3. Проверка токена
    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) {
            return res.status(403).json({ error: "Токен недействителен или просрочен" });
        }
        req.user = user; // Записываем данные из токена в запрос
        next(); // Пропускаем к следующей функции (созданию услуги)
    });
};
// --- ПОЛЬЗОВАТЕЛИ ---

// 2. Регистрация нового пользователя
app.post('/api/users', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = await User.create({ 
            username, 
            email, 
            password: hashedPassword 
        });

        const userResponse = newUser.toJSON();
        delete userResponse.password;

        // Отправляем ТОЛЬКО ОДИН ответ
        res.status(201).json(userResponse); 
    } catch (error) {
        res.status(400).json({ error: "Ошибка при регистрации" });
    }
});

// 3. Получить всех пользователей (для теста)
app.get('/api/users', async (req, res) => {
    const users = await User.findAll({ include: Service }); // Покажет юзеров и их товары
    res.json(users);
});


// --- УСЛУГИ ---

// 4. Получение ВСЕХ услуг (теперь с данными о продавце!)
// Добавляем authenticateToken вторым параметром
app.post('/api/services', authenticateToken, async (req, res) => {
    try {
        const { title, price } = req.body;
        const userId = req.user.userId; // Берем ID из токена (безопасно!)

        const newService = await Service.create({ title, price, userId });
        res.status(201).json(newService);
    } catch (error) {
        res.status(500).json({ error: "Ошибка создания услуги" });
    }
});
// 5. Получение ОДНОЙ услуги по ID
app.get('/api/services/:id', async (req, res) => {
    try {
        const service = await Service.findByPk(req.params.id, {
            include: { model: User, attributes: ['username'] }
        });
        
        if (service) {
            res.json(service);
        } else {
            res.status(404).json({ error: "Услуга не найдена" });
        }
    } catch (error) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// 6. Добавление новой услуги (теперь ОБЯЗАТЕЛЬНО с userId)
app.post('/api/services', async (req, res) => {
    try {
        const { title, price, userId } = req.body;

        if (!title || !price || !userId) {
            return res.status(400).json({ error: "Укажите название, цену и ID пользователя (userId)" });
        }

        // Проверяем, существует ли такой пользователь
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({ error: "Пользователь (продавец) не найден" });
        }

        const newService = await Service.create({ title, price, userId });
        res.status(201).json(newService);
    } catch (error) {
        res.status(500).json({ error: "Ошибка при сохранении" });
    }
});

// 7. Удаление
app.delete('/api/services/:id', authenticateToken, async (req, res) => {
    try {
        // 1. Ищем саму услугу (объект), а не просто ID
        const service = await Service.findByPk(req.params.id);

        // 2. Сначала проверяем, существует ли она вообще
        if (!service) {
            return res.status(404).json({ error: "Услуга не найдена" });
        }

        // 3. Проверяем, является ли текущий юзер владельцем
        // service.userId - из базы, req.user.userId - из токена
        if (service.userId !== req.user.userId) {
            return res.status(403).json({ error: "Запрещено! Вы не можете удалять чужие услуги" });
        }

        // 4. САМОЕ ВАЖНОЕ: Если мы дошли досюда, значит всё ок. Удаляем!
        await service.destroy();

        // 5. Отвечаем клиенту
        res.json({ message: "Услуга успешно удалена" });

    } catch (error) {
        console.error(error); // Всегда логируй ошибки в консоль сервера
        res.status(500).json({ error: "Ошибка на стороне сервера" });
    }
});

// 8. Редактирование
app.patch('/api/services/:id', authenticateToken, async (req, res) => {
    try {
        const { title, price } = req.body;
        
        // 1. Ищем услугу
        const service = await Service.findByPk(req.params.id);

        // 2. Проверяем, существует ли она вообще (предотвращаем падение сервера)
        if (!service) {
            return res.status(404).json({ error: "Услуга не найдена" });
        }

        // 3. Проверяем владельца (Если владелец НЕ я — выкидываем ошибку)
        if (service.userId !== req.user.userId) {
            return res.status(403).json({ error: "Вы не можете редактировать чужой товар" });
        }

        // 4. Если мы дошли досюда — значит это наш товар. Обновляем.
        if (title) service.title = title;
        if (price) service.price = price;

        await service.save();
        res.json(service);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка на сервере" });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        // Достаем и почту, и никнейм. Кто-то из них может быть пустым.
        const { email, username, password } = req.body;

        // 1. Ищем пользователя по почте ИЛИ по никнейму
        const user = await User.findOne({ 
            where: {
                [require('sequelize').Op.or]: [
                    email ? { email } : null,
                    username ? { username } : null
                ].filter(Boolean) // Убираем пустые значения
            } 
        });

        if (!user) {
            return res.status(404).json({ error: "Пользователь не найден" });
        }

        // 2. Сравнение пароля
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: "Неверный пароль" });
        }

        // 3. Генерация токена
        const token = jwt.sign(
            { userId: user.id, role: user.role }, 
            SECRET_KEY, 
            { expiresIn: '24h' }
        );

        res.json({ token, username: user.username, id: user.id });

    } catch (error) {
        // ОЧЕНЬ ВАЖНО: выводим ошибку в консоль VS Code, чтобы видеть, что именно сломалось
        console.error("Ошибка при логине:", error);
        res.status(500).json({ error: "Ошибка на стороне сервера" });
    }
});

async function start() {
    try {
        await sequelize.authenticate();
        // alter: true обновит таблицы (добавит новые колонки, если они появились)
        await sequelize.sync({ alter: true }); 
        console.log('Подключение к PostgreSQL успешно!');

        app.listen(PORT, () => {
            console.log(`Сервер: http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Критическая ошибка:', error);
    }
}

// 2. Получение ВСЕХ услуг из БД
app.get('/api/services', async (req, res) => {
    try {
        const services = await Service.findAll({
            include: { model: User, attributes: ['username', 'email'] }
        }); 
        res.json(services);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка при получении данных из БД" });
    }
    });

app.get('/api/my-services', authenticateToken, async (req, res) => {
    try {

        const services = await Service.findAll({ 
            where: { userId: req.user.userId } 
        });


        res.json(services); 
    }
    catch (error) {
        console.error(error); 
        res.status(500).json({ error: "Ошибка при получении ваших услуг" });
    }
});


app.post('/api/auth/check-email', async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ where: { email } });
        
        // Отправляем true, если пользователь найден, и false, если нет
        res.json({ exists: !!user });
    } catch (error) {
        res.status(500).json({ error: "Ошибка при проверке почты" });
    }
});


start();