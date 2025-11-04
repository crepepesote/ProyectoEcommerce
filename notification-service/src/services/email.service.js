const nodemailer = require('nodemailer');

// Configurar transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT),
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Verificar conexión
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Error en configuración de email:', error);
  } else {
    console.log('✅ Email service ready');
  }
});

/**
 * Enviar email de bienvenida
 */
async function sendWelcomeEmail(user) {
  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: user.email,
      subject: '¡Bienvenido a Tienda Virtual!',
      html: `
        <h1>¡Hola ${user.name}! 👋</h1>
        <p>Gracias por registrarte en nuestra tienda.</p>
        <p>Estamos emocionados de tenerte con nosotros.</p>
        <p>¡Felices compras!</p>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email de bienvenida enviado a ${user.email}`, info.messageId);
    return info;
  } catch (error) {
    console.error('❌ Error enviando email de bienvenida:', error);
    throw error;
  }
}

/**
 * Enviar email de orden creada
 */
async function sendOrderCreatedEmail(order, userEmail) {
  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: userEmail,
      subject: `Orden #${order.orderId} - Pendiente de pago`,
      html: `
        <h1>¡Orden creada exitosamente! 🛒</h1>
        <p>Tu orden #${order.orderId} ha sido creada.</p>
        <h3>Detalles:</h3>
        <ul>
          <li><strong>Total:</strong> $${order.total}</li>
          <li><strong>Estado:</strong> Pendiente de pago</li>
        </ul>
        <p>Por favor completa el pago para procesar tu orden.</p>
        <a href="${order.paymentLink || '#'}" style="background: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 10px;">
          Pagar ahora
        </a>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email de orden creada enviado a ${userEmail}`, info.messageId);
    return info;
  } catch (error) {
    console.error('❌ Error enviando email de orden:', error);
    throw error;
  }
}

/**
 * Enviar email de pago completado
 */
async function sendPaymentSuccessEmail(payment, userEmail) {
  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: userEmail,
      subject: `✅ Pago confirmado - Orden #${payment.orderId}`,
      html: `
        <h1>¡Pago confirmado! 🎉</h1>
        <p>Tu pago ha sido procesado exitosamente.</p>
        <h3>Detalles del pago:</h3>
        <ul>
          <li><strong>Orden:</strong> #${payment.orderId}</li>
          <li><strong>Monto:</strong> $${payment.amount}</li>
          <li><strong>Referencia:</strong> ${payment.reference}</li>
          <li><strong>Código de aprobación:</strong> ${payment.approvalCode}</li>
        </ul>
        <p>Tu orden está siendo procesada y pronto recibirás información de envío.</p>
        <p>¡Gracias por tu compra!</p>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email de pago exitoso enviado a ${userEmail}`, info.messageId);
    return info;
  } catch (error) {
    console.error('❌ Error enviando email de pago:', error);
    throw error;
  }
}

module.exports = {
  sendWelcomeEmail,
  sendOrderCreatedEmail,
  sendPaymentSuccessEmail,
};