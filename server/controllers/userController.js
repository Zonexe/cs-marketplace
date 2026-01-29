const { User, Service, Order, Review } = require('../models/associations');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const sequelize = require('../db');

const SECRET_KEY = process.env.JWT_SECRET;

// 1. Проверка почты
exports.checkEmail = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ where: { email } });
        res.json({ exists: !!user });
    } catch (error) {
        res.status(500).json({ error: "Ошибка при проверке почты" });
    }
};

// 2. Регистрация
exports.register = async (req, res) => {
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
        res.status(201).json(userResponse); 
    } catch (error) {
        res.status(400).json({ error: "Ошибка при регистрации" });
    }
};

// 3. Логин
exports.login = async (req, res) => {
    try {
        const { email, username, password } = req.body;
        
        // ЛОГ 1: Что прислал фронтенд?
        console.log("Данные из фронтенда:", { email, username, password });

        const user = await User.findOne({ 
            where: {
                [Op.or]: [
                    email ? { email } : null,
                    username ? { username } : null
                ].filter(Boolean)
            } 
        });

        if (!user) {
            // ЛОГ 2: Нашли ли мы кого-то в базе?
            console.log("Пользователь не найден в базе по этим данным");
            return res.status(401).json({ error: "Неверный логин или пароль" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        
        // ЛОГ 3: Совпал ли пароль?
        console.log("Результат сравнения пароля:", isMatch);

        if (!isMatch) {
            return res.status(401).json({ error: "Неверный логин или пароль" });
        }

        const token = jwt.sign({ userId: user.id }, SECRET_KEY, { expiresIn: '24h' });
        res.json({ token, username: user.username, id: user.id });

    } catch (error) {
        console.error("КРИТИЧЕСКАЯ ОШИБКА ЛОГИНА:", error);
        res.status(500).json({ error: "Ошибка сервера" });
    }
};

// 4. Профиль (твоя логика статистики)
exports.getProfile = async (req, res) => {
    try {
        const userId = req.user.userId;

        // 1. Считаем траты и доходы (уже было)
        const spent = await Order.sum('totalPrice', { where: { buyerId: userId } }) || 0;
        const earned = await Order.sum('totalPrice', {
            include: [{ model: Service, where: { userId: userId }, attributes: [] }],
            where: { status: 'completed' }
        }) || 0;

        
        const ratingData = await Review.findOne({
            where: { sellerId: userId },
            attributes: [
                [sequelize.fn('AVG', sequelize.col('rating')), 'averageRating'],
                [sequelize.fn('COUNT', sequelize.col('id')), 'reviewsCount']
            ],
            raw: true
        });

        const user = await User.findByPk(userId, {
            attributes: ['id', 'username', 'email', 'createdAt','balance'],
            include: Service
        });

        res.json({ 
            user, 
            stats: { 
                spent, 
                earned,

                rating: parseFloat(ratingData.averageRating || 0).toFixed(1),
                reviewsCount: parseInt(ratingData.reviewsCount || 0)
            } 
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка сервера" });
    }
};

// 5. Обновление ника/пароля
exports.updateProfile = async (req, res) => {
    try {
        const { newUsername, newPassword } = req.body;
        const user = await User.findByPk(req.user.userId);
        if (!user) return res.status(404).json({ error: "Пользователь не найден" });

        if (newUsername) user.username = newUsername;
        if (newPassword) {
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(newPassword, salt);
        }
        await user.save();
        res.json({ user: { id: user.id, username: user.username } });
    } catch (error) {
        res.status(500).json({ error: "Ошибка при обновлении" });
    }
};