// src/controllers/epaycoController.js
const { Order, Transaction } = require("../models");

/**
 * Webhook de confirmación de ePayco
 * Epayco llama aquí después de un pago (aprobado, rechazado, pendiente)
 */
const handleConfirmation = async (req, res) => {
  try {
    const data = req.body;

    // Datos importantes que envía ePayco en el webhook
    const {
      x_ref_payco,
      x_response,
      x_amount,
      x_transaction_id,
      x_invoice_id,
    } = data;

    // Buscar orden en la BD
    const order = await Order.findByPk(x_invoice_id);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Orden no encontrada" });
    }

    // Actualizar estado de la orden según respuesta
    order.status = x_response.toLowerCase(); // "aprobado", "rechazado", "pendiente"
    await order.save();

    // Guardar transacción en BD
    await Transaction.create({
      orderId: order.id,
      reference: x_ref_payco || x_transaction_id,
      status: x_response.toLowerCase(),
      amount: x_amount,
      data: JSON.stringify(data),
    });

    return res.json({ success: true, message: "Confirmación procesada" });
  } catch (error) {
    console.error("❌ Error en confirmación:", error);
    return res
      .status(500)
      .json({ success: false, message: "Error procesando confirmación" });
  }
};

/**
 * Consultar todas las transacciones
 */
const getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.findAll({
      order: [["createdAt", "DESC"]],
    });
    return res.json({ success: true, transactions });
  } catch (error) {
    console.error("❌ Error listando transacciones:", error);
    return res
      .status(500)
      .json({ success: false, message: "Error obteniendo transacciones" });
  }
};

/**
 * Consultar estado de una orden
 */
const getOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findByPk(id);

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Orden no encontrada" });
    }

    return res.json({
      success: true,
      order: {
        id: order.id,
        status: order.status,
        total: order.total,
        paymentMethod: order.paymentMethod,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
    });
  } catch (error) {
    console.error("❌ Error consultando orden:", error);
    return res
      .status(500)
      .json({ success: false, message: "Error obteniendo estado de la orden" });
  }
};

module.exports = {
  handleConfirmation,
  getTransactions,
  getOrderStatus,
};
