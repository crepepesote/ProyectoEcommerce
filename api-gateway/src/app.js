const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const authProxy = require('./routes/auth.proxy');
const storeProxy = require('./routes/store.proxy');
const paymentProxy = require('./routes/payment.proxy');

const app = express();
app.use(cors());

// ⬇️ MUEVE LOS PROXIES ANTES DEL BODY-PARSER
app.use('/api/auth', authProxy);
app.use('/api/store', storeProxy);
app.use('/api/payments', paymentProxy);

// ⬇️ BODY-PARSER DESPUÉS DE LOS PROXIES
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.get('/health', (req, res) => res.json({ ok: true, service: 'api-gateway' }));

module.exports = app;