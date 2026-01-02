const { DataTypes } = require('sequelize');
const sequelize = require('../db'); // Наш файл подключения

const Service = sequelize.define('Service', {
    // Sequelize сам создаст ID автоматически
    title: {
        type: DataTypes.STRING,
        allowNull: false // Не может быть пустым
    },
    price: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
});

module.exports = Service;