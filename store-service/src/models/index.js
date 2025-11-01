const sequelize = require('../config/db');


const Product = require('./Product');
const Orders = require('./Orders');
const OrderDetail = require('./OrderDetail');
const Transaction = require('./Transaction');
const User = require('./User');


User.hasMany(Orders, { foreignKey: 'userId', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
Orders.belongsTo(User, { foreignKey: 'userId' });


Orders.belongsToMany(Product, { through: OrderDetail, foreignKey: 'orderId' });
Product.belongsToMany(Orders, { through: OrderDetail, foreignKey: 'productId' });


Orders.hasMany(OrderDetail, { foreignKey: 'orderId', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
OrderDetail.belongsTo(Orders, { foreignKey: 'orderId' });


OrderDetail.belongsTo(Product, { foreignKey: 'productId' });


Orders.hasOne(Transaction, { foreignKey: 'orderId', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
Transaction.belongsTo(Orders, { foreignKey: 'orderId' });


module.exports = {
sequelize,
Product,
Orders,
OrderDetail,
Transaction,
User,
};