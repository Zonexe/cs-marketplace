const { DataTypes } = require('sequelize');
const sequelize = require('../db');

const Order = sequelize.define('Order', {

    totalPrice: {
        type: DataTypes.INTEGER,
        allowNull: false
       
    },
    
    status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'pending' 
    }
});

module.exports = Order;