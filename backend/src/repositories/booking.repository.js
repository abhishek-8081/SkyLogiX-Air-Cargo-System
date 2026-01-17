const BaseRepository = require('./base.repository');
const Booking = require('../models/booking.model');

class BookingRepository extends BaseRepository {
    constructor() {
        super(Booking);
    }

    async findByRefId(ref_id) {
        return this.findOne({ ref_id });
    }
}

module.exports = new BookingRepository();
