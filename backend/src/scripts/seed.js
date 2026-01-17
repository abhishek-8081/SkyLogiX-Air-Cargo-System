require('dotenv').config();
const mongoose = require('mongoose');
const Flight = require('../models/flight.model');
const connectDB = require('../config/db');

// Helper to get date relative to today (0 = today, 1 = tomorrow, etc.)
const getDate = (days = 0, hours = 0, minutes = 0) => {
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    date.setDate(date.getDate() + days);
    return date;
};

const createFlight = (id, number, airline, origin, dest, depDay, depHour, depMin, arrDay, arrHour, arrMin) => ({
    flight_id: id,
    flight_number: number,
    airline_name: airline,
    departure_datetime: getDate(depDay, depHour, depMin),
    arrival_datetime: getDate(arrDay, arrHour, arrMin),
    origin,
    destination: dest
});

const flights = [
    // --- TODAY (Day 0) ---
    // DEL -> BOM
    createFlight('6E-2054', '6E-2054', 'Indigo', 'DEL', 'BOM', 0, 8, 0, 0, 10, 15),
    createFlight('AI-805', 'AI-805', 'Air India', 'DEL', 'BOM', 0, 20, 0, 0, 22, 10),

    // BOM -> DEL (Return)
    createFlight('6E-2055', '6E-2055', 'Indigo', 'BOM', 'DEL', 0, 9, 30, 0, 11, 45),
    createFlight('AI-866', 'AI-866', 'Air India', 'BOM', 'DEL', 0, 18, 0, 0, 20, 15),

    // BOM -> BLR
    createFlight('UK-951', 'UK-951', 'Vistara', 'BOM', 'BLR', 0, 11, 0, 0, 12, 45),

    // BLR -> BOM (Return)
    createFlight('UK-952', 'UK-952', 'Vistara', 'BLR', 'BOM', 0, 14, 0, 0, 15, 45),

    // DEL -> BLR
    createFlight('6E-5032', '6E-5032', 'Indigo', 'DEL', 'BLR', 0, 6, 0, 0, 8, 50),


    // --- TOMORROW (Day 1) ---
    // DEL -> BOM
    createFlight('6E-2054-T', '6E-2054', 'Indigo', 'DEL', 'BOM', 1, 8, 0, 1, 10, 15),
    createFlight('AI-805-T', 'AI-805', 'Air India', 'DEL', 'BOM', 1, 20, 0, 1, 22, 10),

    // BOM -> DEL (Return)
    createFlight('6E-2055-T', '6E-2055', 'Indigo', 'BOM', 'DEL', 1, 9, 30, 1, 11, 45),
    createFlight('AI-866-T', 'AI-866', 'Air India', 'BOM', 'DEL', 1, 18, 0, 1, 20, 15),

    // BOM -> BLR
    createFlight('UK-951-T', 'UK-951', 'Vistara', 'BOM', 'BLR', 1, 11, 0, 1, 12, 45),

    // BLR -> BOM (Return)
    createFlight('UK-952-T', 'UK-952', 'Vistara', 'BLR', 'BOM', 1, 14, 0, 1, 15, 45),

    // DEL -> BLR
    createFlight('6E-5032-T', '6E-5032', 'Indigo', 'DEL', 'BLR', 1, 6, 0, 1, 8, 50),
];

const seedData = async () => {
    await connectDB();

    try {
        await Flight.deleteMany({});
        await Flight.insertMany(flights);
        console.log('Comprehensive Indian Data Seeded Successfully');
        console.log('Routes: DEL<->BOM, BOM<->BLR, DEL->BLR');
        console.log('Dates: Today and Tomorrow');
        process.exit();
    } catch (error) {
        console.error('Error seeding data:', error);
        process.exit(1);
    }
};

seedData();
