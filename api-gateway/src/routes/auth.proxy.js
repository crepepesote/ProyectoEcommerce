const { createProxyMiddleware } = require('http-proxy-middleware');
const express = require('express');
const router = express.Router();

const target = process.env.AUTH_URL || 'http://localhost:3001';

router.use('/', createProxyMiddleware({
  target,
  changeOrigin: true,
  // pathRewrite: { '^/api/auth': '' }, // ⬅️ COMENTA ESTA LÍNEA
  timeout: 10000,
  proxyTimeout: 10000,
  logLevel: 'debug',
  onProxyReq: (proxyReq, req, res) => {
    console.log(`[AUTH PROXY] → ${req.method} ${target}${req.url}`);
  },
  onProxyRes: (proxyRes, req, res) => {
    console.log(`[AUTH PROXY] ← Status: ${proxyRes.statusCode}`);
  },
  onError: (err, req, res) => {
    console.error('[AUTH PROXY ERROR]:', err.message);
    res.status(500).json({ error: 'Proxy error', details: err.message });
  }
}));

module.exports = router;