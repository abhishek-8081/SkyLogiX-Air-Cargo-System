# SkyLogiX - System Design Documentation

## Table of Contents
1. [High-Level Design (HLD)](#high-level-design-hld)
2. [Low-Level Design (LLD)](#low-level-design-lld)
3. [Database Schema](#database-schema)
4. [API Endpoints](#api-endpoints)
5. [Concurrency Control](#concurrency-control)

---

## High-Level Design (HLD)

### System Overview

SkyLogiX is an Air Cargo Booking & Tracking System built using the MERN stack with Redis for caching and distributed locking.

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                     React Frontend (Vite)                           │    │
│  │   • Release Cargo Page (Flight Search + Booking)                    │    │
│  │   • Track Cargo Page (Status & Timeline View)                       │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ HTTP/REST API
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              API LAYER                                       │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                     Express.js Backend                              │    │
│  │   • /api/flights/search - Route Search                              │    │
│  │   • /api/bookings - CRUD Operations                                 │    │
│  │   • /api/bookings/:id/depart|arrive|cancel - Status Transitions     │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    ▼                               ▼
┌───────────────────────────────┐   ┌───────────────────────────────┐
│         DATA LAYER            │   │        CACHE/LOCK LAYER       │
│  ┌─────────────────────────┐  │   │  ┌─────────────────────────┐  │
│  │       MongoDB           │  │   │  │         Redis           │  │
│  │  • Flights Collection   │  │   │  │  • Route Caching        │  │
│  │  • Bookings Collection  │  │   │  │  • Distributed Locks    │  │
│  └─────────────────────────┘  │   │  └─────────────────────────┘  │
└───────────────────────────────┘   └───────────────────────────────┘
```

### Component Overview

| Component | Technology | Purpose |
|-----------|------------|---------|
| Frontend | React + Vite | User interface for booking and tracking |
| Backend | Express.js | REST API server |
| Database | MongoDB | Persistent storage for flights and bookings |
| Cache | Redis | Route caching and distributed locking |

### Data Flow

```
1. User searches flights: Frontend → Backend → Redis (cache check) → MongoDB
2. User creates booking: Frontend → Backend → MongoDB
3. Status update (Depart/Arrive): Backend → Redis (acquire lock) → MongoDB → Redis (release lock)
```

---

## Low-Level Design (LLD)

### Project Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── db.js              # MongoDB connection
│   │   └── redis.js           # Redis connection
│   ├── models/
│   │   ├── flight.model.js    # Flight schema
│   │   └── booking.model.js   # Booking schema with timeline
│   ├── repositories/
│   │   ├── base.repository.js # Generic CRUD operations
│   │   ├── flight.repository.js
│   │   └── booking.repository.js
│   ├── services/
│   │   ├── redis.service.js   # Caching & Locking
│   │   ├── flight.service.js  # Route search logic
│   │   └── booking.service.js # State machine logic
│   ├── controllers/
│   │   ├── flight.controller.js
│   │   └── booking.controller.js
│   ├── routes/
│   │   └── api.js             # Route definitions
│   └── server.js              # Entry point
```

### Class Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Controllers                               │
│  ┌─────────────────────┐    ┌─────────────────────┐             │
│  │  FlightController   │    │  BookingController  │             │
│  │  - searchFlights()  │    │  - createBooking()  │             │
│  └──────────┬──────────┘    │  - getBooking()     │             │
│             │               │  - departBooking()  │             │
│             │               │  - arriveBooking()  │             │
│             │               │  - cancelBooking()  │             │
│             │               └──────────┬──────────┘             │
└─────────────┼──────────────────────────┼────────────────────────┘
              │                          │
              ▼                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                          Services                                │
│  ┌─────────────────────┐    ┌─────────────────────┐             │
│  │   FlightService     │    │   BookingService    │             │
│  │  - findRoutes()     │    │  - createBooking()  │             │
│  │  - findConnecting() │    │  - departBooking()  │ ◄── Uses   │
│  └──────────┬──────────┘    │  - arriveBooking()  │     Redis   │
│             │               │  - cancelBooking()  │     Locks   │
│             │               └──────────┬──────────┘             │
└─────────────┼──────────────────────────┼────────────────────────┘
              │                          │
              ▼                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Repositories                              │
│  ┌─────────────────────┐    ┌─────────────────────┐             │
│  │  FlightRepository   │    │  BookingRepository  │             │
│  │  extends Base       │    │  extends Base       │             │
│  │  - findDirect()     │    │  - findByRefId()    │             │
│  │  - findByOrigin()   │    │                     │             │
│  └─────────────────────┘    └─────────────────────┘             │
└─────────────────────────────────────────────────────────────────┘
```

### Booking State Machine

```
                    ┌──────────┐
                    │  BOOKED  │
                    └────┬─────┘
                         │
          ┌──────────────┼──────────────┐
          │              │              │
          ▼              │              ▼
    ┌───────────┐        │        ┌───────────┐
    │ CANCELLED │        │        │ DEPARTED  │
    └───────────┘        │        └─────┬─────┘
                         │              │
                         │              ▼
                         │        ┌───────────┐
                         │        │  ARRIVED  │
                         │        └─────┬─────┘
                         │              │
                         │              ▼
                         │        ┌───────────┐
                         └───────►│ DELIVERED │ (Optional)
                                  └───────────┘

Valid Transitions:
• BOOKED → DEPARTED (via /depart endpoint)
• BOOKED → CANCELLED (via /cancel endpoint)
• DEPARTED → ARRIVED (via /arrive endpoint)
• DEPARTED → CANCELLED (via /cancel endpoint)

Invalid Transitions:
• ARRIVED → CANCELLED ❌ (blocked)
• DEPARTED → BOOKED ❌ (no rollback)
```

---

## Database Schema

### Flight Collection

```javascript
{
  flight_id: String,      // "6E-2054"
  flight_number: String,  // "6E-2054"
  airline_name: String,   // "Indigo"
  origin: String,         // "DEL" (3-char IATA code)
  destination: String,    // "BOM"
  departure_datetime: Date,
  arrival_datetime: Date
}

// Indexes
{ origin: 1, destination: 1, departure_datetime: 1 }
```

### Booking Collection

```javascript
{
  ref_id: String,         // "D96E126F" (unique, auto-generated)
  origin: String,         // "DEL"
  destination: String,    // "BOM"
  pieces: Number,         // 5
  weight_kg: Number,      // 100
  status: String,         // "BOOKED" | "DEPARTED" | "ARRIVED" | "CANCELLED"
  flight_ids: [String],   // ["6E-2054"]
  timeline: [{
    event_type: String,   // "BOOKED" | "DEPARTED" | "ARRIVED"
    location: String,     // "DEL"
    flight_info: String,  // "6E-2054"
    timestamp: Date
  }],
  createdAt: Date,
  updatedAt: Date
}

// Indexes
{ ref_id: 1 }  // Unique
{ status: 1 }
```

---

## API Endpoints

### Flights

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/flights/search?origin=DEL&destination=BOM&date=2026-01-18` | Find direct & connecting routes |

### Bookings

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/bookings` | Create new booking |
| GET | `/api/bookings/:ref_id` | Get booking details & timeline |
| POST | `/api/bookings/:ref_id/depart` | Mark as DEPARTED |
| POST | `/api/bookings/:ref_id/arrive` | Mark as ARRIVED |
| POST | `/api/bookings/:ref_id/cancel` | Cancel booking |

---

## Concurrency Control

### Why Distributed Locks?

Multiple users or services might update the same booking simultaneously. Without locks:

```
User A: Read (BOOKED) → Update (DEPARTED) ✓
User B: Read (BOOKED) → Update (DEPARTED) ✓  ← Race condition!
```

### Implementation with Redlock

```javascript
// redis.service.js
async acquireLock(resource, ttl = 5000) {
    return await this.redlock.acquire([`locks:${resource}`], ttl);
}

// booking.service.js
async departBooking(ref_id, location, flight_info) {
    let lock;
    try {
        lock = await redisService.acquireLock(`booking_${ref_id}`, 5000);
        
        // Critical section - only one process can be here
        const booking = await bookingRepository.findByRefId(ref_id);
        if (booking.status !== 'BOOKED') throw new Error('Invalid transition');
        
        return bookingRepository.update(booking._id, { status: 'DEPARTED' });
    } finally {
        if (lock) await redisService.releaseLock(lock);
    }
}
```

### Lock Parameters

| Parameter | Value | Purpose |
|-----------|-------|---------|
| Lock Key | `locks:booking_{ref_id}` | Unique per booking |
| TTL | 5000ms | Auto-expire if process crashes |
| Retry Count | 3 | Attempts before failing |
| Retry Delay | 200ms | Wait between retries |

---

## Quick Start

```bash
# 1. Start MongoDB and Redis
docker-compose up -d

# 2. Backend
cd backend
npm install
npm run dev

# 3. Frontend
cd frontend
npm install
npm run dev

# 4. Seed Data
cd backend
node src/scripts/seed.js
```

## Curl Commands for Testing

```bash
# Create Booking
curl -X POST http://localhost:4000/api/bookings \
  -H "Content-Type: application/json" \
  -d '{"origin":"DEL","destination":"BOM","pieces":5,"weight_kg":100}'

# Depart
curl -X POST http://localhost:4000/api/bookings/REF_ID/depart \
  -H "Content-Type: application/json" \
  -d '{"location":"DEL","flight_info":"6E-2054"}'

# Arrive
curl -X POST http://localhost:4000/api/bookings/REF_ID/arrive \
  -H "Content-Type: application/json" \
  -d '{"location":"BOM"}'

# Get Booking
curl http://localhost:4000/api/bookings/REF_ID
```
