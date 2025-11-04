const { Orders, Product, OrderDetail, User } = require("../models");
const { v4: uuidv4 } = require("uuid");
const sequelize = require("../config/db");

// Si tienes kafka producer creado:
let produce;
try {
  ({ produce } = require("../kafka/producer"));
} catch (err) {
  // producer opcional en dev si no lo tienes instalado
  produce = null;
}

// GET /api/orders  (usuario autenticado)
const getOrders = async (req, res) => {
  try {
    const orders = await Orders.findAll({
      where: { userId: req.user.id },
      include: [
        { model: Product, through: { attributes: ["quantity", "price"] } },
        { model: User, attributes: ["id", "name", "email", "role"] },
      ],
    });

    res.json(orders);
  } catch (error) {
    console.error("Error al obtener las órdenes:", error);
    res
      .status(500)
      .json({ message: "Error al obtener las órdenes", error: error.message });
  }
};

// POST /api/orders  (crear orden)
const addOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { products } = req.body;
    const userId = req.user.id;
    const userEmail = req.user.email; // ⬅️ AGREGAR ESTA LÍNEA

    if (!Array.isArray(products) || products.length === 0) {
      await t.rollback();
      return res.status(400).json({ message: "No se enviaron productos" });
    }

    let total = 0;
    const orderDetails = [];

    // Validar y preparar detalles
    for (const item of products) {
      const product = await Product.findByPk(item.productId || item.id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!product) {
        await t.rollback();
        return res
          .status(404)
          .json({ message: `Producto con ID ${item.id} no encontrado` });
      }

      if (product.stock < item.quantity) {
        await t.rollback();
        return res
          .status(400)
          .json({ message: `Stock insuficiente para ${product.name}` });
      }

      total += Number(product.price) * Number(item.quantity);
      orderDetails.push({
        productId: product.id,
        quantity: item.quantity,
        price: product.price,
      });

      // Actualizar stock
      product.stock -= item.quantity;
      await product.save({ transaction: t });
    }

    // Crear orden
    const newOrder = await Orders.create(
      {
        userId,
        status: "pendiente",
        total,
        paymentMethod: "epayco",
      },
      { transaction: t }
    );

    // Crear detalles
    for (const detail of orderDetails) {
      await OrderDetail.create(
        {
          orderId: newOrder.id,
          ...detail,
        },
        { transaction: t }
      );
    }

    await t.commit();

    // Emitir evento a Kafka (si produce está disponible)
    // Justo antes de publicar el evento
    if (produce) {
      const userEmail = req.user.email; // Asegúrate que esté aquí

      console.log("📤 Preparando evento order.created:");
      console.log("   - userId:", userId);
      console.log("   - userEmail:", userEmail); // ⬅️ AGREGAR ESTE LOG
      console.log("   - orderId:", newOrder.id);

      const event = {
        eventId: uuidv4(),
        eventType: "order.created",
        version: 1,
        source: "store-service",
        timestamp: new Date().toISOString(),
        payload: {
          orderId: newOrder.id,
          userId,
          userEmail, // ⬅️ VERIFICAR QUE ESTÉ AQUÍ
          total,
          details: orderDetails,
        },
      };

      try {
        await produce("order.created", event);
        console.log(
          `✅ Evento order.created enviado a Kafka con email: ${userEmail}`
        );
      } catch (kErr) {
        console.warn(
          "No se pudo publicar evento order.created:",
          kErr.message || kErr
        );
      }
    }

    res.status(201).json({
      message: "Orden creada con éxito",
      order: newOrder,
      details: orderDetails,
    });
  } catch (error) {
    console.error("Error al crear la orden:", error);
    try {
      await t.rollback();
    } catch (rErr) {
      console.error("Error al hacer rollback:", rErr);
    }
    res
      .status(500)
      .json({ message: "Error al crear la orden", error: error.message });
  }
};

// GET /api/orders/:id
const getOrderById = async (req, res) => {
  const { id } = req.params;
  try {
    const order = await Orders.findByPk(id, {
      include: [
        { model: Product, through: { attributes: ["quantity", "price"] } },
        { model: User, attributes: ["id", "name", "email", "role"] },
      ],
    });

    if (!order) return res.status(404).json({ message: "Orden no encontrada" });
    if (order.userId !== req.user.id)
      return res.status(403).json({ message: "No autorizado" });

    res.json(order);
  } catch (error) {
    console.error("Error al obtener orden:", error);
    res
      .status(500)
      .json({ message: "Error interno del servidor", error: error.message });
  }
};

// PUT /api/orders/:id  (actualizar estado)
const updateOrder = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  try {
    const order = await Orders.findByPk(id, {
      include: [
        { model: Product, through: { attributes: ["quantity", "price"] } },
      ],
    });

    if (!order) return res.status(404).json({ message: "Orden no encontrada" });
    if (order.userId !== req.user.id)
      return res.status(403).json({ message: "No autorizado" });

    if (!status || !["pendiente", "pagado", "cancelado"].includes(status)) {
      return res.status(400).json({ message: "Estado inválido" });
    }

    // Si marcamos como pagado, recalcular total por seguridad
    if (status === "pagado") {
      const ids = order.Products.map((p) => p.id);
      const dbProducts = await Product.findAll({ where: { id: ids } });

      let recalculatedTotal = 0;
      for (const item of order.Products) {
        const product = dbProducts.find((p) => p.id === item.id);
        if (product) {
          recalculatedTotal += product.price * item.OrderDetail.quantity;
        }
      }
      order.total = recalculatedTotal;
    }

    // Si cancelamos, devolver stock
    if (status === "cancelado" && order.status !== "cancelado") {
      for (const item of order.Products) {
        const product = await Product.findByPk(item.id);
        if (product) {
          product.stock += item.OrderDetail.quantity;
          await product.save();
        }
      }
    }

    order.status = status;
    await order.save();

    res.status(200).json(order);
  } catch (error) {
    console.error("Error al actualizar orden:", error);
    res
      .status(500)
      .json({ message: "Error interno del servidor", error: error.message });
  }
};

// PUT /api/orders/:id/products  (modificar productos de una orden pendiente)
const modifyOrderProducts = async (req, res) => {
  const { id } = req.params;
  const { products } = req.body;

  try {
    const order = await Orders.findByPk(id, {
      include: [
        { model: Product, through: { attributes: ["quantity", "price"] } },
      ],
    });

    if (!order) return res.status(404).json({ message: "Orden no encontrada" });
    if (order.userId !== req.user.id)
      return res.status(403).json({ message: "No autorizado" });
    if (order.status !== "pendiente")
      return res
        .status(400)
        .json({ message: "Solo se pueden modificar órdenes pendientes" });

    // Eliminar detalles previos
    await OrderDetail.destroy({ where: { orderId: id } });

    let total = 0;
    if (!Array.isArray(products) || products.length === 0)
      return res.status(400).json({ message: "No se enviaron productos" });

    for (const item of products) {
      const productId = item.productId || item.id;
      if (!productId) continue;

      const product = await Product.findByPk(productId);
      if (!product) continue;

      await order.addProduct(product, {
        through: { quantity: item.quantity, price: product.price },
      });

      total += product.price * item.quantity;
    }

    order.total = total;
    await order.save();

    const updated = await Orders.findByPk(id, {
      include: [
        { model: Product, through: { attributes: ["quantity", "price"] } },
        { model: User, attributes: ["id", "name", "email", "role"] },
      ],
    });

    res.json(updated);
  } catch (error) {
    console.error("Error al modificar productos de orden:", error);
    res
      .status(500)
      .json({ message: "Error interno del servidor", error: error.message });
  }
};

// DELETE /api/orders/:id
const deleteOrder = async (req, res) => {
  const { id } = req.params;

  try {
    const order = await Orders.findByPk(id, {
      include: [
        { model: Product, through: { attributes: ["quantity", "price"] } },
      ],
    });

    if (!order) return res.status(404).json({ error: "Orden no encontrada" });
    if (order.userId !== req.user.id)
      return res.status(403).json({ message: "No autorizado" });
    if (order.status !== "pendiente")
      return res
        .status(400)
        .json({ message: "Solo se pueden eliminar órdenes pendientes" });

    for (const item of order.Products) {
      const product = await Product.findByPk(item.id);
      if (product) {
        product.stock += item.OrderDetail.quantity;
        await product.save();
      }
    }

    await order.destroy();
    res.status(204).send();
  } catch (error) {
    console.error("Error al eliminar orden:", error);
    res
      .status(500)
      .json({ error: "Error interno del servidor al eliminar orden" });
  }
};

module.exports = {
  getOrders,
  addOrder,
  getOrderById,
  updateOrder,
  modifyOrderProducts,
  deleteOrder,
};
