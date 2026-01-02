require('dotenv').config();
const { Sequelize } = require('sequelize');

// Настройка подключения
// 'database', 'username', 'password'
const sequelize = new Sequelize(
    process.env.DB_NAME,      // Имя базы из .env
    process.env.DB_USER,      // Юзер из .env
    process.env.DB_PASSWORD,  // Пароль из .env
    {
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        dialect: 'postgres',
        logging: false
    }
);

module.exports = sequelize;