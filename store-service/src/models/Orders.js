const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');


const Orders = sequelize.define(
'Orders',
{
id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
userId: { type: DataTypes.INTEGER, allowNull: false },
status: { type: DataTypes.ENUM('pendiente', 'pagado', 'cancelado'), defaultValue: 'pendiente' },
total: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
paymentMethod: { type: DataTypes.STRING, defaultValue: 'epayco' },
},
{ tableName: 'orders', timestamps: true }
);


module.exports = Orders;