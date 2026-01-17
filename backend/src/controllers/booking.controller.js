const bookingService = require('../services/booking.service');
const logger = require('../utils/logger');
const Joi = require('joi');

const createBooking = async (req, res) => {
    try {
        const schema = Joi.object({
            origin: Joi.string().length(3).uppercase().required(),
            destination: Joi.string().length(3).uppercase().required(),
            pieces: Joi.number().min(1).required(),
            weight_kg: Joi.number().min(0.1).required(),
            flight_ids: Joi.array().optional(),
            date: Joi.any().optional()
        });

        const { error, value } = schema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });

        const booking = await bookingService.createBooking(value);
        res.status(201).json({ success: true, data: booking });
    } catch (err) {
        logger.error('Create booking error:', err);
        res.status(500).json({ error: 'Server Error' });
    }
};

const getBooking = async (req, res) => {
    try {
        const booking = await bookingService.getBooking(req.params.id);
        if (!booking) return res.status(404).json({ error: 'Booking not found' });
        res.json({ success: true, data: booking });
    } catch (err) {
        logger.error('Get booking error:', err);
        res.status(500).json({ error: 'Server Error' });
    }
};

const departBooking = async (req, res) => {
    try {
        const schema = Joi.object({
            location: Joi.string().required(),
            flight_info: Joi.string().optional()
        });
        const { error, value } = schema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });

        const updated = await bookingService.departBooking(req.params.id, value.location, value.flight_info);
        res.json({ success: true, data: updated });
    } catch (err) {
        logger.error(`Depart error for ${req.params.id}:`, err);
        res.status(400).json({ error: err.message });
    }
};

const arriveBooking = async (req, res) => {
    try {
        const schema = Joi.object({
            location: Joi.string().required(),
            flight_info: Joi.string().optional()
        });
        const { error, value } = schema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });

        const updated = await bookingService.arriveBooking(req.params.id, value.location, value.flight_info);
        res.json({ success: true, data: updated });
    } catch (err) {
        logger.error(`Arrive error for ${req.params.id}:`, err);
        res.status(400).json({ error: err.message });
    }
};

const cancelBooking = async (req, res) => {
    try {
        const schema = Joi.object({
            location: Joi.string().required()
        });
        const { error, value } = schema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });

        const updated = await bookingService.cancelBooking(req.params.id, value.location);
        res.json({ success: true, data: updated });
    } catch (err) {
        logger.error(`Cancel error for ${req.params.id}:`, err);
        res.status(400).json({ error: err.message });
    }
};

module.exports = {
    createBooking,
    getBooking,
    departBooking,
    arriveBooking,
    cancelBooking
};
