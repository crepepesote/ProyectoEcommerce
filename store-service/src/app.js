const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');


const productRoutes = require('./routes/productRoutes');
const ordersRoutes = require('./routes/ordersRoutes');



console.log('productRoutes ->', typeof productRoutes);
console.log('productRoutes keys ->', Object.keys(productRoutes || {}));
console.log('ordersRoutes ->', typeof ordersRoutes);
console.log('ordersRoutes keys ->', Object.keys(ordersRoutes || {}));

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));


app.use('/products', productRoutes);
app.use('/orders', ordersRoutes);


app.get('/health', (req, res) => res.json({ ok: true, service: 'store-service' }));


module.exports = app;