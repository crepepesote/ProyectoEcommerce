const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authMiddleware");

const {
  getOrders,
  addOrder,
  getOrderById,
  updateOrder,
  deleteOrder,
  modifyOrderProducts,
} = require("../controllers/ordersController");

// Rutas protegidas
router.get("/", verifyToken, getOrders);
router.post("/", verifyToken, addOrder);
router.put("/:id", verifyToken, updateOrder);
router.delete("/:id", verifyToken, deleteOrder);
router.put("/:id/products", verifyToken, modifyOrderProducts);
router.get("/:id", verifyToken, getOrderById);

module.exports = router;
