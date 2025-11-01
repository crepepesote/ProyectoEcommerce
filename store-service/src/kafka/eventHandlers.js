const User = require('../models/User');

// Handler cuando se registra un nuevo usuario
async function handleUserRegistered(event) {
  try {
    console.log('👤 New user registered:', event);
    
    const { userId, email, name } = event.payload || event;

    // Verificar si el usuario ya existe en store-service
    const existingUser = await User.findOne({ where: { id: userId } });
    
    if (!existingUser) {
      // Crear usuario en la base de datos de store-service
      await User.create({
        id: userId,
        name: name,
        email: email,
        role: 'user'
      });
      console.log(`✅ User ${email} synced to store-service DB`);
    } else {
      console.log(`ℹ️  User ${email} already exists in store-service`);
    }

    // Aquí puedes agregar más lógica:
    // - Crear carrito vacío para el usuario
    // - Asignar cupón de bienvenida
    // - Enviar notificación
    
  } catch (error) {
    console.error('❌ Error handling user-registered event:', error);
  }
}

// Handler cuando se actualiza un usuario
async function handleUserUpdated(event) {
  try {
    console.log('🔄 User updated:', event);
    
    const { userId, email, name } = event.payload || event;

    // Actualizar usuario en store-service
    await User.update(
      { name, email },
      { where: { id: userId } }
    );
    
    console.log(`✅ User ${email} updated in store-service DB`);
  } catch (error) {
    console.error('❌ Error handling user-updated event:', error);
  }
}

// Handler cuando se elimina un usuario
async function handleUserDeleted(event) {
  try {
    console.log('🗑️  User deleted:', event);
    
    const { userId } = event.payload || event;

    // Aquí puedes decidir si eliminar el usuario o solo marcarlo como inactivo
    // await User.destroy({ where: { id: userId } });
    
    console.log(`✅ User deletion handled in store-service`);
  } catch (error) {
    console.error('❌ Error handling user-deleted event:', error);
  }
}

module.exports = {
  handleUserRegistered,
  handleUserUpdated,
  handleUserDeleted
};