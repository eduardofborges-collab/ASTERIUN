const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Shipment = sequelize.define('Shipment', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  trackingCode: {
    type: DataTypes.STRING(30),
    allowNull: false,
    unique: true
  },
stripeSessionId: {
    type: DataTypes.STRING(150),
    allowNull: true
  },
  serviceType: {
    type: DataTypes.ENUM('ASTERION Express (Sedex)', 'ASTERION Standard (PAC)'),
    allowNull: false,
    defaultValue: 'ASTERION Express (Sedex)'
  },
  totalWeightGrams: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  shippingCost: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  destinationAddress: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('Preparando Pacote', 'Em Trânsito', 'Saiu para Entrega', 'Entregue'),
    allowNull: false,
    defaultValue: 'Preparando Pacote'
  }
}, {
  tableName: 'shipments',
  timestamps: true
});

module.exports = Shipment;