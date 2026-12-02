const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { name } = require('ejs');

const Product = sequelize.define('Product', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    category: {
        type: DataTypes.STRING(60),
        allowNull: false,
        defaultValue: 'Periféricos'
    },
    price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    weightGrams: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 500
    },
    stock: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 10
    },
    description: {
        type: DataTypes.STRING(255),
        allowNull: true
    }
}, {
    tableName: 'products',
    timestamps: true
});

module.exports = Product;