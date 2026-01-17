# API Documentation

Base URL: `/api`

## Flights

### Search Routes
`GET /flights/search`

Finds valid routes between two airports.

**Query Params:**
- `origin` (3 chars, e.g., ORD)
- `destination` (3 chars, e.g., LHR)
- `date` (YYYY-MM-DD)

**Response:**
```json
{
  "success": true,
  "data": {
    "direct": [ ...flights ],
    "transit": [ [leg1, leg2], ... ]
  }
}
```

## Bookings

### Create Booking
`POST /bookings`

**Body:**
```json
{
  "origin": "ORD",
  "destination": "LHR",
  "pieces": 5,
  "weight_kg": 150
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "ref_id": "8A2B9C",
    "status": "BOOKED",
    ...
  }
}
```

### Get Booking
`GET /bookings/:id`

Retrieve booking details and timeline by Reference ID.

### Depart Booking
`POST /bookings/:id/depart`

Mark a booking as DEPARTED. Requires current status to be BOOKED.

**Body:**
```json
{
  "location": "DEL",
  "flight_info": "6E-2054"
}
```

### Arrive Booking
`POST /bookings/:id/arrive`

Mark a booking as ARRIVED. Requires current status to be DEPARTED.

**Body:**
```json
{
  "location": "BOM",
  "flight_info": "Landed" // Optional
}
```

### Cancel Booking
`POST /bookings/:id/cancel`

Cancel a booking. Cannot cancel if status is ARRIVED or DELIVERED.

**Body:**
```json
{
  "location": "DEL"
}
```
