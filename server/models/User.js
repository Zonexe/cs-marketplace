const { DataTypes } = require('sequelize');
const sequelize = require('../db');

const User = sequelize.define('User', {
    username: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true // Никнеймы не должны повторяться
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    role: {
        type: DataTypes.STRING,
        defaultValue: 'buyer' // По умолчанию все покупатели, но можно сделать 'seller' или 'admin'
    },
    rating: {
    type: DataTypes.FLOAT,
    defaultValue: 0
},
reviewsCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0
},
balance: {
    type: DataTypes.INTEGER, // Будем хранить в целых рублях
    defaultValue: 0,
    allowNull: false
},
});

module.exports = User;