const flightService = require('../services/flight.service');
const logger = require('../utils/logger');
const Joi = require('joi');

const searchFlights = async (req, res) => {
    try {
        const schema = Joi.object({
            origin: Joi.string().length(3).uppercase().required(),
            destination: Joi.string().length(3).uppercase().required(),
            date: Joi.date().required()
        });

        const { error, value } = schema.validate(req.query);
        if (error) {
            return res.status(400).json({ error: error.details[0].message });
        }

        const { origin, destination, date } = value;
        const routes = await flightService.findRoutes(origin, destination, date);

        res.json({ success: true, data: routes });
    } catch (error) {
        logger.error('Search flights error:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

module.exports = {
    searchFlights
};
