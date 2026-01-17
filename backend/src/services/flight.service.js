const flightRepository = require('../repositories/flight.repository');
const redisService = require('./redis.service');
const logger = require('../utils/logger');

class FlightService {
    async findRoutes(origin, destination, date) {
        const cacheKey = `routes:${origin}:${destination}:${date}`;
        const cachedRoutes = await redisService.get(cacheKey);

        if (cachedRoutes) {
            logger.info('Returning cached routes');
            return cachedRoutes;
        }

        // 1. Direct Flights
        const directFlights = await flightRepository.findDirectFlights(origin, destination, date);

        // 2. 1-Transit Flights (Same day or Next day departure for second leg)
        // We need to find: Origin -> Transit -> Destination
        // Step A: Find all flights from Origin on that date
        const firstLegs = await flightRepository.findFlightsByOrigin(origin, date);

        const transitRoutes = [];

        // Optimization: In a real system, we'd use a graph DB or more complex query.
        // Here we'll do an in-memory join for simplicity as requested, but limiting scope.

        for (const leg1 of firstLegs) {
            if (leg1.destination === destination) continue; // Already covered in direct

            // Find second leg: Transit -> Destination
            // Departure of leg2 must be > Arrival of leg1 + buffer (e.g. 1 hour)
            // And within reasonable time (e.g. < 24 hours wait)
            const minDeparture = new Date(leg1.arrival_datetime);
            minDeparture.setHours(minDeparture.getHours() + 1); // 1 hour transit

            const maxDeparture = new Date(minDeparture);
            maxDeparture.setHours(maxDeparture.getHours() + 24);

            // We can reuse findDirectFlights but need to filter for time range manually or add to repo
            // For this assignment, let's fetch potential matches
            const potentialSecondLegs = await flightRepository.findDirectFlights(leg1.destination, destination, minDeparture.toISOString().split('T')[0]);

            // Filter strictly by time
            const validSecondLegs = potentialSecondLegs.filter(leg2 =>
                leg2.departure_datetime >= minDeparture && leg2.departure_datetime <= maxDeparture
            );

            for (const leg2 of validSecondLegs) {
                transitRoutes.push([leg1, leg2]);
                if (transitRoutes.length >= 5) break; // Limit results
            }
            if (transitRoutes.length >= 5) break;
        }

        const result = {
            direct: directFlights,
            transit: transitRoutes
        };

        // Cache finding for 10 minutes
        await redisService.set(cacheKey, result, 600);

        return result;
    }
}

module.exports = new FlightService();
