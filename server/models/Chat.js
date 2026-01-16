const {DataTypes} = require ('sequelize')
const sequelize = require('../db')

const Chat = sequelize.define('Chat', {

    serviceId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    buyerId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    sellerId: {
        type: DataTypes.INTEGER,
        allowNull: false
    }

});

module.exports = Chat;