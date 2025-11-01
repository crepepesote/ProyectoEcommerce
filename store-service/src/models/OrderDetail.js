const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');


const OrderDetail = sequelize.define(
'OrderDetail',
{
id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
orderId: { type: DataTypes.INTEGER, allowNull: false },
productId: { type: DataTypes.INTEGER, allowNull: false },
quantity: { type: DataTypes.INTEGER, allowNull: false },
price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
},
{ tableName: 'order_details', timestamps: false }
);


module.exports = OrderDetail;