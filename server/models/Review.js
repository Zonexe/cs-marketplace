const { DataTypes } = require('sequelize');
const sequelize = require('../db');

const Review = sequelize.define('Review', {
    // Оценка от 1 до 5
    rating: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
            min: 1,
            max: 5
        }
    },

    // Текст отзыва
    comment: {
        type: DataTypes.TEXT,
        allowNull: true // Отзыв может быть и без текста, просто звезды
    },

    // ID услуги, за которую оставлен отзыв
    serviceId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    // ID того, кто написал (Покупатель)
    buyerId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    // ID того, кому написали (Продавец)
    sellerId: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
});

module.exports = Review;