const User = require('./User');
const Service = require('./Service');

// Один пользователь имеет много услуг
User.hasMany(Service, { foreignKey: 'userId', onDelete: 'CASCADE' });

// Каждая услуга принадлежит конкретному пользователю
Service.belongsTo(User, { foreignKey: 'userId' });

module.exports = { User, Service };