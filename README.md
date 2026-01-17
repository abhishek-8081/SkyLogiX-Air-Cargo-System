# SkyLogiX - Air Cargo Booking & Tracking System

A production-ready air cargo booking and tracking system built with the MERN stack, featuring distributed locking for concurrency control and Redis caching for performance optimization.

---

## 📋 Assignment Requirements Checklist

| Requirement | Status | Implementation |
|-------------|--------|----------------|
| **Get Route** (direct + 1-transit) | ✅ | `GET /api/flights/search` |
| **Create Booking** | ✅ | `POST /api/bookings` |
| **Depart Booking** | ✅ | `POST /api/bookings/:id/depart` |
| **Arrive Booking** | ✅ | `POST /api/bookings/:id/arrive` |
| **Cancel Booking** (blocked after ARRIVED) | ✅ | `POST /api/bookings/:id/cancel` |
| **Get Booking History** | ✅ | `GET /api/bookings/:id` |
| **Distributed Locking** | ✅ | Redis + Redlock |
| **UI (Create, Search, Track)** | ✅ | React + Vite |
| **Logging** | ✅ | Winston |
| **Documentation (HLD/LLD)** | ✅ | See `DOCS.md` |

---

## 🛠️ Tech Stack & Justification

| Technology | Purpose | Why Chosen |
|------------|---------|------------|
| **MongoDB** | Primary Database | Document-based model fits booking/timeline structure; flexible schema for event sourcing |
| **Redis** | Caching + Distributed Locks | In-memory speed for route caching; Redlock algorithm for concurrency control |
| **Express.js** | API Server | Lightweight, widely adopted, easy to structure |
| **React + Vite** | Frontend | Fast HMR, modern build tooling |
| **Winston** | Logging | Production-grade, supports file + console output |
| **Joi** | Validation | Schema-based request validation |

---

## 🏗️ Architecture Overview

```
┌─────────────┐     ┌─────────────────────────────────────┐     ┌─────────────┐
│   React UI  │────▶│         Express.js Backend          │────▶│   MongoDB   │
│  (Vite)     │     │  Controllers → Services → Repos     │     │  (Persist)  │
└─────────────┘     └──────────────────┬──────────────────┘     └─────────────┘
                                       │
                                       ▼
                              ┌─────────────────┐
                              │      Redis      │
                              │ • Route Cache   │
                              │ • Dist. Locks   │
                              └─────────────────┘
```

**See `DOCS.md` for detailed HLD and LLD diagrams.**

---

## 📁 Project Structure

```
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB & Redis connections
│   │   ├── models/          # Mongoose schemas
│   │   ├── repositories/    # Data access layer
│   │   ├── services/        # Business logic + locking
│   │   ├── controllers/     # Request handlers + validation
│   │   ├── routes/          # API route definitions
│   │   └── utils/           # Logger (Winston)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/           # ReleaseCargo, TrackCargo
│   │   ├── components/      # Navbar
│   │   └── api/             # Axios client
│   └── package.json
├── DOCS.md                  # HLD & LLD Documentation
├── API.md                   # API Reference
└── README.md                # This file
```

---

## ⚙️ Setup & Installation

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)
- Redis (local or cloud)

### 1. Clone & Install

```bash
git clone <repo-url>
cd GoComet-Task

# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Environment Variables

Create `backend/.env`:
```env
MONGO_URI=mongodb://localhost:27017/aircargo
REDIS_HOST=localhost
REDIS_PORT=6379
PORT=4000
```

### 3. Seed Sample Data

```bash
cd backend
node src/scripts/seed.js
```

### 4. Run the Application

```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend
cd frontend
npm run dev
```

- **Backend**: http://localhost:4000
- **Frontend**: http://localhost:5173

---

## 🔌 API Endpoints

### Flight Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/flights/search?origin=DEL&destination=BOM&date=2026-01-18` | Returns direct + 1-transit routes |

**Transit Logic**: Second hop must be same day or next day (as per assignment).

### Bookings

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/bookings` | Create booking (status: BOOKED) |
| GET | `/api/bookings/:ref_id` | Get booking + full timeline |
| POST | `/api/bookings/:ref_id/depart` | Mark DEPARTED |
| POST | `/api/bookings/:ref_id/arrive` | Mark ARRIVED |
| POST | `/api/bookings/:ref_id/cancel` | Cancel (blocked after ARRIVED) |

---

## 🔒 Concurrency Control (Distributed Locking)

**Problem**: Multiple users updating the same booking simultaneously can cause race conditions.

**Solution**: Redis-based distributed locking using the Redlock algorithm.

```javascript
// booking.service.js
async departBooking(ref_id, location, flight_info) {
    let lock;
    try {
        // Acquire lock (TTL: 5 seconds)
        lock = await redisService.acquireLock(`booking_${ref_id}`, 5000);
        
        // Critical section - atomic read/validate/write
        const booking = await bookingRepository.findByRefId(ref_id);
        if (booking.status !== 'BOOKED') throw new Error('Invalid transition');
        
        return bookingRepository.update(booking._id, { status: 'DEPARTED' });
    } finally {
        if (lock) await redisService.releaseLock(lock);
    }
}
```

**Lock Parameters**:
- Key: `locks:booking_{ref_id}`
- TTL: 5000ms (auto-expire on crash)
- Retries: 3 attempts with 200ms delay

---

## 📊 Database Indexing

```javascript
// flight.model.js
flightSchema.index({ origin: 1, destination: 1, departure_datetime: 1 });

// booking.model.js
bookingSchema.index({ ref_id: 1 }, { unique: true });
bookingSchema.index({ status: 1 });
```

**Rationale**: Optimized for:
- Route search queries (origin/destination/date)
- Booking lookup by ref_id
- Status-based filtering

---

## 🚀 Caching Strategy

Flight routes are cached in Redis to reduce database load:

```javascript
// flight.service.js
const cacheKey = `route:${origin}:${dest}:${date}`;
const cached = await redisService.get(cacheKey);
if (cached) return cached;  // Cache hit

const flights = await flightRepo.findDirect(...);
await redisService.set(cacheKey, flights, 3600);  // TTL: 1 hour
```

---

## 📝 Logging

Winston logger configured for both development and production:

```javascript
// utils/logger.js
const logger = winston.createLogger({
    level: 'info',
    format: winston.format.json(),
    transports: [
        new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
        new winston.transports.File({ filename: 'logs/combined.log' }),
        new winston.transports.Console()
    ]
});
```

**Usage**: All controllers and services log operations for debugging.

---

## 🖥️ UI Features

| Page | Features |
|------|----------|
| **Release Cargo** | Flight search + booking creation |
| **Track Cargo** | Search by ref_id, view status + timeline |

---

## 🧪 Testing with Curl

```bash
# 1. Create Booking
curl -X POST http://localhost:4000/api/bookings \
  -H "Content-Type: application/json" \
  -d '{"origin":"DEL","destination":"BOM","pieces":5,"weight_kg":100}'

# 2. Depart
curl -X POST http://localhost:4000/api/bookings/{REF_ID}/depart \
  -H "Content-Type: application/json" \
  -d '{"location":"DEL","flight_info":"6E-2054"}'

# 3. Arrive
curl -X POST http://localhost:4000/api/bookings/{REF_ID}/arrive \
  -H "Content-Type: application/json" \
  -d '{"location":"BOM"}'

# 4. Try Cancel (should fail after ARRIVED)
curl -X POST http://localhost:4000/api/bookings/{REF_ID}/cancel \
  -H "Content-Type: application/json" \
  -d '{"location":"BOM"}'
# Response: {"error":"Invalid transition: Cannot cancel booking after it has ARRIVED"}

# 5. Get Booking History
curl http://localhost:4000/api/bookings/{REF_ID}
```

---

## 📚 Additional Documentation

- **[DOCS.md](./DOCS.md)** - Detailed HLD/LLD with diagrams
- **[API.md](./API.md)** - Full API reference

---

## 🎥 Demo Video

The recorded demo covers:
1. Flight search (direct + transit routes)
2. Booking creation via UI
3. Status transitions via curl (Depart → Arrive → Cancel blocked)
4. Booking history with timeline
5. Brief code walkthrough (Redis locking)

---

## ⚠️ Notes for Evaluator

1. **Redis Required**: Ensure Redis is running for locking and caching.
2. **MongoDB**: Configure `MONGO_URI` in `.env` (local or Atlas).
3. **Port**: Backend runs on `4000` by default.
