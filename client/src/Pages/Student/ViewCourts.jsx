// client/src/pages/Student/ViewCourts.jsx

import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

// Simple generic styling for now. Use your existing CSS classes where possible.
const containerStyle = { maxWidth: '1000px', margin: '40px auto', padding: '20px', backgroundColor: '#f9f9f9', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)' };
const filterStyle = { display: 'flex', gap: '15px', marginBottom: '25px', padding: '15px', border: '1px solid #ddd', borderRadius: '8px', backgroundColor: '#fff' };
const tableStyle = { width: '100%', borderCollapse: 'collapse', marginTop: '15px' };
const thStyle = { padding: '12px', border: '1px solid #ccc', backgroundColor: '#005a9c', color: 'white' };
const tdStyle = { padding: '10px', border: '1px solid #ddd', textAlign: 'center' };
const h2Style = { color: '#004070', textAlign: 'center', marginBottom: '30px' };

export default function ViewCourts() {
    const [courtsData, setCourtsData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ sport: '', date: '', campus: '' });
    const navigate = useNavigate();
    const token = localStorage.getItem("token");

    const fetchCourts = async () => {
        setLoading(true);
        try {
            // Build query parameters from filters state
            const query = new URLSearchParams(filters).toString();
            
            // Your backend route: /api/student/courts/availability
            const res = await axios.get(`/api/student/courts/availability?${query}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            // Assuming the backend returns the 'courts' array directly
            setCourtsData(res.data.courts || []);
        } catch (err) {
            console.error("Error fetching courts:", err.response?.data || err.message);
            // Handle error (e.g., redirect if unauthorized)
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
    }, [filters]); // Refetch whenever filters change

    const handleChange = (e) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const renderSlots = (availableSlots) => {
        // Since the backend returns a complex structure, we assume we either get an array (if date is set)
        // or an object grouped by date (if date is NOT set). We display only available slots.

        if (Array.isArray(availableSlots)) {
            // Case 1: Filtered by a specific date, returns a flat array of available slots
            return availableSlots.length > 0 
                ? availableSlots.map(slot => (
                    <span key={slot.slotId} style={{ display: 'inline-block', margin: '5px', padding: '5px 10px', backgroundColor: '#d4edda', color: '#155724', borderRadius: '4px' }}>
                        {slot.startTime} - {slot.endTime}
                    </span>
                ))
                : <span style={{ color: 'red' }}>Fully Booked on this date.</span>;
        } else if (typeof availableSlots === 'object' && availableSlots !== null) {
            // Case 2: No specific date filter, returns slots grouped by date
            const dates = Object.keys(availableSlots).sort();
            return dates.length > 0 
                ? dates.map(dateStr => (
                    <div key={dateStr} style={{ borderBottom: '1px dashed #eee', padding: '5px 0' }}>
                        <strong style={{ display: 'block', margin: '5px 0', color: '#005a9c' }}>{dateStr}</strong>
                        {availableSlots[dateStr].available.length > 0 
                            ? availableSlots[dateStr].available.map(slot => (
                                <span key={slot.slotId} style={{ display: 'inline-block', margin: '5px', padding: '5px 10px', backgroundColor: '#e9f7ef', color: '#006400', borderRadius: '4px', fontSize: '0.85rem' }}>
                                    {slot.startTime} - {slot.endTime}
                                </span>
                            ))
                            : <span style={{ color: '#888', fontSize: '0.85rem' }}>No slots available.</span>
                        }
                    </div>
                ))
                : <p>No upcoming court availability found.</p>;
        }
        return <p>Loading availability...</p>;
    };

    return (
        <div style={containerStyle}>
            <h2 style={h2Style}>Sports Court Availability 🏀🎾⚽</h2>

            <div style={filterStyle}>
                <select name="sport" value={filters.sport} onChange={handleChange} style={{ padding: '10px', flex: 1 }}>
                    <option value="">Filter by Sport (All)</option>
                    <option value="basketball">Basketball</option>
                    <option value="tennis">Tennis</option>
                    <option value="football">Football</option>
                </select>

                <select name="campus" value={filters.campus} onChange={handleChange} style={{ padding: '10px', flex: 1 }}>
                    <option value="">Filter by Campus (All)</option>
                    <option value="GUC Cairo">GUC Cairo</option>
                    <option value="GUC Berlin">GUC Berlin</option>
                </select>

                <input type="date" name="date" value={filters.date} onChange={handleChange} style={{ padding: '10px', flex: 1 }} />
            </div>

            {loading ? (
                <p style={{ textAlign: 'center' }}>Loading availability data...</p>
            ) : courtsData.length > 0 ? (
                <table style={tableStyle}>
                    <thead>
                        <tr>
                            <th style={thStyle}>Court Name</th>
                            <th style={thStyle}>Sport</th>
                            <th style={thStyle}>Campus</th>
                            <th style={thStyle}>Available Slots (Date/Time)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {courtsData.map((court) => (
                            <tr key={court.courtId}>
                                <td style={tdStyle}>{court.courtName}</td>
                                <td style={tdStyle}>{court.sport.charAt(0).toUpperCase() + court.sport.slice(1)}</td>
                                <td style={tdStyle}>{court.campus}</td>
                                <td style={{ ...tdStyle, textAlign: 'left' }}>
                                    {renderSlots(court.availableSlots)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p style={{ textAlign: 'center', color: 'gray' }}>No courts found matching the criteria.</p>
            )}
        </div>
    );
}