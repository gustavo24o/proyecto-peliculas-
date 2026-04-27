const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const User = require('./models/user'); 
require('dotenv').config();

const app = express();

// 1. LECTURA DE DATOS
app.use(express.json()); 
app.use(cors());
app.use(express.static('public'));

// === 2. SEGURIDAD MANUAL (Sin librerías externas) ===
app.use((req, res, next) => {
    const sanitizar = (obj) => {
        for (let prop in obj) {
            if (typeof obj[prop] === 'string') {
                // Si la propiedad NO es la contraseña, la limpiamos
                // (No tocamos la contraseña para no arruinar el inicio de sesión)
                if (prop !== 'password') {
                    obj[prop] = obj[prop]
                        .replace(/\$/g, '') // Evita inyección NoSQL (Borra símbolos $)
                        .replace(/</g, '&lt;') // Evita inyección XSS (Desactiva etiquetas HTML)
                        .replace(/>/g, '&gt;');
                }
            } else if (typeof obj[prop] === 'object' && obj[prop] !== null) {
                sanitizar(obj[prop]); // Si hay datos anidados, los limpia también
            }
        }
    };
    
    // Limpiamos todo lo que el usuario envíe
    sanitizar(req.body);
    sanitizar(req.query);
    sanitizar(req.params);
    
    next(); // Dejamos pasar la petición ya limpia
});
// ====================================================

// 3. CONEXIÓN A LA BASE DE DATOS
mongoose.connect('mongodb://127.0.0.1:27017/PROYECTO')
    .then(async (conn) => {
        console.log('✅ MongoDB Conectado a:', conn.connection.name);
        
        const adminExists = await User.findOne({ role: 'Admin' });
        if (!adminExists) {
            const salt = await bcrypt.genSalt(10);
            const hash = await bcrypt.hash('admin123', salt);
            await User.create({ username: 'admin_principal', password: hash, role: 'Admin' });
            console.log('👑 Admin predeterminado creado');
        }
    })
    .catch(err => console.log('❌ Error de conexión:', err));

// 4. RUTAS
app.use('/api/movies', require('./routes/movies'));
app.use('/api/users', require('./routes/users'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor protegido manualmente y corriendo en el puerto ${PORT}`);
});