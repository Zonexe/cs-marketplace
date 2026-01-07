const User = require('./User');
const Service = require('./Service');
const Order = require('./Order');

// 1. Связь Пользователь - Услуга (Продавец)
User.hasMany(Service, { foreignKey: 'userId', onDelete: 'CASCADE' });
Service.belongsTo(User, { foreignKey: 'userId' });

// 2. Связь Пользователь - Заказ (Покупатель)
// Используем псевдоним 'as: purchases', чтобы не путать с другими связями
User.hasMany(Order, { foreignKey: 'buyerId', as: 'purchases' });
Order.belongsTo(User, { foreignKey: 'buyerId', as: 'buyer' });

// 3. Связь Услуга - Заказ (Что купили)
Service.hasMany(Order, { foreignKey: 'serviceId' });
Order.belongsTo(Service, { foreignKey: 'serviceId' });

module.exports = { User, Service, Order };