const express = require("express");
const router = express.Router();
const { register, login } = require("../controllers/auth.controller");

router.post("/register", register);
router.post("/login", login);

// ejemplo ruta protegida (opcional):
// const verifyToken = require("../middleware/verifyToken");
// router.get("/me", verifyToken, (req, res) => res.json({ user: req.user }));

module.exports = router;
