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

    useEffect(() => {
        fetchCourts();
    }, [filters]);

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

    const handleReserveSlotClick = (courtId, slotId, courtName, slot) => {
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
            
            // Refresh courts data to show updated availability
            fetchCourts();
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
                    return (
                        <button
                            key={slotId}
                            className="slot-tag available clickable"
                            onClick={() => handleReserveSlotClick(courtId, slotId, courtName, slot)}
                            disabled={reserving === `${courtId}-${slotId}`}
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
                                    return (
                                        <button
                                            key={slotId}
                                            className="slot-tag available clickable"
                                            onClick={() => handleReserveSlotClick(courtId, slotId, courtName, slot)}
                                            disabled={reserving === `${courtId}-${slotId}`}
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

            <header className="pd-topbar">
                <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
                    <List size={22} weight="bold" />
                </button>
                <div className="pd-topbar-right">
                    <div className="notification-container" ref={notificationRef}>
                        <button className="notification-bell" aria-label="Notifications" onClick={() => setIsDropdownOpen((s) => !s)}>
                            <Bell size={20} />
                            {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
                        </button>
                        {isDropdownOpen && (
                            <div className="notification-dropdown">
                                <div className="dropdown-header">
                                    <h3>Notifications</h3>
                                    {unreadCount > 0 && <button className="mark-all-read" onClick={handleMarkAllAsRead}>Mark all read</button>}
                                </div>
                                <div className="dropdown-body">
                                    {notifications.length > 0 ? (
                                        notifications.map((notif) => (
                                            <div key={notif._id} className={`notification-item ${notif.read ? "read" : "unread"}`} onClick={() => handleNotificationClick(notif)}>
                                                <p className="notification-title">{notif.title}</p>
                                                <p className="notification-message">{notif.message}</p>
                                                <span className="notification-time">{new Date(notif.createdAt).toLocaleString()}</span>
                                            </div>
                                        ))
                                    ) : (<p className="no-notifications">No notifications yet.</p>)}
                                </div>
                            </div>
                        )}
                    </div>
                    {canHaveWallet && (
                        <button className="wallet-display" onClick={() => setIsWalletModalOpen(true)}>
                            <Wallet size={18} weight="duotone" />
                            <span>{balance !== null ? `EGP ${balance.toFixed(2)}` : "Loading..."}</span>
                        </button>
                    )}
                    <div style={{ position: 'relative' }}>
                        <button className="pd-avatar" aria-label="Open profile menu" ref={avatarRef} onClick={() => setIsProfileMenuOpen((p) => !p)}>
                            <Users size={20} weight="duotone" />
                        </button>
                        {isProfileMenuOpen && (
                            <div className="pd-profile-menu" ref={profileMenuRef}>
                                <div className="pd-menu-user-info"><strong>Student</strong></div>
                                <button className="pd-logout-btn" onClick={() => { localStorage.clear(); navigate('/login'); }}>Log Out</button>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            <main className="pd-main">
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
                                    {renderSlots(court.courtId, court.courtName, court.availableSlots)}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="no-data-message">No courts found matching the criteria.</p>
            )}

            {/* Confirmation Modal */}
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

            {/* Success Modal */}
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

            {/* Error Modal */}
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

            {/* Access Denied Modal */}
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
            {/* Wallet Modal */}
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
