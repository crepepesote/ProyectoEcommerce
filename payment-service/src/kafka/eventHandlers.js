const Transaction = require('../models/Transaction');
const { v4: uuidv4 } = require('uuid');

async function handleOrderCreated(event) {
  try {
    console.log('🛒 Nueva orden creada - EVENTO COMPLETO:', JSON.stringify(event, null, 2)); // ⬅️ LOG COMPLETO
    
    const { orderId, userId, userEmail, total, details } = event.payload || event;

    console.log('📋 Datos extraídos del evento:'); // ⬅️ LOG DE DATOS
    console.log('   - orderId:', orderId);
    console.log('   - userId:', userId);
    console.log('   - userEmail:', userEmail); // ⬅️ ESTE ES EL IMPORTANTE
    console.log('   - total:', total);

    const existingTransaction = await Transaction.findOne({ 
      where: { orderId } 
    });

    if (existingTransaction) {
      console.log(`ℹ️  Transacción para orden ${orderId} ya existe`);
      return;
    }

    // Crear transacción guardando el email
    const transactionData = {
      userId,
      userEmail, // ⬅️ IMPORTANTE
      details,
      createdAt: event.timestamp
    };

    console.log('💾 Guardando transacción con data:', JSON.stringify(transactionData, null, 2)); // ⬅️ LOG

    const transaction = await Transaction.create({
      orderId,
      reference: `ORD-${orderId}-${Date.now()}`,
      status: 'pendiente',
      amount: total,
      paymentMethod: 'epayco',
      data: JSON.stringify(transactionData),
    });

    console.log(`✅ Transacción ${transaction.id} creada para orden ${orderId}`);
    console.log(`   - Data guardada: ${transaction.data}`); // ⬅️ VERIFICAR QUÉ SE GUARDÓ

  } catch (error) {
    console.error('❌ Error handling order-created event:', error);
  }
}

module.exports = {
  handleOrderCreated,
};