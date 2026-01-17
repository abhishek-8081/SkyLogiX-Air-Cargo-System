import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Search, MapPin, Calendar, Box, Plane, CheckCircle, AlertTriangle, Play, ChevronRight } from 'lucide-react';
import api from '../api/client';
import clsx from 'clsx';

const TrackCargo = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [refId, setRefId] = useState(id || '');
    const [booking, setBooking] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Action state
    const [actionLoading, setActionLoading] = useState(false);
    const [actionFeedback, setActionFeedback] = useState(null);

    useEffect(() => {
        if (id) {
            setRefId(id);
            fetchBooking(id);
        }
    }, [id]);

    const fetchBooking = async (idToFetch) => {
        setLoading(true);
        setError('');
        setBooking(null);
        try {
            const { data } = await api.get(`/bookings/${idToFetch}`);
            setBooking(data.data);
        } catch (err) {
            setError(err.response?.data?.error || 'Booking not found');
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        if (refId.trim()) {
            navigate(`/track/${refId.trim()}`);
        }
    };

    const handleStatusUpdate = async (newStatus) => {
        setActionLoading(true);
        setActionFeedback(null);
        try {
            const payload = {
                status: newStatus,
                location: newStatus === 'DEPARTED' ? booking.origin : booking.destination,
                flight_info: newStatus === 'DEPARTED' ? 'FL-TEST-123' : undefined
            };

            await api.patch(`/bookings/${booking._id}/status`, payload);

            // Refresh data
            await fetchBooking(booking.ref_id);
            setActionFeedback({ type: 'success', message: `${newStatus} update successful` });

        } catch (err) {
            setActionFeedback({ type: 'error', message: err.response?.data?.error || 'Update failed' });
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            {/* Search Bar */}
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <form onSubmit={handleSearch} className="flex gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            value={refId}
                            onChange={(e) => setRefId(e.target.value.toUpperCase())}
                            placeholder="Enter Booking Reference (e.g., 34D2A...)"
                            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent uppercase font-mono"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-3 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition-colors disabled:opacity-70"
                    >
                        {loading ? 'Tracking...' : 'Track'}
                    </button>
                </form>
                {error && <p className="mt-3 text-red-600 font-medium flex items-center gap-2"><AlertTriangle className="w-4 h-4" />{error}</p>}
            </div>

            {booking && (
                <>
                    {/* Header Card */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                        <div className="bg-gray-900 px-6 py-4 flex justify-between items-center text-white">
                            <div>
                                <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">Reference ID</p>
                                <h1 className="text-2xl font-mono font-bold tracking-wide">{booking.ref_id}</h1>
                            </div>
                            <div className="px-3 py-1 bg-white/10 rounded border border-white/20">
                                <span className="font-semibold tracking-wide">{booking.status}</span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-gray-100">
                            <div className="p-6">
                                <div className="flex items-center gap-3 mb-1">
                                    <div className="p-2 bg-blue-50 rounded text-blue-600"><Plane className="w-5 h-5" /></div>
                                    <span className="text-sm font-medium text-gray-500">Route</span>
                                </div>
                                <div className="flex items-center gap-2 text-xl font-bold text-gray-900 pl-11">
                                    <span>{booking.origin}</span>
                                    <ChevronRight className="w-5 h-5 text-gray-400" />
                                    <span>{booking.destination}</span>
                                </div>
                            </div>

                            <div className="p-6">
                                <div className="flex items-center gap-3 mb-1">
                                    <div className="p-2 bg-purple-50 rounded text-purple-600"><Box className="w-5 h-5" /></div>
                                    <span className="text-sm font-medium text-gray-500">Cargo Details</span>
                                </div>
                                <div className="pl-11">
                                    <p className="font-semibold text-gray-900">{booking.pieces} Pieces</p>
                                    <p className="text-sm text-gray-500">{booking.weight_kg} kg Total</p>
                                </div>
                            </div>

                            <div className="p-6 flex flex-col justify-center gap-2">
                                <p className="text-xs text-center text-gray-400 uppercase font-semibold">Simulate Actions</p>
                                <div className="flex gap-2">
                                    {booking.status === 'BOOKED' && (
                                        <button
                                            onClick={() => handleStatusUpdate('DEPARTED')}
                                            disabled={actionLoading}
                                            className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded transition"
                                        >
                                            Depart
                                        </button>
                                    )}
                                    {booking.status === 'DEPARTED' && (
                                        <button
                                            onClick={() => handleStatusUpdate('ARRIVED')}
                                            disabled={actionLoading}
                                            className="flex-1 py-2 px-3 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded transition"
                                        >
                                            Arrive
                                        </button>
                                    )}
                                    {['ARRIVED', 'DELIVERED'].includes(booking.status) && (
                                        <div className="flex-1 text-center py-2 text-sm text-gray-500 font-medium bg-gray-50 rounded cursor-not-allowed">
                                            Completed
                                        </div>
                                    )}
                                </div>
                                {actionFeedback && (
                                    <div className={clsx("text-xs text-center p-1 rounded", actionFeedback.type === 'error' ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600")}>
                                        {actionFeedback.message}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Timeline */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
                        <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-gray-500" />
                            Shipment History
                        </h3>
                        <div className="relative border-l-2 border-gray-200 ml-3 space-y-10 pl-8 pb-4">
                            {booking.timeline.slice().reverse().map((event, idx) => (
                                <div key={idx} className="relative">
                                    <span className={clsx(
                                        "absolute -left-[39px] flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white",
                                        idx === 0 ? "bg-blue-600" : "bg-gray-300"
                                    )}>
                                        {idx === 0 && <span className="h-2 w-2 rounded-full bg-white" />}
                                    </span>
                                    <div>
                                        <p className="text-sm text-gray-500 mb-1">
                                            {new Date(event.timestamp).toLocaleString(undefined, {
                                                dateStyle: 'medium',
                                                timeStyle: 'short'
                                            })}
                                        </p>
                                        <h4 className="text-base font-semibold text-gray-900">{event.event_type}</h4>
                                        <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                                            <MapPin className="w-4 h-4 text-gray-400" />
                                            <span>{event.location}</span>
                                            {event.flight_info && (
                                                <>
                                                    <span className="text-gray-300">•</span>
                                                    <span>Flight: {event.flight_info}</span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default TrackCargo;
