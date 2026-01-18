const { DataTypes } = require('sequelize')
const sequelize = require('../db')

const Message = sequelize.define('Message', {
    
    chatId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    senderId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    content: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    
    isRead: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
  
    readAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
        type: {
        type: DataTypes.STRING,
        defaultValue: 'user' 
    }
}); 

module.exports = Message;