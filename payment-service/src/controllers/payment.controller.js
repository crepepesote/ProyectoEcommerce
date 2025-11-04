const Transaction = require('../models/Transaction');
const { produce } = require('../kafka/producer');
const { v4: uuidv4 } = require('uuid');

/**
 * Webhook de confirmación de ePayco
 * ePayco llama aquí después de procesar un pago
 */
const handleConfirmation = async (req, res) => {
  try {
    const data = req.body;
    console.log('📥 Webhook de ePayco recibido:', data);

    const {
      x_ref_payco,
      x_response,
      x_amount,
      x_transaction_id,
      x_id_invoice,
      x_approval_code,
    } = data;

    // Validar datos mínimos
    if (!x_id_invoice || !x_response || !x_amount) {
      return res.status(400).json({ 
        success: false, 
        message: 'Datos incompletos en webhook' 
      });
    }

    const orderId = x_id_invoice;
    const status = x_response.toLowerCase();

    // Mapear estados de ePayco a nuestros estados
    let mappedStatus = 'pendiente';
    if (status === 'aceptada' || status === 'aprobado') {
      mappedStatus = 'aprobado';
    } else if (status === 'rechazada' || status === 'rechazado') {
      mappedStatus = 'rechazado';
    }

    // Buscar si ya existe transacción para esta orden
    let transaction = await Transaction.findOne({ where: { orderId } });

    // Variable para guardar el email
    let userEmail = null;

    if (transaction) {
      // PRESERVAR EL EMAIL ANTES DE ACTUALIZAR
      try {
        const existingData = JSON.parse(transaction.data);
        userEmail = existingData.userEmail;
        console.log(`📧 Email preservado de transacción: ${userEmail}`);
      } catch (e) {
        console.warn('⚠️  No se pudo extraer userEmail de transaction.data existente');
      }

      // COMBINAR DATOS: Preservar email + agregar datos del webhook
      const updatedData = {
        ...(transaction.data ? JSON.parse(transaction.data) : {}),
        webhookData: data,
        lastUpdated: new Date().toISOString()
      };

      transaction.status = mappedStatus;
      transaction.epaycoTransactionId = x_transaction_id;
      transaction.data = JSON.stringify(updatedData);
      await transaction.save();
      
      console.log(`✅ Transacción ${transaction.id} actualizada`);
      console.log(`   - Email preservado: ${userEmail}`);
    } else {
      // Crear nueva transacción
      transaction = await Transaction.create({
        orderId,
        reference: x_ref_payco || x_transaction_id || uuidv4(),
        epaycoTransactionId: x_transaction_id,
        status: mappedStatus,
        amount: parseFloat(x_amount),
        data: JSON.stringify({
          webhookData: data,
          createdAt: new Date().toISOString()
        }),
      });
      console.log(`✅ Transacción ${transaction.id} creada`);
    }

    // 🔥 Publicar evento a Kafka si el pago fue aprobado
    if (mappedStatus === 'aprobado' && produce) {
      try {
        // Si no tenemos el email aún, intentar extraerlo de los datos actuales
        if (!userEmail) {
          try {
            const transactionData = JSON.parse(transaction.data);
            userEmail = transactionData.userEmail;
          } catch (e) {
            console.warn('⚠️  No se pudo extraer userEmail de transaction.data');
          }
        }

        if (!userEmail) {
          console.error('❌ No se encontró userEmail para enviar en el evento');
        }

        const event = {
          eventId: uuidv4(),
          eventType: 'payment.completed',
          version: 1,
          source: 'payment-service',
          timestamp: new Date().toISOString(),
          payload: {
            orderId,
            transactionId: transaction.id,
            userEmail,
            amount: parseFloat(x_amount),
            reference: x_ref_payco,
            approvalCode: x_approval_code,
          },
        };

        await produce('payment-completed', event);
        console.log(`✅ Evento payment.completed publicado (email: ${userEmail})`);
      } catch (kErr) {
        console.warn('⚠️  Error publicando evento payment.completed:', kErr.message);
      }
    }

    return res.json({ 
      success: true, 
      message: 'Confirmación procesada',
      transactionId: transaction.id 
    });
  } catch (error) {
    console.error('❌ Error en confirmación:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Error procesando confirmación' 
    });
  }
};

/**
 * Listar todas las transacciones (con paginación)
 */
const getTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const offset = (page - 1) * limit;

    const where = {};
    if (status) where.status = status;

    const { count, rows } = await Transaction.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    return res.json({
      success: true,
      transactions: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    console.error('❌ Error listando transacciones:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Error obteniendo transacciones' 
    });
  }
};

/**
 * Consultar transacción por ID de orden
 */
const getTransactionByOrderId = async (req, res) => {
  try {
    const { orderId } = req.params;

    const transaction = await Transaction.findOne({ 
      where: { orderId } 
    });

    if (!transaction) {
      return res.status(404).json({ 
        success: false, 
        message: 'Transacción no encontrada' 
      });
    }

    return res.json({
      success: true,
      transaction,
    });
  } catch (error) {
    console.error('❌ Error consultando transacción:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Error obteniendo transacción' 
    });
  }
};

/**
 * Consultar transacción por ID
 */
const getTransactionById = async (req, res) => {
  try {
    const { id } = req.params;

    const transaction = await Transaction.findByPk(id);

    if (!transaction) {
      return res.status(404).json({ 
        success: false, 
        message: 'Transacción no encontrada' 
      });
    }

    return res.json({
      success: true,
      transaction,
    });
  } catch (error) {
    console.error('❌ Error consultando transacción:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Error obteniendo transacción' 
    });
  }
};

module.exports = {
  handleConfirmation,
  getTransactions,
  getTransactionByOrderId,
  getTransactionById,
};