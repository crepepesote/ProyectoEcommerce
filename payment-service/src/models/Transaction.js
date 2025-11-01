const { DataTypes } = require('sequelize');
const sequelize = require('../config/db.config');

const Transaction = sequelize.define(
  'Transaction',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: 'ID de la orden en store-service',
    },
    reference: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Referencia única del pago',
    },
    epaycoTransactionId: {
      type: DataTypes.STRING,
      comment: 'ID de transacción de ePayco',
    },
    status: {
      type: DataTypes.ENUM('pendiente', 'aprobado', 'rechazado', 'cancelado'),
      defaultValue: 'pendiente',
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    paymentMethod: {
      type: DataTypes.STRING,
      defaultValue: 'epayco',
    },
    data: {
      type: DataTypes.JSON,
      comment: 'Datos completos de la respuesta de ePayco',
    },
  },
  {
    tableName: 'transactions',
    timestamps: true,
  }
);

module.exports = Transaction;