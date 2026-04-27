const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    // El sistema debe tener un Admin y usuarios normales [cite: 18, 19]
    role: { type: String, enum: ['User', 'Admin'], default: 'User' } 
});

module.exports = mongoose.model('User', userSchema);