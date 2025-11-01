const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');


const Product = sequelize.define('Product', {
name: { type: DataTypes.STRING, allowNull: false },
description: { type: DataTypes.TEXT },
price: { type: DataTypes.FLOAT, allowNull: false },
image: { type: DataTypes.STRING },
stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
category: { type: DataTypes.STRING },
subcategory: { type: DataTypes.STRING },
brand: { type: DataTypes.STRING },
});


module.exports = Product;