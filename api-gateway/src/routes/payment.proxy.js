const { createProxyMiddleware } = require('http-proxy-middleware');
const express = require('express');
const router = express.Router();

const target = process.env.STORE_URL || 'http://localhost:3002';

router.use('/', createProxyMiddleware({
  target,
  changeOrigin: true,
  pathRewrite: { '^/api/payment': '' },
  timeout: 10000, // 10 segundos
  proxyTimeout: 10000,
  logLevel: 'debug', // ⬅️ AGREGA ESTO para ver qué pasa
  onProxyReq: (proxyReq, req, res) => {
    console.log(`[PROXY] → ${req.method} ${target}${req.url}`);
  },
  onProxyRes: (proxyRes, req, res) => {
    console.log(`[PROXY] ← Status: ${proxyRes.statusCode}`);
  },
  onError: (err, req, res) => {
    console.error('[PROXY ERROR]:', err.message);
    res.status(500).json({ error: 'Proxy error', details: err.message });
  }
}));

module.exports = router;