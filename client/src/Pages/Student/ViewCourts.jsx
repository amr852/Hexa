import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import './ViewCourts.css';

export default function ViewCourts() {
    const [courtsData, setCourtsData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ sport: '', date: '', campus: '' });
    const [reserving, setReserving] = useState(null); // Track which slot is being reserved
    const navigate = useNavigate();
    const token = localStorage.getItem("token");

    const fetchCourts = async () => {
        setLoading(true);
        try {
            const query = new URLSearchParams(
                Object.fromEntries(Object.entries(filters).filter(([_, v]) => v !== ''))
            ).toString();
            const res = await axios.get(`/api/student/courts/availability?${query}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setCourtsData(res.data.courts || []);
        } catch (err) {
            console.error("Error fetching courts:", err.response?.data || err.message);
            if (err.response?.status === 403 || err.response?.status === 401) {
                alert("Access Denied: Student role required or session expired.");
                navigate('/login');
            }
            setCourtsData([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCourts();
    }, [filters]);

    const handleChange = (e) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleReserveSlot = async (courtId, slotId) => {
        console.log('📤 Sending reservation request:');
        console.log('   CourtId:', courtId);
        console.log('   SlotId:', slotId);
        console.log('   SlotId type:', typeof slotId);
        
        if (!window.confirm("Are you sure you want to reserve this slot?")) {
            return;
        }

        setReserving(`${courtId}-${slotId}`);
        try {
            const res = await axios.post(
                `/api/student/courts/${courtId}/slots/${slotId}/reserve`,
                {},
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );
            
            alert(`Success! ${res.data.message}\nStudent: ${res.data.student}\nGUC ID: ${res.data.gucID}\nCourt: ${res.data.courtName}\nDate: ${new Date(res.data.slot.date).toLocaleDateString()}\nTime: ${res.data.slot.startTime} - ${res.data.slot.endTime}`);
            
            // Refresh courts data to show updated availability
            fetchCourts();
        } catch (err) {
            console.error("Error reserving slot:", err.response?.data || err.message);
            alert(err.response?.data?.message || "Failed to reserve slot. Please try again.");
        } finally {
            setReserving(null);
        }
    };

    const renderSlots = (courtId, availableSlots) => {
        if (Array.isArray(availableSlots)) {
            return availableSlots.length > 0 
                ? availableSlots.map(slot => {
                    // Debug: log the slot data
                    console.log('Slot data:', slot);
                    return (
                        <button
                            key={slot.slotId || slot._id}
                            className="slot-tag available clickable"
                            onClick={() => handleReserveSlot(courtId, slot.slotId || slot._id)}
                            disabled={reserving === `${courtId}-${slot.slotId || slot._id}`}
                        >
                            {reserving === `${courtId}-${slot.slotId || slot._id}` 
                                ? "Reserving..." 
                                : `${slot.startTime} - ${slot.endTime}`
                            }
                        </button>
                    );
                })
                : <span className="slot-tag booked">Fully Booked on this date.</span>;
        } else if (typeof availableSlots === 'object' && availableSlots !== null) {
            const dates = Object.keys(availableSlots).sort();
            return dates.length > 0 
                ? dates.map(dateStr => (
                    <div key={dateStr} className="date-slot-group">
                        <strong className="date-label">{dateStr}</strong>
                        {availableSlots[dateStr].available.length > 0 
                            ? availableSlots[dateStr].available.map(slot => (
                                <button
                                    key={slot.slotId || slot._id}
                                    className="slot-tag available clickable"
                                    onClick={() => handleReserveSlot(courtId, slot.slotId || slot._id)}
                                    disabled={reserving === `${courtId}-${slot.slotId || slot._id}`}
                                >
                                    {reserving === `${courtId}-${slot.slotId || slot._id}` 
                                        ? "Reserving..." 
                                        : `${slot.startTime} - ${slot.endTime}`
                                    }
                                </button>
                            ))
                            : <span className="slot-tag no-slots">No slots available.</span>
                        }
                    </div>
                ))
                : <p className="no-data-message">No upcoming court availability found.</p>;
        }
        return <p className="loading-message">Loading availability...</p>;
    };

    return (
        <div className="view-courts-container">
            <button className="back-button" onClick={() => navigate(-1)}>
                ← Back
            </button>
            <h2 className="page-title">Sports Court Availability 🏀🎾⚽</h2>

            <div className="filters-section">
                <select name="sport" value={filters.sport} onChange={handleChange} className="filter-select">
                    <option value="">Filter by Sport (All)</option>
                    <option value="basketball">Basketball</option>
                    <option value="tennis">Tennis</option>
                    <option value="football">Football</option>
                </select>

                <select name="campus" value={filters.campus} onChange={handleChange} className="filter-select">
                    <option value="">Filter by Campus (All)</option>
                    <option value="GUC Cairo">GUC Cairo</option>
                    <option value="GUC Berlin">GUC Berlin</option>
                </select>

                <input 
                    type="date" 
                    name="date" 
                    value={filters.date} 
                    onChange={handleChange} 
                    className="filter-date" 
                />
            </div>

            {loading ? (
                <p className="loading-message">Loading availability data...</p>
            ) : courtsData.length > 0 ? (
                <div className="courts-grid">
                    {courtsData.map((court) => (
                        <div key={court.courtId} className="court-card">
                            <div className="court-card-header">
                                <h3 className="court-name">{court.courtName}</h3>
                                <span className="court-sport-badge">
                                    {court.sport.charAt(0).toUpperCase() + court.sport.slice(1)}
                                </span>
                            </div>
                            <div className="court-info">
                                <div className="court-detail">
                                    <span className="detail-label">Campus:</span>
                                    <span className="detail-value">{court.campus}</span>
                                </div>
                            </div>
                            <div className="court-slots">
                                <span className="slots-label">Available Slots (Click to Reserve):</span>
                                <div className="slots-container">
                                    {renderSlots(court.courtId, court.availableSlots)}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="no-data-message">No courts found matching the criteria.</p>
            )}
        </div>
    );
}
