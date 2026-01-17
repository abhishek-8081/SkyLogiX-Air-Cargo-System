const mongoose = require('mongoose');

const flightSchema = new mongoose.Schema({
    flight_id: { type: String, required: true, unique: true },
    flight_number: { type: String, required: true },
    airline_name: { type: String, required: true },
    departure_datetime: { type: Date, required: true, index: true },
    arrival_datetime: { type: Date, required: true },
    origin: { type: String, required: true, length: 3, uppercase: true, index: true },
    destination: { type: String, required: true, length: 3, uppercase: true, index: true },
}, {
    timestamps: true,
});

// Compound index for route search performance
flightSchema.index({ origin: 1, destination: 1, departure_datetime: 1 });

module.exports = mongoose.model('Flight', flightSchema);
