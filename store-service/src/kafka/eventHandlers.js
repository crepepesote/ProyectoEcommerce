// src/kafka/eventHandlers.js

const User = require('../models/User');

// Intentar cargar el modelo de orden con varias convenciones comunes
let OrderModel = null;
try { OrderModel = require('../models/Order'); } catch (e) {}
if (!OrderModel) {
  try { OrderModel = require('../models/Orders'); } catch (e) {}
}
if (!OrderModel) {
  try { OrderModel = require('../models').Order || require('../models').Orders; } catch (e) {}
}

// Si no encontró modelo, lo notificamos (fallará al intentar usarlo)
if (!OrderModel) {
  console.error('⚠️  No se encontró el modelo de Order. Revisa ../models/Order o ../models/Orders o el archivo index que exporte los modelos.');
}

async function handleUserRegistered(event) {
  try {
    console.log('👤 New user registered:', event);
    const payload = typeof event.payload === 'string' ? JSON.parse(event.payload) : (event.payload || event);
    const { userId, email, name } = payload;

    const existingUser = await User.findOne({ where: { id: userId } });
    if (!existingUser) {
      await User.create({ id: userId, name, email, role: 'user' });
      console.log(`✅ User ${email} synced to store-service DB`);
    } else {
      console.log(`ℹ️  User ${email} already exists in store-service`);
    }
  } catch (error) {
    console.error('❌ Error handling user-registered event:', error);
  }
}

async function handleUserUpdated(event) {
  try {
    console.log('🔄 User updated:', event);
    const payload = typeof event.payload === 'string' ? JSON.parse(event.payload) : (event.payload || event);
    const { userId, email, name } = payload;

    await User.update({ name, email }, { where: { id: userId } });
    console.log(`✅ User ${email} updated in store-service DB`);
  } catch (error) {
    console.error('❌ Error handling user-updated event:', error);
  }
}

async function handleUserDeleted(event) {
  try {
    console.log('🗑️  User deleted:', event);
    const payload = typeof event.payload === 'string' ? JSON.parse(event.payload) : (event.payload || event);
    const { userId } = payload;
    console.log(`✅ User deletion handled in store-service (userId=${userId})`);
  } catch (error) {
    console.error('❌ Error handling user-deleted event:', error);
  }
}

async function handlePaymentCompleted(event) {
  try {
    console.log('💳 Pago completado, actualizando orden...');
    const payload = typeof event.payload === 'string' ? JSON.parse(event.payload) : (event.payload || event);
    const orderId = payload.orderId || payload.id;

    if (!OrderModel) {
      console.error('❌ No hay modelo de Order cargado. Abortando actualización de orden.');
      return;
    }

    // Diferenciar entre Sequelize (findByPk) y Mongoose (findById)
    let order;
    if (typeof OrderModel.findByPk === 'function') {
      order = await OrderModel.findByPk(orderId);
    } else if (typeof OrderModel.findById === 'function') {
      order = await OrderModel.findById(orderId);
    } else if (typeof OrderModel.findOne === 'function') {
      order = await OrderModel.findOne({ where: { id: orderId } }); // fallback Sequelize style
      if (!order && OrderModel.findById) order = await OrderModel.findById(orderId);
    } else {
      console.error('❌ Modelo de Order no soporta findByPk/findById/findOne. Revisa tu implementación de modelo.');
      return;
    }

    if (!order) {
      console.warn(`⚠️  Orden ${orderId} no encontrada`);
      return;
    }

    // Actualizamos el estado (un ejemplo compatible con Sequelize y Mongoose)
    if (order.set) { // Sequelize instance
      order.set({ status: 'pagado' });
      await order.save();
    } else if (typeof order.save === 'function') { // Mongoose document
      order.status = 'pagado';
      await order.save();
    } else if (order.update) { // some ORMs expose update
      await order.update({ status: 'pagado' });
    } else {
      console.error('❌ No se pudo actualizar la orden: instancia no tiene métodos conocidos para persistir cambios.');
      return;
    }

    console.log(`✅ Orden ${orderId} marcada como pagada`);
  } catch (error) {
    console.error('❌ Error handling payment-completed:', error);
  }
}

module.exports = {
  handleUserRegistered,
  handleUserUpdated,
  handleUserDeleted,
  handlePaymentCompleted,
};
