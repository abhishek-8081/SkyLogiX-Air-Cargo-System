const mongoose = require('mongoose');

const timelineSchema = new mongoose.Schema({
    event_type: {
        type: String,
        enum: ['BOOKED', 'DEPARTED', 'ARRIVED', 'DELIVERED', 'CANCELLED'],
        required: true
    },
    location: { type: String, required: true },
    flight_info: { type: String }, // e.g., "flight_id" if applicable
    timestamp: { type: Date, default: Date.now }
}, { _id: false });

const bookingSchema = new mongoose.Schema({
    ref_id: { type: String, required: true, unique: true, index: true },
    origin: { type: String, required: true, length: 3, uppercase: true },
    destination: { type: String, required: true, length: 3, uppercase: true },
    pieces: { type: Number, required: true, min: 1 },
    weight_kg: { type: Number, required: true, min: 0.1 },
    status: {
        type: String,
        enum: ['BOOKED', 'DEPARTED', 'ARRIVED', 'DELIVERED', 'CANCELLED'],
        default: 'BOOKED',
        index: true
    },
    flight_ids: [{ type: String }],
    timeline: [timelineSchema],
}, {
    timestamps: true,
});

module.exports = mongoose.model('Booking', bookingSchema);
