const User = require('./User');
const Service = require('./Service');
const Order = require('./Order');
const Category = require('./Category');
const Chat = require('./Chat');
const Message = require('./Message');
const Review = require('./Review');

// 1. СВЯЗЬ: УСЛУГА <-> ПРОДАВЕЦ (userId)
// (Это то, что ты случайно удалил)
User.hasMany(Service, { foreignKey: 'userId', onDelete: 'CASCADE' });
Service.belongsTo(User, { foreignKey: 'userId' });

// 2. СВЯЗЬ: УСЛУГА <-> КАТЕГОРИЯ (categoryId)
// (И это тоже пропало)
Category.hasMany(Service, { foreignKey: 'categoryId' });
Service.belongsTo(Category, { foreignKey: 'categoryId' });

// 3. СВЯЗЬ: ЗАКАЗЫ (Покупки)
User.hasMany(Order, { foreignKey: 'buyerId', as: 'purchases' });
Order.belongsTo(User, { foreignKey: 'buyerId', as: 'buyer' });

Service.hasMany(Order, { foreignKey: 'serviceId' });
Order.belongsTo(Service, { foreignKey: 'serviceId' });

// 4. СВЯЗЬ: ЧАТЫ
Service.hasMany(Chat, { foreignKey: 'serviceId' });
Chat.belongsTo(Service, { foreignKey: 'serviceId' });

User.hasMany(Chat, { foreignKey: 'buyerId', as: 'buyerChats' });
Chat.belongsTo(User, { foreignKey: 'buyerId', as: 'buyer' });

User.hasMany(Chat, { foreignKey: 'sellerId', as: 'sellerChats' });
Chat.belongsTo(User, { foreignKey: 'sellerId', as: 'seller' });

// 5. СВЯЗЬ: СООБЩЕНИЯ
Chat.hasMany(Message, { foreignKey: 'chatId', onDelete: 'CASCADE' });
Message.belongsTo(Chat, { foreignKey: 'chatId' });

User.hasMany(Message, { foreignKey: 'senderId' });
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });

// Услуга имеет много отзывов
Service.hasMany(Review, { foreignKey: 'serviceId' });
Review.belongsTo(Service, { foreignKey: 'serviceId' });

// Покупатель пишет отзывы (автор)
User.hasMany(Review, { foreignKey: 'buyerId', as: 'authoredReviews' });
Review.belongsTo(User, { foreignKey: 'buyerId', as: 'author' });

// Продавец получает отзывы
User.hasMany(Review, { foreignKey: 'sellerId', as: 'receivedReviews' });
Review.belongsTo(User, { foreignKey: 'sellerId', as: 'seller' });

// Добавь Review в module.exports в самом низу!
module.exports = { User, Service, Order, Category, Chat, Message, Review };