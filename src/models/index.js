const sequelize = require('../config/database');
const User = require('./User');
const Product = require('./Product');
const WarehouseItem = require('./WarehouseItem');
const Shipment = require('./Shipment');

// Relacionamentos
User.hasMany(WarehouseItem, { foreignKey: 'userId', as: 'warehouseItems' });
WarehouseItem.belongsTo(User, { foreignKey: 'userId', as: 'owner' });

User.hasMany(Shipment, { foreignKey: 'userId', as: 'shipments' });
Shipment.belongsTo(User, { foreignKey: 'userId', as: 'recipient' });

Shipment.hasMany(WarehouseItem, { foreignKey: 'shipmentId', as: 'items' });
WarehouseItem.belongsTo(Shipment, { foreignKey: 'shipmentId', as: 'shipment' });

Product.hasMany(WarehouseItem, { foreignKey: 'productId', as: 'orders' });
WarehouseItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// Popula o estoque inicial caso a tabela products esteja vazia
async function seedInitialProducts() {
  const count = await Product.count();
  if (count > 0) return;

  await Product.bulkCreate([
    {
      name: 'Teclado Magnético Rapid Trigger 60%',
      category: 'Teclados',
      price: 489.90,
      weightGrams: 780,
      stock: 15,
      description: 'Switches magnéticos ajustáveis 0.1mm, polling rate 8000Hz.'
    },
    {
      name: 'Mouse Wireless Ultraleve 49g PAW3395',
      category: 'Mouses',
      price: 329.90,
      weightGrams: 180,
      stock: 22,
      description: 'Sensor 26.000 DPI, dongle 4K incluso, switches ópticos.'
    },
    {
      name: 'IEM In-Ear Monitor Hi-Fi Dual Driver',
      category: 'Áudio',
      price: 219.00,
      weightGrams: 220,
      stock: 30,
      description: 'Retorno de palco calibrado para passos em FPS competitivo.'
    },
    {
      name: 'Mousepad Glass Skates Speed XL 490x420mm',
      category: 'Mousepads',
      price: 189.90,
      weightGrams: 650,
      stock: 18,
      description: 'Superfície híbrida de baixa fricção com base Poron.'
    },
    {
      name: 'SSD NVMe Gen4 2TB 7400MB/s + Dissipador',
      category: 'Hardware',
      price: 699.00,
      weightGrams: 140,
      stock: 9,
      description: 'Leitura sequencial ultra-rápida para PC Gamer e PS5.'
    },
    {
      name: 'Kit Cabo Coiled Aviator Custom Paracord',
      category: 'Acessórios',
      price: 119.90,
      weightGrams: 260,
      stock: 25,
      description: 'Conector metálico GX16 USB-C para teclados mecânicos.'
    }
  ]);

  console.log('Catálogo inicial ASTERION populado com sucesso.');
}

module.exports = {
  sequelize,
  User,
  Product,
  WarehouseItem,
  Shipment,
  seedInitialProducts
};