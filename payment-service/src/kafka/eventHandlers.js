const Transaction = require('../models/Transaction');
const { v4: uuidv4 } = require('uuid');

/**
 * Handler cuando se crea una orden en store-service
 * Aquí puedes iniciar el proceso de pago automáticamente
 */
async function handleOrderCreated(event) {
  try {
    console.log('🛒 Nueva orden creada:', event);
    
    const { orderId, userId, total, details } = event.payload || event;

    // Verificar si ya existe una transacción para esta orden
    const existingTransaction = await Transaction.findOne({ 
      where: { orderId } 
    });

    if (existingTransaction) {
      console.log(`ℹ️  Transacción para orden ${orderId} ya existe`);
      return;
    }

    // Crear transacción en estado pendiente
    const transaction = await Transaction.create({
      orderId,
      reference: `ORD-${orderId}-${Date.now()}`,
      status: 'pendiente',
      amount: total,
      paymentMethod: 'epayco',
      data: JSON.stringify({
        userId,
        details,
        createdAt: event.timestamp
      }),
    });

    console.log(`✅ Transacción ${transaction.id} creada para orden ${orderId}`);

    // Aquí podrías:
    // 1. Iniciar pago automáticamente con ePayco
    // 2. Generar link de pago y enviarlo por email
    // 3. Crear solicitud de pago
    
    // Ejemplo: generar link de pago (requiere SDK de ePayco)
    /*
    const paymentLink = await epayco.createPaymentLink({
      orderId,
      amount: total,
      description: `Orden #${orderId}`,
      customerEmail: userEmail,
    });
    
    // Publicar evento con el link de pago
    await produce('payment-link-created', {
      orderId,
      paymentLink,
      userId
    });
    */

  } catch (error) {
    console.error('❌ Error handling order-created event:', error);
  }
}

module.exports = {
  handleOrderCreated,
};