const mongoose = require('mongoose');

const MovieSchema = new mongoose.Schema({
    name: { type: String, required: true },
    year: { type: Number, required: true },
    director: { type: String, required: true },
    actors: { type: [String], required: true },
    review: { type: String }, // Sinopsis
    image: { type: String },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
    // AQUÍ ESTÁ EL CAMBIO: Espacio para guardar las reseñas de la comunidad
    comments: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        username: String,
        text: String,
        date: { type: Date, default: Date.now }
    }]
}, { 
    collection: 'Peliculas',
    timestamps: true 
});

MovieSchema.index({ name: 'text', director: 'text', actors: 'text', review: 'text' });

module.exports = mongoose.model('Movie', MovieSchema);