const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const WarehouseItem = sequelize.define('WarehouseItem', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    itemName: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    sourceURL: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    pricePaid: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0
    },
    weightGrams: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 500
    },
    qcNotes: {
        type: DataTypes.STRING(255),
        allowNull: true,
        defaultValue: 'Inspecionado e aprovado no armazém'
    },
    stripeSessionId: {
    type: DataTypes.STRING(150),
    allowNull: true
  },
    status: {
        type: DataTypes.ENUM('Aguardando Chegada', 'No Armazém', 'Despachado', 'Entregue'),
        allowNull: false,
        defaultValue: 'No Armazém'
    }
}, {
    tableName: 'warehouse_items',
    timestamps: true
});

module.exports = WarehouseItem;