const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { v4: uuidv4 } = require("uuid");

let produce;
try {
  ({ produce } = require("../kafka/producer"));
} catch (err) {
  produce = null;
}

const register = async (req, res) => {
  const { name, email, password } = req.body;

  try {
    const exist = await User.findOne({ where: { email } });
    if (exist) return res.status(400).json({ error: "Correo ya registrado" });

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = await User.create({ name, email, passwordHash });

    // 🔥 Emitir evento user-registered
    if (produce) {
      const event = {
        eventId: uuidv4(),
        eventType: "user-registered",
        version: 1,
        source: "auth-service",
        timestamp: new Date().toISOString(),
        payload: { 
          userId: newUser.id, 
          name: newUser.name, 
          email: newUser.email,
          role: newUser.role || "user"
        },
      };
      try {
        await produce("user-registered", event);
        console.log("✅ Evento user-registered publicado en Kafka");
      } catch (kErr) {
        console.warn("⚠️  Error publicando user-registered:", kErr.message || kErr);
      }
    }

    // ⬅️ TAMBIÉN GENERAR TOKEN AL REGISTRARSE (opcional pero recomendado)
    const token = jwt.sign(
      { 
        id: newUser.id, 
        email: newUser.email, // ⬅️ AGREGAR EMAIL
        role: newUser.role || "user" 
      },
      process.env.JWT_SECRET,
      { expiresIn: "2h" }
    );

    res.status(201).json({ 
      message: "Usuario creado", 
      userId: newUser.id,
      token // ⬅️ DEVOLVER TOKEN (opcional)
    });
  } catch (err) {
    console.error("💥 ERROR EN REGISTER:", err);
    res.status(500).json({ error: "Error al registrar usuario" });
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(401).json({ error: "Credenciales inválidas" });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: "Credenciales inválidas" });

    // ⬅️ AGREGAR EMAIL AL TOKEN
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, // ⬅️ AGREGAR ESTA LÍNEA
        role: user.role 
      }, 
      process.env.JWT_SECRET, 
      { expiresIn: "2h" }
    );

    console.log(`✅ Login exitoso: ${user.email}`); // ⬅️ LOG OPCIONAL

    res.json({ 
      token,
      user: { // ⬅️ OPCIONAL: Devolver info del usuario
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (err) {
    console.error("💥 ERROR EN LOGIN:", err);
    res.status(500).json({ error: "Error al iniciar sesión" });
  }
};

module.exports = { register, login };