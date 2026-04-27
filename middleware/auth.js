const jwt = require('jsonwebtoken');

module.exports = function(req, res, next) {
    // Buscamos el token en los headers (soporta el formato nuevo y el viejo)
    const token = req.header('x-auth-token') || req.header('Authorization');

    // Si no encuentra ninguno de los dos, detiene la petición
    if (!token) {
        return res.status(401).json({ msg: 'No hay token, permiso denegado' });
    }

    try {
        // Valida que el token sea real y no inventado
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded.user;
        next(); // Deja pasar la petición hacia la ruta
    } catch (err) {
        res.status(401).json({ msg: 'Token no válido' });
    }
};