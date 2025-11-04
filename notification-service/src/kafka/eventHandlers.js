const { 
  sendWelcomeEmail,
  sendOrderCreatedEmail,
  sendPaymentSuccessEmail 
} = require('../services/email.service');

/**
 * Handler: Usuario registrado
 */
async function handleUserRegistered(event) {
  try {
    console.log('👤 Enviando email de bienvenida...');
    const { userId, name, email } = event.payload || event;

    if (!email) {
      console.error('❌ No se encontró email en el evento user-registered');
      return;
    }

    await sendWelcomeEmail({ userId, name, email });
    console.log(`✅ Email de bienvenida enviado a ${email}`);
  } catch (error) {
    console.error('❌ Error handling user-registered:', error);
  }
}

/**
 * Handler: Orden creada (pendiente de pago)
 */
async function handleOrderCreated(event) {
  try {
    console.log('🛒 Procesando evento order-created...');
    console.log('📋 Evento completo:', JSON.stringify(event, null, 2));
    
    const { orderId, userId, userEmail, total, details } = event.payload || event;

    console.log('📧 Email extraído del evento:', userEmail);

    if (!userEmail) {
      console.error('❌ No se encontró userEmail en el evento order-created');
      console.error('Payload recibido:', event.payload || event);
      return;
    }

    console.log(`📧 Enviando correo de orden creada a: ${userEmail}`);
    await sendOrderCreatedEmail({ orderId, total }, userEmail);
    console.log(`✅ Email de orden enviado exitosamente a ${userEmail}`);
  } catch (error) {
    console.error('❌ Error handling order-created:', error);
  }
}

/**
 * Handler: Pago completado
 */
async function handlePaymentCompleted(event) {
  try {
    console.log('💳 Procesando evento payment-completed...');
    console.log('📋 Evento completo:', JSON.stringify(event, null, 2));
    
    const { orderId, userEmail, transactionId, amount, reference, approvalCode } = event.payload || event;

    console.log('📧 Email extraído del evento:', userEmail);

    if (!userEmail) {
      console.error('❌ No se encontró userEmail en el evento payment-completed');
      console.error('Payload recibido:', event.payload || event);
      return;
    }

    console.log(`📧 Enviando correo de pago exitoso a: ${userEmail}`);
    await sendPaymentSuccessEmail(
      { orderId, amount, reference, approvalCode }, 
      userEmail
    );
    console.log(`✅ Email de pago enviado exitosamente a ${userEmail}`);
  } catch (error) {
    console.error('❌ Error handling payment-completed:', error);
  }
}

module.exports = {
  handleUserRegistered,
  handleOrderCreated,
  handlePaymentCompleted,
};