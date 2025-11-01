const Product = require("../models/Product");

// GET /api/products
const getProducts = async (req, res) => {
  try {
    const products = await Product.findAll();
    res.json(products);
  } catch (err) {
    console.error("Error al listar productos:", err);
    res.status(500).json({ message: "Error del servidor", error: err.message });
  }
};

// POST /api/products
const addProduct = async (req, res) => {
  const {
    name,
    price,
    image,
    description,
    stock,
    category,
    subcategory,
    brand,
  } = req.body;

  if (!name || price == null) {
    return res.status(400).json({ message: "Faltan campos obligatorios (name, price)" });
  }

  try {
    const newProduct = await Product.create({
      name,
      price,
      image,
      description,
      stock,
      category,
      subcategory,
      brand,
    });

    res.status(201).json(newProduct);
  } catch (error) {
    console.error("Error al crear el producto:", error);
    res.status(500).json({ message: "Error al crear el producto", error: error.message });
  }
};

// DELETE /api/products/:id
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Product.destroy({ where: { id } });

    if (deleted === 0) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    res.status(204).send();
  } catch (error) {
    console.error("Error al eliminar producto:", error);
    res.status(500).json({ error: "Error interno al eliminar producto" });
  }
};

// GET /api/products/:id
const getProductById = async (req, res) => {
  const { id } = req.params;
  try {
    const product = await Product.findByPk(id);
    if (!product) return res.status(404).json({ message: "Producto no encontrado" });
    res.json(product);
  } catch (error) {
    console.error("Error al obtener producto:", error);
    res.status(500).json({ message: "Error interno", error: error.message });
  }
};

// PUT /api/products/:id
const updateProduct = async (req, res) => {
  const { id } = req.params;
  try {
    const [updated] = await Product.update(req.body, {
      where: { id },
    });

    if (updated) {
      const updatedProduct = await Product.findByPk(id);
      res.status(200).json(updatedProduct);
    } else {
      res.status(404).json({ message: "Producto no encontrado" });
    }
  } catch (error) {
    console.error("Error actualizando producto:", error);
    res.status(500).json({ message: "Error del servidor", error: error.message });
  }
};

module.exports = {
  getProducts,
  addProduct,
  deleteProduct,
  getProductById,
  updateProduct,
};
