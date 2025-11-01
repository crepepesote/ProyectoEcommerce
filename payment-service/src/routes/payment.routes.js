const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');

const {
  handleConfirmation,
  getTransactions,
  getTransactionByOrderId,
  getTransactionById,
} = require('../controllers/payment.controller');

// Webhook público (lo llama ePayco sin autenticación)
router.post('/confirmation', handleConfirmation);

// Rutas protegidas (requieren autenticación)
router.get('/transactions', verifyToken, getTransactions);
router.get('/transactions/:id', verifyToken, getTransactionById);
router.get('/orders/:orderId/transaction', verifyToken, getTransactionByOrderId);

module.exports = router;