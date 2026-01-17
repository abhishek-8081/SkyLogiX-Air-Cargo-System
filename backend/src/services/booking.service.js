const bookingRepository = require('../repositories/booking.repository');
const redisService = require('./redis.service');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

class BookingService {
    async createBooking(data) {
        const ref_id = uuidv4().split('-')[0].toUpperCase();
        const bookingData = {
            ...data,
            ref_id,
            status: 'BOOKED',
            timeline: [{
                event_type: 'BOOKED',
                location: data.origin,
                flight_info: 'Pending assignment',
                timestamp: new Date()
            }]
        };

        return bookingRepository.create(bookingData);
    }

    async getBooking(ref_id) {
        return bookingRepository.findByRefId(ref_id);
    }

    async departBooking(ref_id, location, flight_info = null) {
        let lock;
        try {
            lock = await redisService.acquireLock(`booking_${ref_id}`, 5000);
            const booking = await bookingRepository.findByRefId(ref_id);
            if (!booking) throw new Error('Booking not found');

            if (booking.status !== 'BOOKED') {
                throw new Error('Invalid transition: Booking must be in BOOKED state to DEPART');
            }

            const updateData = {
                status: 'DEPARTED',
                $push: {
                    timeline: {
                        event_type: 'DEPARTED',
                        location,
                        flight_info,
                        timestamp: new Date()
                    }
                }
            };

            return bookingRepository.update(booking._id, updateData);
        } catch (error) {
            logger.error(`Depart failed for ${ref_id}: ${error.message}`);
            throw error;
        } finally {
            if (lock) await redisService.releaseLock(lock);
        }
    }

    async arriveBooking(ref_id, location, flight_info = null) {
        let lock;
        try {
            lock = await redisService.acquireLock(`booking_${ref_id}`, 5000);
            const booking = await bookingRepository.findByRefId(ref_id);
            if (!booking) throw new Error('Booking not found');

            if (booking.status !== 'DEPARTED') {
                throw new Error('Invalid transition: Booking must be in DEPARTED state to ARRIVE');
            }

            const updateData = {
                status: 'ARRIVED',
                $push: {
                    timeline: {
                        event_type: 'ARRIVED',
                        location,
                        flight_info,
                        timestamp: new Date()
                    }
                }
            };

            return bookingRepository.update(booking._id, updateData);
        } catch (error) {
            logger.error(`Arrive failed for ${ref_id}: ${error.message}`);
            throw error;
        } finally {
            if (lock) await redisService.releaseLock(lock);
        }
    }

    async cancelBooking(ref_id, location) {
        let lock;
        try {
            lock = await redisService.acquireLock(`booking_${ref_id}`, 5000);
            const booking = await bookingRepository.findByRefId(ref_id);
            if (!booking) throw new Error('Booking not found');

            if (booking.status === 'ARRIVED' || booking.status === 'DELIVERED') {
                throw new Error('Invalid transition: Cannot cancel booking after it has ARRIVED');
            }

            if (booking.status === 'CANCELLED') {
                throw new Error('Booking is already CANCELLED');
            }

            const updateData = {
                status: 'CANCELLED',
                $push: {
                    timeline: {
                        event_type: 'CANCELLED',
                        location,
                        timestamp: new Date()
                    }
                }
            };

            return bookingRepository.update(booking._id, updateData);
        } catch (error) {
            logger.error(`Cancel failed for ${ref_id}: ${error.message}`);
            throw error;
        } finally {
            if (lock) await redisService.releaseLock(lock);
        }
    }
}

module.exports = new BookingService();
