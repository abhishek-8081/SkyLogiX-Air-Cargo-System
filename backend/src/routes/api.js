const express = require('express');
const router = express.Router();
const flightController = require('../controllers/flight.controller');
const bookingController = require('../controllers/booking.controller');

// Fligth Routes
router.get('/flights/search', flightController.searchFlights);

// Booking Routes
router.post('/bookings', bookingController.createBooking);
router.get('/bookings/:id', bookingController.getBooking);
router.post('/bookings/:id/depart', bookingController.departBooking);
router.post('/bookings/:id/arrive', bookingController.arriveBooking);
router.post('/bookings/:id/cancel', bookingController.cancelBooking);

module.exports = router;
