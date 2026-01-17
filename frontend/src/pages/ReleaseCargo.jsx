import { useState } from 'react';
import { Package, Search, ArrowRight, CheckCircle2, Plane, Clock, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import clsx from 'clsx';

const ReleaseCargo = () => {
    // Step 1: Flight Search
    const [searchParams, setSearchParams] = useState({
        origin: 'DEL',
        destination: 'BOM',
        date: new Date().toISOString().split('T')[0]
    });
    const [flights, setFlights] = useState(null);
    const [searching, setSearching] = useState(false);
    const [selectedFlight, setSelectedFlight] = useState(null); // { type: 'direct'|'transit', data: flight object or [leg1, leg2] }

    // Step 2: Cargo Details
    const [cargoDetails, setCargoDetails] = useState({
        pieces: 1,
        weight_kg: 50.5
    });
    const [bookingStatus, setBookingStatus] = useState('idle'); // idle, loading, success, error
    const [bookingResult, setBookingResult] = useState(null);
    const [errorDetails, setErrorDetails] = useState('');

    const handleSearch = async (e) => {
        e.preventDefault();
        setSearching(true);
        setFlights(null);
        setSelectedFlight(null);
        try {
            const response = await api.get('/flights/search', { params: searchParams });
            setFlights(response.data.data);
        } catch (err) {
            setErrorDetails('Failed to fetch flights. Please try again.');
        } finally {
            setSearching(false);
        }
    };

    const handleBooking = async (e) => {
        e.preventDefault();
        if (!selectedFlight) return;

        setBookingStatus('loading');
        setErrorDetails('');

        // Prepare flight IDs
        let flightIds = [];
        let flightInfoStr = '';
        if (selectedFlight.type === 'direct') {
            flightIds = [selectedFlight.data.flight_id];
            flightInfoStr = selectedFlight.data.flight_number;
        } else {
            flightIds = [selectedFlight.data[0].flight_id, selectedFlight.data[1].flight_id];
            flightInfoStr = `${selectedFlight.data[0].flight_number} + ${selectedFlight.data[1].flight_number}`;
        }

        const payload = {
            ...searchParams,
            ...cargoDetails,
            flight_ids: flightIds,
            // We might want to store selected flight info in the first timeline event or similar, 
            // but for now the backend schema handles flight_ids. 
            // We'll trust the backend to create the initial booking.
        };

        try {
            const { data } = await api.post('/bookings', payload);
            setBookingResult(data.data);
            setBookingStatus('success');
        } catch (err) {
            console.error(err);
            setErrorDetails(err.response?.data?.error || 'Failed to create booking');
            setBookingStatus('error');
        }
    };

    if (bookingStatus === 'success' && bookingResult) {
        return (
            <div className="max-w-md mx-auto mt-10">
                <div className="bg-white rounded-lg shadow-sm border border-green-200 p-8 text-center">
                    <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Booking Confirmed!</h2>
                    <p className="text-gray-500 mb-6">Your shipment has been successfully booked.</p>

                    <div className="bg-gray-50 rounded-lg p-4 mb-6 border border-gray-200">
                        <span className="block text-xs text-gray-400 uppercase tracking-wide font-semibold mb-1">Reference ID</span>
                        <span className="block text-3xl font-mono font-bold text-gray-900 tracking-wider select-all">{bookingResult.ref_id}</span>
                    </div>

                    <div className="space-y-3">
                        <Link
                            to={`/track/${bookingResult.ref_id}`}
                            className="block w-full py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                            Track Shipment Status
                        </Link>
                        <button
                            onClick={() => {
                                setBookingStatus('idle');
                                setBookingResult(null);
                                setSelectedFlight(null);
                                setFlights(null);
                            }}
                            className="block w-full py-3 px-4 bg-white border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none"
                        >
                            Book Another Shipment
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-6">
                    <Search className="w-6 h-6 text-blue-600" />
                    Step 1: Find Routes
                </h2>
                <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Origin</label>
                        <input
                            type="text"
                            value={searchParams.origin}
                            onChange={(e) => setSearchParams({ ...searchParams, origin: e.target.value.toUpperCase() })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                            maxLength={3}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Destination</label>
                        <input
                            type="text"
                            value={searchParams.destination}
                            onChange={(e) => setSearchParams({ ...searchParams, destination: e.target.value.toUpperCase() })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                            maxLength={3}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                        <input
                            type="date"
                            value={searchParams.date}
                            onChange={(e) => setSearchParams({ ...searchParams, date: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={searching}
                        className="w-full flex items-center justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                    >
                        {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Find Flights'}
                    </button>
                </form>
            </div>

            {flights && (
                <div className="space-y-6 animate-fade-in">
                    {/* Flight Selection */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
                            <h3 className="text-lg font-medium text-gray-900">Select a Flight</h3>
                            <span className="text-sm text-gray-500">{flights.direct.length + flights.transit.length} options found</span>
                        </div>

                        {flights.direct.length === 0 && flights.transit.length === 0 && (
                            <div className="p-8 text-center text-gray-500">No flights found for this route and date.</div>
                        )}

                        <ul className="divide-y divide-gray-200">
                            {flights.direct.map((flight) => (
                                <li
                                    key={flight._id}
                                    className={clsx(
                                        "p-6 cursor-pointer transition-colors border-l-4",
                                        selectedFlight?.data._id === flight._id ? "bg-blue-50 border-blue-600" : "hover:bg-gray-50 border-transparent"
                                    )}
                                    onClick={() => setSelectedFlight({ type: 'direct', data: flight })}
                                >
                                    <div className="flex justify-between items-center">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-bold rounded uppercase">Direct</span>
                                                <span className="font-medium text-gray-900">{flight.airline_name}</span>
                                                <span className="text-sm text-gray-500">{flight.flight_number}</span>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <div>
                                                    <p className="text-2xl font-bold text-gray-900">{flight.departure_datetime.split('T')[1].substr(0, 5)}</p>
                                                    <p className="text-xs text-gray-500">{flight.origin}</p>
                                                </div>
                                                <ArrowRight className="text-gray-300 w-5 h-5" />
                                                <div>
                                                    <p className="text-2xl font-bold text-gray-900">{flight.arrival_datetime.split('T')[1].substr(0, 5)}</p>
                                                    <p className="text-xs text-gray-500">{flight.destination}</p>
                                                </div>
                                            </div>
                                        </div>
                                        {selectedFlight?.data._id === flight._id && (
                                            <CheckCircle2 className="w-6 h-6 text-blue-600" />
                                        )}
                                    </div>
                                </li>
                            ))}

                            {flights.transit.map((route, idx) => (
                                <li
                                    key={idx}
                                    className={clsx(
                                        "p-6 cursor-pointer transition-colors border-l-4",
                                        selectedFlight?.data === route ? "bg-blue-50 border-blue-600" : "hover:bg-gray-50 border-transparent"
                                    )}
                                    onClick={() => setSelectedFlight({ type: 'transit', data: route })}
                                >
                                    <div className="flex justify-between items-start">
                                        <div className="flex-1 space-y-4">
                                            <div className="flex items-center gap-3">
                                                <span className="px-2 py-1 bg-yellow-100 text-yellow-700 text-xs font-bold rounded uppercase">1 Stop</span>
                                                <span className="text-sm text-gray-500">via {route[0].destination}</span>
                                            </div>

                                            {/* Leg 1 */}
                                            <div className="flex items-center gap-2 text-sm">
                                                <Plane className="w-4 h-4 text-gray-400" />
                                                <span className="font-medium">{route[0].airline_name}</span>
                                                <span className="text-gray-500">{route[0].origin} {route[0].departure_datetime.split('T')[1].substr(0, 5)}</span>
                                                <ArrowRight className="w-3 h-3 text-gray-300" />
                                                <span className="text-gray-500">{route[0].destination} {route[0].arrival_datetime.split('T')[1].substr(0, 5)}</span>
                                            </div>
                                            {/* Leg 2 */}
                                            <div className="flex items-center gap-2 text-sm">
                                                <Plane className="w-4 h-4 text-gray-400" />
                                                <span className="font-medium">{route[1].airline_name}</span>
                                                <span className="text-gray-500">{route[1].origin} {route[1].departure_datetime.split('T')[1].substr(0, 5)}</span>
                                                <ArrowRight className="w-3 h-3 text-gray-300" />
                                                <span className="text-gray-500">{route[1].destination} {route[1].arrival_datetime.split('T')[1].substr(0, 5)}</span>
                                            </div>
                                        </div>
                                        {selectedFlight?.data === route && (
                                            <CheckCircle2 className="w-6 h-6 text-blue-600" />
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Step 2 Form */}
                    {selectedFlight && (
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 animate-fade-in">
                            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-6">
                                <Package className="w-6 h-6 text-blue-600" />
                                Step 2: Cargo Details
                            </h2>
                            <form onSubmit={handleBooking} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Total Pieces</label>
                                        <input
                                            type="number"
                                            min="1"
                                            required
                                            value={cargoDetails.pieces}
                                            onChange={(e) => setCargoDetails({ ...cargoDetails, pieces: parseInt(e.target.value) })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Total Weight (kg)</label>
                                        <input
                                            type="number"
                                            min="0.1"
                                            step="0.1"
                                            required
                                            value={cargoDetails.weight_kg}
                                            onChange={(e) => setCargoDetails({ ...cargoDetails, weight_kg: parseFloat(e.target.value) })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>

                                {errorDetails && (
                                    <div className="text-red-600 text-sm bg-red-50 p-3 rounded">{errorDetails}</div>
                                )}

                                <div className="pt-4 border-t border-gray-100">
                                    <button
                                        type="submit"
                                        disabled={bookingStatus === 'loading'}
                                        className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                                    >
                                        {bookingStatus === 'loading' ? 'Processing...' : 'Confirm Booking'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ReleaseCargo;
