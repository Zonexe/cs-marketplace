const { Sequelize } = require('sequelize');

// Настройка подключения
// 'database', 'username', 'password'
const sequelize = new Sequelize('cs_marketplace', 'postgres', 'root', {
    host: 'localhost',
    dialect: 'postgres',
    logging: false // Чтобы не спамить лишними логами в консоль
});

module.exports = sequelize;