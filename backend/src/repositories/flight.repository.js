const BaseRepository = require('./base.repository');
const Flight = require('../models/flight.model');

class FlightRepository extends BaseRepository {
    constructor() {
        super(Flight);
    }

    async findDirectFlights(origin, destination, date) {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);

        return this.model.find({
            origin: origin.toUpperCase(),
            destination: destination.toUpperCase(),
            departure_datetime: { $gte: startOfDay, $lte: endOfDay }
        }).sort({ departure_datetime: 1 });
    }

    async findFlightsByOrigin(origin, date) {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);

        return this.model.find({
            origin: origin.toUpperCase(),
            departure_datetime: { $gte: startOfDay }
        }).lean();
    }
}

module.exports = new FlightRepository();
