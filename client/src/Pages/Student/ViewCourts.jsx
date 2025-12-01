import React, { useState, useEffect, useRef, useCallback } from "react";
import Sidebar from "../../components/Sidebar";
import WalletModal from "../../components/WalletModal";
import { List, Bell, Wallet, Users } from "phosphor-react";
import { createPortal } from "react-dom";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import './ViewCourts.css';
import '../Professor/ProfessorDashboard.css';

export default function ViewCourts() {
    const [courtsData, setCourtsData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ sport: '', date: '', campus: '' });
    const [reserving, setReserving] = useState(null);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [showErrorModal, setShowErrorModal] = useState(false);
    const [showAccessDeniedModal, setShowAccessDeniedModal] = useState(false);
    const [pendingReservation, setPendingReservation] = useState(null);
    const [successData, setSuccessData] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');
    
    // New state for My Reservations
    const [showMyReservations, setShowMyReservations] = useState(false);
    const [myReservations, setMyReservations] = useState(null);
    const [loadingReservations, setLoadingReservations] = useState(false);
    
    const navigate = useNavigate();
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user")) || {};
    
    // Layout State
    const [showSidebar, setShowSidebar] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [balance, setBalance] = useState(null);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    const profileMenuRef = useRef(null);
    const avatarRef = useRef(null);
    const notificationRef = useRef(null);

    const ALLOWED_ROLES_FOR_WALLET = ["student", "staff", "ta", "professor", "vendor"];
    const canHaveWallet = user && ALLOWED_ROLES_FOR_WALLET.includes(user.role);

    const fetchBalance = useCallback(async () => {
        if (!canHaveWallet || !token) return;
        try {
            const { data } = await axios.get("http://localhost:3000/api/wallet", { headers: { Authorization: `Bearer ${token}` } });
            setBalance(data.balance);
        } catch (err) {
            console.error("Failed to fetch wallet balance:", err);
            setBalance(0);
        }
    }, [token, canHaveWallet]);

    useEffect(() => {
        if (token) {
            fetchBalance();
        }
    }, [fetchBalance, token]);

    const fetchNotifications = useCallback(async () => {
        if (!token) return;
        try {
            const res = await axios.get("http://localhost:3000/api/notifications", { headers: { Authorization: `Bearer ${token}` } });
            setNotifications(res.data.notifications || []);
            setUnreadCount(res.data.unreadCount || 0);
        } catch (err) {
            console.error("Failed to fetch notifications:", err);
        }
    }, [token]);

    const handleNotificationClick = async (notification) => {
        if (notification.data?.link) navigate(notification.data.link);
        if (!notification.read) {
            try {
                await axios.put(`http://localhost:3000/api/notifications/${notification._id}/read`, {}, { headers: { Authorization: `Bearer ${token}` } });
                fetchNotifications();
            } catch (err) { console.error("Failed to mark notification read:", err); }
        }
        setIsDropdownOpen(false);
    };

    const handleMarkAllAsRead = async () => {
        try {
            await axios.put("http://localhost:3000/api/notifications/read-all", {}, { headers: { Authorization: `Bearer ${token}` } });
            fetchNotifications();
        } catch (err) { console.error("Failed to mark all read:", err); }
    };

    useEffect(() => {
        if (token) {
            fetchNotifications();
            const interval = setInterval(fetchNotifications, 60000);
            return () => clearInterval(interval);
        }
    }, [fetchNotifications, token]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (profileMenuRef.current && !profileMenuRef.current.contains(event.target) && avatarRef.current && !avatarRef.current.contains(event.target)) {
                setIsProfileMenuOpen(false);
            }
            if (notificationRef.current && !notificationRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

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
                setShowAccessDeniedModal(true);
            }
            setCourtsData([]);
        } finally {
            setLoading(false);
        }
    };

    // Fetch My Reservations
    const fetchMyReservations = async () => {
        setLoadingReservations(true);
        try {
            const res = await axios.get('/api/student/courts/my-reservations', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setMyReservations(res.data);
        } catch (err) {
            console.error("Error fetching reservations:", err.response?.data || err.message);
            setErrorMessage(err.response?.data?.message || "Failed to load reservations");
            setShowErrorModal(true);
        } finally {
            setLoadingReservations(false);
        }
    };

    const toggleMyReservations = () => {
        if (!showMyReservations) {
            fetchMyReservations();
        }
        setShowMyReservations(!showMyReservations);
    };

    useEffect(() => {
        if (!showMyReservations) {
            fetchCourts();
        }
    }, [filters, showMyReservations]);

    // Lock body scroll when modals are open
    useEffect(() => {
        if (showConfirmModal || showSuccessModal || showErrorModal || showAccessDeniedModal || isProfileMenuOpen || isDropdownOpen || isWalletModalOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "auto";
        }
        return () => {
            document.body.style.overflow = "auto";
        };
    }, [showConfirmModal, showSuccessModal, showErrorModal, showAccessDeniedModal, isProfileMenuOpen, isDropdownOpen, isWalletModalOpen]);

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("userRole");
        navigate("/login");
    };

    const handleChange = (e) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    // Helper function to check if a slot is in the past
    // Checks both date AND time to determine if slot has passed
    const isSlotInPast = (slot) => {
        if (!slot.date || !slot.endTime) {
            console.warn('Slot missing date or endTime field:', slot);
            return false;
        }
        
        const now = new Date();
        
        // Parse the slot date and end time
        const slotDate = new Date(slot.date);
        const [hours, minutes] = slot.endTime.split(':').map(Number);
        
        // Create a complete datetime for when the slot ends
        const slotEndDateTime = new Date(
            slotDate.getFullYear(),
            slotDate.getMonth(),
            slotDate.getDate(),
            hours,
            minutes,
            0,
            0
        );
        
        const isPast = slotEndDateTime < now;
        
        console.log('🔍 Checking slot:', {
            slotDate: slot.date,
            endTime: slot.endTime,
            slotEndDateTime: slotEndDateTime.toISOString(),
            now: now.toISOString(),
            isPast
        });
        
        return isPast;
    };

    const handleReserveSlotClick = (courtId, slotId, courtName, slot) => {
        // Don't allow reserving past slots
        if (isSlotInPast(slot)) {
            return;
        }
        setPendingReservation({ courtId, slotId, courtName, slot });
        setShowConfirmModal(true);
    };

    const confirmReservation = async () => {
        if (!pendingReservation) return;

        const { courtId, slotId } = pendingReservation;
        
        console.log('📤 Sending reservation request:');
        console.log('   CourtId:', courtId);
        console.log('   SlotId:', slotId);
        console.log('   SlotId type:', typeof slotId);

        setShowConfirmModal(false);
        setReserving(`${courtId}-${slotId}`);
        
        try {
            const res = await axios.post(
                `/api/student/courts/${courtId}/slots/${slotId}/reserve`,
                {},
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );
            
            setSuccessData(res.data);
            setShowSuccessModal(true);
            
            // Refresh data
            if (showMyReservations) {
                fetchMyReservations();
            } else {
                fetchCourts();
            }
        } catch (err) {
            console.error("Error reserving slot:", err.response?.data || err.message);
            setErrorMessage(err.response?.data?.message || "Failed to reserve slot. Please try again.");
            setShowErrorModal(true);
        } finally {
            setReserving(null);
            setPendingReservation(null);
        }
    };

    const cancelReservation = () => {
        setShowConfirmModal(false);
        setPendingReservation(null);
    };

    const closeSuccessModal = () => {
        setShowSuccessModal(false);
        setSuccessData(null);
    };

    const closeErrorModal = () => {
        setShowErrorModal(false);
        setErrorMessage('');
    };

    const handleAccessDeniedClose = () => {
        setShowAccessDeniedModal(false);
        navigate('/login');
    };

    const renderSlots = (courtId, courtName, availableSlots) => {
        if (Array.isArray(availableSlots)) {
            return availableSlots.length > 0 
                ? availableSlots.map(slot => {
                    const slotId = slot.slotId || slot._id;
                    const isPast = isSlotInPast(slot);
                    return (
                        <button
                            key={slotId}
                            className={`slot-tag ${isPast ? 'past' : 'available clickable'}`}
                            onClick={() => handleReserveSlotClick(courtId, slotId, courtName, slot)}
                            disabled={isPast || reserving === `${courtId}-${slotId}`}
                            style={isPast ? { cursor: 'not-allowed', opacity: 0.5 } : {}}
                        >
                            {reserving === `${courtId}-${slotId}` 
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
                        <div className="slots-container">
                            {availableSlots[dateStr].available.length > 0 
                                ? availableSlots[dateStr].available.map(slot => {
                                    const slotId = slot.slotId || slot._id;
                                    // Ensure slot has date field for isSlotInPast check
                                    const slotWithDate = { ...slot, date: slot.date || dateStr };
                                    const isPast = isSlotInPast(slotWithDate);
                                    return (
                                        <button
                                            key={slotId}
                                            className={`slot-tag ${isPast ? 'past' : 'available clickable'}`}
                                            onClick={() => handleReserveSlotClick(courtId, slotId, courtName, slotWithDate)}
                                            disabled={isPast || reserving === `${courtId}-${slotId}`}
                                            style={isPast ? { cursor: 'not-allowed', opacity: 0.5 } : {}}
                                        >
                                            {reserving === `${courtId}-${slotId}` 
                                                ? "Reserving..." 
                                                : `${slot.startTime} - ${slot.endTime}`
                                            }
                                        </button>
                                    );
                                })
                                : <span className="slot-tag no-slots">No slots available.</span>
                            }
                        </div>
                    </div>
                ))
                : <p className="no-data-message">No upcoming court availability found.</p>;
        }
        return <p className="loading-message">Loading availability...</p>;
    };

    return (
        <div className="pd-root">
            <Sidebar
                isOpen={showSidebar}
                onClose={() => setShowSidebar(false)}
                role={user?.role || "student"}
            />

            <main className="pd-main">
                <div className="view-courts-container">
                    <div className="header-actions">
                        <button className="back-button" onClick={() => navigate(-1)}>
                            ← Back
                        </button>
                        <button 
                            className="my-reservations-button" 
                            onClick={toggleMyReservations}
                        >
                            {showMyReservations ? 'View Courts' : 'My Reservations'}
                        </button>
                    </div>

                    <h2 className="page-title">
                        {showMyReservations ? 'My Court Reservations' : 'Sports Court Availability'}
                    </h2>

                    {!showMyReservations ? (
                        <>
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
                                                    {renderSlots(court.courtId, court.courtName, court.availableSlots)}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="no-data-message">No courts found matching the criteria.</p>
                            )}
                        </>
                    ) : (
                        <>
                            {loadingReservations ? (
                                <p className="loading-message">Loading your reservations...</p>
                            ) : myReservations ? (
                                <>
                                    {myReservations.upcomingReservations.length > 0 && (
                                        <div className="reservations-section">
                                            <h3 className="section-title">Upcoming Reservations ({myReservations.upcomingCount})</h3>
                                            <div className="courts-grid">
                                                {myReservations.upcomingReservations.map((reservation) => (
                                                    <div key={reservation.reservationId} className="reservation-card upcoming">
                                                        <div className="court-card-header">
                                                            <h3 className="court-name">{reservation.courtName}</h3>
                                                            <span className="court-sport-badge">
                                                                {reservation.sport.charAt(0).toUpperCase() + reservation.sport.slice(1)}
                                                            </span>
                                                        </div>
                                                        <div className="reservation-details-card">
                                                            <div className="detail-row-card">
                                                                <span className="detail-label">📅 Date:</span>
                                                                <span className="detail-value">
                                                                    {new Date(reservation.date).toLocaleDateString('en-US', {
                                                                        weekday: 'long',
                                                                        year: 'numeric',
                                                                        month: 'long',
                                                                        day: 'numeric'
                                                                    })}
                                                                </span>
                                                            </div>
                                                            <div className="detail-row-card">
                                                                <span className="detail-label">🕐 Time:</span>
                                                                <span className="detail-value">{reservation.startTime} - {reservation.endTime}</span>
                                                            </div>
                                                            <div className="detail-row-card">
                                                                <span className="detail-label">📍 Campus:</span>
                                                                <span className="detail-value">{reservation.campus}</span>
                                                            </div>
                                                            {reservation.building && (
                                                                <div className="detail-row-card">
                                                                    <span className="detail-label">🏢 Building:</span>
                                                                    <span className="detail-value">{reservation.building}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {myReservations.pastReservations.length > 0 && (
                                        <div className="reservations-section">
                                            <h3 className="section-title">📜 Past Reservations ({myReservations.pastCount})</h3>
                                            <div className="courts-grid">
                                                {myReservations.pastReservations.map((reservation) => (
                                                    <div key={reservation.reservationId} className="reservation-card past">
                                                        <div className="court-card-header">
                                                            <h3 className="court-name">{reservation.courtName}</h3>
                                                            <span className="court-sport-badge past-badge">
                                                                {reservation.sport.charAt(0).toUpperCase() + reservation.sport.slice(1)}
                                                            </span>
                                                        </div>
                                                        <div className="reservation-details-card">
                                                            <div className="detail-row-card">
                                                                <span className="detail-label">📅 Date:</span>
                                                                <span className="detail-value">
                                                                    {new Date(reservation.date).toLocaleDateString('en-US', {
                                                                        weekday: 'long',
                                                                        year: 'numeric',
                                                                        month: 'long',
                                                                        day: 'numeric'
                                                                    })}
                                                                </span>
                                                            </div>
                                                            <div className="detail-row-card">
                                                                <span className="detail-label">🕐 Time:</span>
                                                                <span className="detail-value">{reservation.startTime} - {reservation.endTime}</span>
                                                            </div>
                                                            <div className="detail-row-card">
                                                                <span className="detail-label">📍 Campus:</span>
                                                                <span className="detail-value">{reservation.campus}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {myReservations.totalReservations === 0 && (
                                        <p className="no-data-message">
                                            You haven't made any court reservations yet. Browse available courts to make your first reservation! 🎾
                                        </p>
                                    )}
                                </>
                            ) : (
                                <p className="no-data-message">Unable to load reservations.</p>
                            )}
                        </>
                    )}

                    {/* Modals */}
                    {showConfirmModal && pendingReservation && createPortal(
                        <div className="modal-overlay" onClick={cancelReservation}>
                            <div className="modal-container" onClick={(e) => e.stopPropagation()}>
                                <div className="modal-header">
                                    <h3>Confirm Reservation</h3>
                                </div>
                                <div className="modal-body">
                                    <p>Are you sure you want to reserve this slot?</p>
                                    <div className="reservation-details">
                                        <div className="detail-row">
                                            <span className="detail-key">Court:</span>
                                            <span className="detail-val">{pendingReservation.courtName}</span>
                                        </div>
                                        {pendingReservation.slot && (
                                            <>
                                                <div className="detail-row">
                                                    <span className="detail-key">Time:</span>
                                                    <span className="detail-val">
                                                        {pendingReservation.slot.startTime} - {pendingReservation.slot.endTime}
                                                    </span>
                                                </div>
                                                {pendingReservation.slot.date && (
                                                    <div className="detail-row">
                                                        <span className="detail-key">Date:</span>
                                                        <span className="detail-val">
                                                            {new Date(pendingReservation.slot.date).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button className="modal-btn cancel" onClick={cancelReservation}>
                                        Cancel
                                    </button>
                                    <button className="modal-btn confirm" onClick={confirmReservation}>
                                        Confirm Reservation
                                    </button>
                                </div>
                            </div>
                        </div>,
                        document.body
                    )}

                    {showSuccessModal && successData && createPortal(
                        <div className="modal-overlay" onClick={closeSuccessModal}>
                            <div className="modal-container success" onClick={(e) => e.stopPropagation()}>
                                <div className="modal-header">
                                    <div className="success-icon">✓</div>
                                    <h3>Reservation Confirmed!</h3>
                                </div>
                                <div className="modal-body">
                                    <p className="success-message">{successData.message}</p>
                                    <div className="reservation-details">
                                        <div className="detail-row">
                                            <span className="detail-key">Student:</span>
                                            <span className="detail-val">{successData.student}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="detail-key">GUC ID:</span>
                                            <span className="detail-val">{successData.gucID}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="detail-key">Court:</span>
                                            <span className="detail-val">{successData.courtName}</span>
                                        </div>
                                        {successData.slot && (
                                            <>
                                                <div className="detail-row">
                                                    <span className="detail-key">Date:</span>
                                                    <span className="detail-val">
                                                        {new Date(successData.slot.date).toLocaleDateString()}
                                                    </span>
                                                </div>
                                                <div className="detail-row">
                                                    <span className="detail-key">Time:</span>
                                                    <span className="detail-val">
                                                        {successData.slot.startTime} - {successData.slot.endTime}
                                                    </span>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button className="modal-btn confirm" onClick={closeSuccessModal}>
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>,
                        document.body
                    )}

                    {showErrorModal && createPortal(
                        <div className="modal-overlay" onClick={closeErrorModal}>
                            <div className="modal-container error" onClick={(e) => e.stopPropagation()}>
                                <div className="modal-header">
                                    <div className="error-icon">✕</div>
                                    <h3>Reservation Failed</h3>
                                </div>
                                <div className="modal-body">
                                    <p className="error-message">{errorMessage}</p>
                                </div>
                                <div className="modal-footer">
                                    <button className="modal-btn confirm" onClick={closeErrorModal}>
                                        OK
                                    </button>
                                </div>
                            </div>
                        </div>,
                        document.body
                    )}

                    {showAccessDeniedModal && createPortal(
                        <div className="modal-overlay" onClick={handleAccessDeniedClose}>
                            <div className="modal-container error" onClick={(e) => e.stopPropagation()}>
                                <div className="modal-header">
                                    <div className="error-icon">⚠</div>
                                    <h3>Access Denied</h3>
                                </div>
                                <div className="modal-body">
                                    <p className="error-message">
                                        Student role required or your session has expired. Please log in again.
                                    </p>
                                </div>
                                <div className="modal-footer">
                                    <button className="modal-btn confirm" onClick={handleAccessDeniedClose}>
                                        Go to Login
                                    </button>
                                </div>
                            </div>
                        </div>,
                        document.body
                    )}

                    {canHaveWallet && (
                        <WalletModal
                            isOpen={isWalletModalOpen}
                            onClose={() => setIsWalletModalOpen(false)}
                            onWalletUpdate={() => fetchBalance()}
                        />
                    )}
                </div>
            </main>
        </div>
    );
}