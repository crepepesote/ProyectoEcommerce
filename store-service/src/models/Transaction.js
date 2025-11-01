const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');


const Transaction = sequelize.define(
'Transaction',
{
id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
orderId: { type: DataTypes.INTEGER, allowNull: false },
reference: { type: DataTypes.STRING, allowNull: false },
epaycoTransactionId: { type: DataTypes.STRING },
status: { type: DataTypes.ENUM('pendiente', 'pagado', 'cancelado'), defaultValue: 'pendiente' },
amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
data: { type: DataTypes.JSON },
},
{ tableName: 'transactions', timestamps: true }
);


module.exports = Transaction;