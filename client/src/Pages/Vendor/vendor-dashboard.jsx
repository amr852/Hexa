import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import {
  List,
  Storefront,
  PaperPlaneTilt,
  CheckSquare,
  Upload,
  ListChecks,
  Handshake,
  IdentificationCard,
  Wallet,
  Bell,
  Users,
  DownloadSimple,
  Info,
  X,
  Sparkle,
  ForkKnife,
  CookingPot,
  Clock,
  Trash,
  XCircle,
  Package,
} from "phosphor-react";
import logo from "../../assets/logo.png";
import "./vendor-dashboard.css"; // Will be updated to match student dashboard styles
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/ConfirmModal";
import WalletModal from "../../components/WalletModal";

function VendorDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  // --- State from original component ---
  const [activeView, setActiveView] = useState("dashboard");

  useEffect(() => {
    if (location.state?.initialView) {
      setActiveView(location.state.initialView);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const [bazaars, setBazaars] = useState([]);
  const [accepted, setAccepted] = useState([]);
  const [uploads, setUploads] = useState({
    profileDocuments: [],
    applicationUploads: [],
  });
  const [requests, setRequests] = useState([]);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [loyaltyProgramStatus, setLoyaltyProgramStatus] = useState(null);
  const [cancellingLoyaltyProgram, setCancellingLoyaltyProgram] = useState(false);
  const [activeOrdersCount, setActiveOrdersCount] = useState(0);

  const [bazaarForm, setBazaarForm] = useState({
    payingId: null,
    bazaarId: "",
    attendees: [{ name: "", email: "", idImage: null }],
    boothSize: "",
  });

  const [boothForm, setBoothForm] = useState({
    location: "",
    attendees: [{ name: "", email: "", idImage: null }],
    duration: "",
    boothSize: "",
  });

  const [loyaltyProgramForm, setLoyaltyProgramForm] = useState({
    discountRate: "",
    promoCode: "",
    termsAndConditions: "",
  });

  const [foodDeliveryApps, setFoodDeliveryApps] = useState([]);
// const [isFoodDeliveryModalOpen, setIsFoodDeliveryModalOpen] = useState(false); // Removed for page refactor
  const [foodDeliveryForm, setFoodDeliveryForm] = useState({
    boothId: "",
    menuItems: [], // Changed from menuUrl to array of items
    deliveryHours: "",
    contactNumber: "",
  });

  // --- State ported from StudentDashboard ---
  const [showSidebar, setShowSidebar] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false); // State for the new modal
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [reservedBooths, setReservedBooths] = useState([]);
  const [balance, setBalance] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // State for image modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false); // New state for cooldown
  // --- State for new ID viewer sidebar ---
  const [isIdSidebarOpen, setIsIdSidebarOpen] = useState(false);
  // Confirm modal state
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [termsModalContent, setTermsModalContent] = useState({ title: '', content: '' });


  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmTitle, setConfirmTitle] = useState('');
  const [confirmMessage, setConfirmMessage] = useState('');
  const [confirmCallback, setConfirmCallback] = useState(null);
  const [confirmType, setConfirmType] = useState('danger');
  const [confirmText, setConfirmText] = useState('Confirm');
  const [cancelText, setCancelText] = useState('Cancel');

  const openConfirmModal = (title, message, callback, type = 'danger', confirmText = 'Confirm', cancelText = 'Cancel') => {
    setConfirmTitle(title);
    setConfirmMessage(message);
    setConfirmCallback(() => callback);
    setConfirmType(type);
    setConfirmText(confirmText);
    setCancelText(cancelText);
    setShowConfirmModal(true);
  };

  const closeConfirmModal = () => {
    setShowConfirmModal(false);
    setConfirmCallback(null);
  };

  const handleConfirmModal = async () => {
    try {
      if (confirmCallback) await confirmCallback();
    } catch (err) {
      console.error('Error in confirmed action', err);
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      closeConfirmModal();
    }
  };
  const [appForIdViewer, setAppForIdViewer] = useState(null);
  const [currentResubmittingId, setCurrentResubmittingId] = useState(null);
  const [viewMenuApp, setViewMenuApp] = useState(null); // State for viewing menu items
  const [newMenuItem, setNewMenuItem] = useState({ name: "", description: "", price: "", imageFile: null });

  // --- Refs for click-away handlers ---
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);

  // --- User & Auth Info ---
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));
  const canHaveWallet = user && user.role === "vendor";

  // --- Sidebar Menu Configuration ---
  const vendorMenuConfig = [
    { label: "Dashboard", icon: Storefront, viewId: "dashboard" },
    { type: "divider" },
    { label: "Apply to Bazaar", icon: PaperPlaneTilt, viewId: "applyBazaar" },
    { label: "Apply for Booth", icon: PaperPlaneTilt, viewId: "applyBooth" },
    { type: "divider" },
    { label: "Upcoming Bazaars", icon: List, viewId: "viewUpcomingBazaars" },
    { label: "Upcoming Participations", icon: CheckSquare, viewId: "viewAccepted" },
    { label: "My Requests", icon: ListChecks, viewId: "viewRequests" },
    { label: "Loyalty Program", icon: Handshake, viewId: "loyaltyProgram" },
    { label: "Delivery Services", icon: Storefront, viewId: "foodDelivery" },
    { label: "Orders", icon: CookingPot, viewId: "liveOrders" },
    { label: "Income", icon: Wallet, viewId: "income" },
  ];

  const handleViewChange = (viewId) => {
    if (viewId === "liveOrders") {
        window.open("/vendor/orders", "_blank", "noopener,noreferrer");
        return;
    }
    if (viewId === "income") {
        navigate("/vendor/income");
        return;
    }

    // Set the new view and close the sidebar
    setActiveView(viewId);
    setShowSidebar(false);

    // ✅ Refetch data relevant to the new view
    switch (viewId) {
      case "dashboard":
        fetchBazaars();
        fetchRequests();
        fetchAccepted();
        fetchLoyaltyProgramStatus();
        fetchReservedBooths();
        fetchActiveOrders();
        break;
      case "viewUpcomingBazaars":
        fetchBazaars();
        fetchRequests(); // Needed for status overlay
        fetchAccepted(); // Needed for status overlay
        break;
      case "viewRequests": fetchRequests(); break;
      case "viewAccepted": fetchAccepted(); break;
      case "viewUploads": fetchUploads(); break;
      case "applyBooth": fetchReservedBooths(); break;
      case "loyaltyProgram": fetchLoyaltyProgramStatus(); break;
      case "foodDelivery": fetchFoodDeliveryStatus(); break;
      default: break; // No specific fetch needed for apply forms
    }
  };

  // -------------------------------
  // Fetch helpers
  // -------------------------------
  const fetchBazaars = async () => {
    try {
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const response = await fetch("/api/vendor/bazaars", { headers });

      // Check if the response is ok and has a JSON content type before parsing
      if (!response.ok) {
        // Try to get text for more detailed error, otherwise use status text
        const errorText = await response.text();
        throw new Error(errorText || response.statusText || "Failed to fetch bazaars");
      }

      const data = await response.json();
      setBazaars(data.bazaars || []);
    } catch (err) {
      // The error message will now be more descriptive
      console.error("Error fetching bazaars:", err);
      toast.error(`Could not fetch bazaars: ${err.message}`);
      setBazaars([]);
    }
  };

  const fetchRequests = async () => {
    try {
      const response = await fetch("/api/vendor/requests", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch requests");
      setRequests(data.applications || []);
    } catch (err) {
      console.error("Error fetching requests:", err.message);
      setRequests([]);
    }
  };

  const fetchAccepted = async () => {
    try {
      const response = await fetch("/api/vendor/accepted", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch accepted participations");
      setAccepted(data.participations || []);
    } catch (err) {
      console.error("Error fetching accepted participations:", err.message);
      setAccepted([]);
    }
  };

  const fetchUploads = async () => {
    try {
      const response = await fetch("/api/vendor/uploads", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch uploads");
      setUploads({
        profileDocuments: data.profileDocuments || [],
        applicationUploads: data.applicationUploads || [],
      });
    } catch (err) {
      console.error("Error fetching uploads:", err.message);
      setUploads({ profileDocuments: [], applicationUploads: [] });
    }
  };

  const fetchLoyaltyProgramStatus = async () => {
    try {
      const response = await fetch("/api/vendor/loyalty-program-status", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch loyalty program status");
      setLoyaltyProgramStatus(data.hasApplication ? data.application : null);
    } catch (err) {
      console.error("Error fetching loyalty program status:", err.message);
      setLoyaltyProgramStatus(null);
    }
  };

  const fetchReservedBooths = async () => {
    try {
      const response = await fetch("/api/events-office/booths/reserved-locations", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch reserved booths");
      setReservedBooths(data.reservedLocations || []);
    } catch (err) {
      console.error("Error fetching reserved booths:", err.message);
      toast.error("Could not load reserved booth data.");
    }
  };

  const fetchFoodDeliveryStatus = async () => {
    try {
      const response = await fetch("/api/food-delivery/status", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      setFoodDeliveryApps(data || []); 
    } catch (err) {
      console.error("Error fetching food delivery status:", err);
      setFoodDeliveryApps([]);
    }
  };

  const fetchActiveOrders = async () => {
    try {
      const response = await fetch("/api/orders/vendor", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch orders");
      
      const active = data.filter(order => order.status !== 'Delivered' && order.status !== 'Cancelled').length;
      setActiveOrdersCount(active);
    } catch (err) {
      console.error("Error fetching active orders:", err);
      setActiveOrdersCount(0);
    }
  };

  // --- Handlers from StudentDashboard ---
  const fetchBalance = useCallback(async () => {
    if (!canHaveWallet || !token) return;
    try {
      const { data } = await axios.get("http://localhost:3000/api/wallet", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setBalance(data.balance);
    } catch (error) {
      console.error("Failed to fetch wallet balance:", error);
      setBalance(0);
    }
  }, [token, canHaveWallet]);

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const res = await axios.get("http://localhost:3000/api/notifications", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  }, [token]);

  const handleNotificationClick = async (notification) => {
    if (notification.data?.link) navigate(notification.data.link);
    if (!notification.read) {
      try {
        await axios.put(
          `http://localhost:3000/api/notifications/${notification._id}/read`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        fetchNotifications();
      } catch (error) {
        console.error("Failed to mark notification read:", error);
      }
    }
    setIsDropdownOpen(false);
  };

  const handleMarkAllAsRead = async () => {
    try {
      await axios.put(
        "http://localhost:3000/api/notifications/read-all",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchNotifications();
    } catch (error) {
      console.error("Failed to mark all read:", error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    navigate("/login");
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchBazaars();
    fetchRequests();
    fetchAccepted();
    fetchUploads();
    fetchLoyaltyProgramStatus();
    fetchReservedBooths();
    fetchActiveOrders();
    fetchNotifications();
    if (canHaveWallet) fetchBalance();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [token, navigate, canHaveWallet]);

  useEffect(() => {
    const handleWalletUpdateEvent = () => fetchBalance();
    window.addEventListener("walletUpdate", handleWalletUpdateEvent);
    return () => window.removeEventListener("walletUpdate", handleWalletUpdateEvent);
  }, [fetchBalance]);

  // Effect to lock body scroll when terms modal is open
  useEffect(() => {
    document.body.style.overflow = showTermsModal ? 'hidden' : 'auto';
    return () => { document.body.style.overflow = 'auto'; };
  }, [showTermsModal]);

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
  }, [profileMenuRef, avatarRef, notificationRef]);

  // -------------------------------
  // Form helpers
  // -------------------------------
  const handleAttendeeChange = (form, setForm, idx, field, value) => {
    const attendees = [...form.attendees];
    if (field === 'idImage') {
      attendees[idx][field] = value; // value is the file object
    } else {
      attendees[idx][field] = value;
    }
    setForm({ ...form, attendees });
  };

  const addAttendee = (form, setForm) => {
    if (form.attendees.length < 5)
      setForm({
        ...form,
        attendees: [...form.attendees, { name: "", email: "", idImage: null }],
      });
  };

  const removeAttendee = (form, setForm, idx) => {
    const attendees = form.attendees.filter((_, i) => i !== idx);
    setForm({ ...form, attendees });
  };

  // -------------------------------
  // Submit Handlers
  // -------------------------------
  const handleBazaarSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return; // Prevent double submission


    // ✅ Frontend validation: Ensure all attendees have an ID image
    if (bazaarForm.attendees.some(att => !att.idImage)) {
      toast.error("Please upload an ID for every attendee.");
      return;
    }

    setIsSubmitting(true); // Start submission cooldown
    try {
      const formData = new FormData();
      formData.append("bazaarId", bazaarForm.bazaarId);
      formData.append("boothSize", bazaarForm.boothSize);

      // Append attendee data and files
      const attendeesData = bazaarForm.attendees.map(att => ({ name: att.name, email: att.email }));
      formData.append("attendees", JSON.stringify(attendeesData));
      bazaarForm.attendees.forEach((attendee) => {
        if (attendee.idImage) {
          formData.append("attendeeIdImages", attendee.idImage);
        }
      });

      const response = await fetch("/api/vendor/apply-bazaar", {
        method: "POST",
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to submit bazaar application");
      toast.success(data.message || "Bazaar application submitted!");
      setBazaarForm({ bazaarId: "", attendees: [{ name: "", email: "", idImage: null }], boothSize: "" });
      await fetchRequests(); 
      setActiveView("viewRequests"); 
    } catch (err) {
      toast.error(err.message || "Submission failed");
    } finally {
      setIsSubmitting(false); // End submission cooldown
    }
  };

  const handleBoothSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return; // Prevent double submission

    // ✅ Frontend validation: Ensure all attendees have an ID image
    if (boothForm.attendees.some(att => !att.idImage)) {
      toast.error("Please upload an ID for every attendee.");
      return;
    }
    
    if (!boothForm.location) {
      toast.warn("Please select a booth location from the map.");
      return;
    }
    
    setIsSubmitting(true); // Start submission cooldown
    try {
      const formData = new FormData();
      formData.append("location", boothForm.location);
      formData.append("duration", boothForm.duration);
      formData.append("boothSize", boothForm.boothSize);

      // Append attendee data and files
      const attendeesData = boothForm.attendees.map(att => ({ name: att.name, email: att.email }));
      formData.append("attendees", JSON.stringify(attendeesData));
      boothForm.attendees.forEach((attendee) => {
        if (attendee.idImage) {
          formData.append("attendeeIdImages", attendee.idImage);
        }
      });

      const response = await fetch("/api/vendor/apply-booth", {
        method: "POST",
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to submit booth application");
      toast.success(data.message || "Booth application submitted!");
      setBoothForm({ location: "", attendees: [{ name: "", email: "", idImage: null }], duration: "", boothSize: "" });
      await fetchRequests(); 
      setActiveView("viewRequests"); 
    } catch (err) {
      toast.error(err.message || "Submission failed");
    } finally {
      setIsSubmitting(false); // End submission cooldown
    }
  };

  const handleCancelRequest = async (applicationId) => {
    const doCancel = async () => {
      try {
        setCancellingId(applicationId);
        const response = await fetch(`/api/vendor/cancel-request/${applicationId}`, {
          method: "DELETE",
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Failed to cancel request");
        toast.success(data.message || "Participation request cancelled successfully");
        await fetchRequests();
      } catch (err) {
        toast.error(err.message || "Failed to cancel request");
      } finally {
        setCancellingId(null);
      }
    };

    openConfirmModal('Cancel Request', 'Are you sure you want to cancel this participation request?', doCancel, 'danger', 'Cancel', 'Back');
  };

  const handleLoyaltyProgramSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch("/api/vendor/apply-loyalty-program", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(loyaltyProgramForm),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to submit loyalty program application");
      toast.success(data.message || "Loyalty program application submitted successfully!");
      setLoyaltyProgramForm({
        discountRate: "",
        promoCode: "",
        termsAndConditions: "",
      });
      await fetchLoyaltyProgramStatus(); 
    } catch (err) {
      toast.error(err.message || "Submission failed");
    }
  };

  const handleCancelLoyaltyProgram = async () => {
    const doCancelLoyalty = async () => {
      try {
        setCancellingLoyaltyProgram(true);
        const response = await fetch("/api/vendor/cancel-loyalty-program", {
          method: "DELETE",
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Failed to cancel loyalty program participation");
        toast.success(data.message || "Loyalty program participation cancelled successfully");
        await fetchLoyaltyProgramStatus();
      } catch (err) {
        toast.error(err.message || "Failed to cancel loyalty program participation");
      } finally {
        setCancellingLoyaltyProgram(false);
      }
    };

    openConfirmModal('Cancel Participation', 'Are you sure you want to cancel your participation in the GUC Loyalty Program? This action cannot be undone.', doCancelLoyalty, 'danger', 'Cancel Participation', 'Back');
  };

  const handlePayWithWallet = async (applicationId, fee) => {
    const doPay = async () => {
      try {
        setBazaarForm(prev => ({ ...prev, payingId: applicationId }));
        const response = await fetch(`/api/vendor/applications/${applicationId}/pay-with-wallet`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Payment failed");
        }
        toast.success(data.message || "Payment successful!");
        await Promise.all([fetchRequests(), fetchAccepted()]);
      } catch (err) {
        toast.error(`Payment Error: ${err.message}`);
      } finally {
        setBazaarForm(prev => ({ ...prev, payingId: null }));
      }
    };

    const message = (
      <>
        Confirm payment of {fee} EGP from your wallet?
        <br /><br />
        <span style={{ color: '#ef4444', fontWeight: 'bold', fontSize: '0.9rem' }}>Please note this action is non-refundable.</span>
      </>
    );

    openConfirmModal('Confirm Payment', message, doPay, 'warning', 'Pay', 'Cancel');
  };

  const handleFoodDeliveryPayment = async (applicationId, fee) => {
    const doPay = async () => {
      try {
        setBazaarForm(prev => ({ ...prev, payingId: applicationId })); // Reuse loading state
        const response = await fetch(`/api/food-delivery/pay`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ applicationId }),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Payment failed");
        }
        toast.success(data.message || "Payment successful!");
        await fetchFoodDeliveryStatus();
        fetchBalance(); // Refresh wallet balance
      } catch (err) {
        toast.error(`Payment Error: ${err.message}`);
      } finally {
        setBazaarForm(prev => ({ ...prev, payingId: null }));
      }
    };

    const message = (
      <>
        Confirm payment of {fee} EGP for food delivery service?
        <br /><br />
        <span style={{ color: '#ef4444', fontWeight: 'bold', fontSize: '0.9rem' }}>Please note this action is non-refundable.</span>
      </>
    );

    openConfirmModal('Confirm Payment', message, doPay, 'warning', 'Pay', 'Cancel');
  };

  const handleFoodDeliverySubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!foodDeliveryForm.boothId) {
      toast.warn("Please select a booth.");
      return;
    }

    if (foodDeliveryForm.menuItems.length === 0) {
      toast.warn("Please add at least one menu item.");
      return;
    }

    // Check for duplicate menu item names
    const itemNames = foodDeliveryForm.menuItems.map(item => item.name.trim().toLowerCase());
    const uniqueNames = new Set(itemNames);
    if (uniqueNames.size !== itemNames.length) {
      toast.error("Menu items cannot have duplicate names. Please ensure each item has a unique name.");
      return;
    }
    
    // Validate menu items existence
    // Removed mandatory image validation

    setIsSubmitting(true);
    try {
      if (currentResubmittingId) {
        await fetch(`/api/food-delivery/cancel?id=${currentResubmittingId}`, {
          method: "DELETE",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
      }

      const formData = new FormData();
      formData.append("boothId", foodDeliveryForm.boothId);
      formData.append("deliveryHours", foodDeliveryForm.deliveryHours);
      formData.append("contactNumber", foodDeliveryForm.contactNumber);
      formData.append("serviceName", foodDeliveryForm.serviceName);
      if (foodDeliveryForm.serviceImage) {
        formData.append("serviceImage", foodDeliveryForm.serviceImage);
      }

      // Append menu items metadata (excluding file objects)
      const menuItemsData = foodDeliveryForm.menuItems.map(item => ({
        name: item.name,
        description: item.description,
        price: Number(item.price),
        hasImage: !!item.imageFile // Flag to tell backend if an image is coming
      }));
      formData.append("menuItems", JSON.stringify(menuItemsData));

      // Append images
      foodDeliveryForm.menuItems.forEach((item) => {
          if (item.imageFile) {
            formData.append("menuItemImages", item.imageFile);
          }
      });

      const response = await fetch("/api/food-delivery/apply", {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to submit application");
      toast.success("Application submitted successfully!");
      await fetchFoodDeliveryStatus();
      setFoodDeliveryForm({ boothId: "", menuItems: [], deliveryHours: "", contactNumber: "", serviceName: "", serviceImage: null });

      setActiveView("foodDelivery"); // Redirect back to list
      setCurrentResubmittingId(null);
    } catch (err) {
      toast.error(err.message || "Submission failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelFoodDelivery = async (appId) => {
    const doCancel = async () => {
      try {
        const response = await fetch(`/api/food-delivery/cancel?id=${appId}`, { // Backend update needed or use ID in body?
          // Wait, backend 'cancelFoodDelivery' currently finds ANY pending/approved. 
          // I need to update BACKEND to accept ID if I want to cancel a SPECIFIC one.
          // OR, since I didn't update backend 'cancel' logic to take ID yet... I should check backend again.
          method: "DELETE",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Failed to cancel");
        toast.success(data.message);
        await fetchFoodDeliveryStatus();
      } catch (err) {
        toast.error(err.message || "Failed to cancel");
      }
    };

    const message = (
      <>
        Are you sure you want to cancel your food delivery application?
        <br /><br />
        <span style={{ color: '#ef4444', fontWeight: 'bold', fontSize: '0.9rem' }}>Please note this action is non-refundable.</span>
      </>
    );

    openConfirmModal('Cancel Application', message, doCancel, 'danger', 'Cancel Application', 'Back');
  };

  const handleDeleteFoodDelivery = async (appId) => {
    const doDelete = async () => {
      try {
        const response = await fetch(`/api/food-delivery/cancel?id=${appId}`, {
          method: "DELETE",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Failed to delete");
        toast.success(data.message);
        await fetchFoodDeliveryStatus();
      } catch (err) {
        toast.error(err.message || "Failed to delete");
      }
    };

    openConfirmModal('Delete Application', 'Are you sure you want to delete this rejected application?', doDelete, 'danger', 'Delete', 'Back');
  };

  // --- Menu Item Helpers ---
  const handleMenuItemChange = (index, field, value) => {
    const newItems = [...foodDeliveryForm.menuItems];
    newItems[index][field] = value;
    setFoodDeliveryForm({ ...foodDeliveryForm, menuItems: newItems });
  };

  const addMenuItem = () => {
    setFoodDeliveryForm({
      ...foodDeliveryForm,
      menuItems: [...foodDeliveryForm.menuItems, { name: "", description: "", price: "", imageFile: null }]
    });
  };

  const removeMenuItem = (index) => {
    const newItems = foodDeliveryForm.menuItems.filter((_, i) => i !== index);
    setFoodDeliveryForm({ ...foodDeliveryForm, menuItems: newItems });
  };

  // --- Modal Handlers ---
  const handleViewImage = (imageUrl) => {
    setSelectedImage(imageUrl);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedImage(null);
  };

  // --- New handler for ID sidebar ---
  const handleViewIdsSidebar = (app) => {
    if (app.attendees && app.attendees.length > 0) {
      setAppForIdViewer(app);
      setIsIdSidebarOpen(true);
    } else {
      toast.info("This application has no attendees with uploaded IDs.");
    }
  };

  const handleDownload = async (imageUrl) => {
    if (!imageUrl) return;
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      const filename = imageUrl.substring(imageUrl.lastIndexOf('/') + 1) || 'download';
      link.setAttribute('download', filename);
      
      document.body.appendChild(link);
      link.click();
      
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download failed:", error);
      toast.error("Could not download the image.");
    }
  };

  // --- New handler for Terms & Conditions Modal ---
  const handleOpenTermsModal = (title, content) => {
    setTermsModalContent({ title, content });
    setShowTermsModal(true);
  };

  const handleCloseTermsModal = () => setShowTermsModal(false);

  // --- Post-approval Menu Editing Handlers ---
  const handleAddNewMenuItem = async (e) => {
    e.preventDefault();
    if (!viewMenuApp) return;

    try {
      const formData = new FormData();
      formData.append("name", newMenuItem.name);
      formData.append("description", newMenuItem.description);
      formData.append("price", newMenuItem.price);
      if (newMenuItem.imageFile) {
        formData.append("image", newMenuItem.imageFile);
      }

      const response = await fetch(`/api/food-delivery/${viewMenuApp._id}/menu`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to add item");

      toast.success("Menu item added!");
      setViewMenuApp(data); // Update modal with new data
      setNewMenuItem({ name: "", description: "", price: "", imageFile: null }); // Reset form
      fetchFoodDeliveryStatus(); // Update main list in background
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRemoveMenuItemFromModal = async (itemId) => {
    if (!viewMenuApp) return;
    try {
      const response = await fetch(`/api/food-delivery/${viewMenuApp._id}/menu/${itemId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to remove item");

      toast.success("Menu item removed");
      setViewMenuApp(data);
      fetchFoodDeliveryStatus();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleAvailability = async (itemId) => {
    if (!viewMenuApp) return;
    try {
      const response = await fetch(`/api/food-delivery/${viewMenuApp._id}/menu/${itemId}/toggle-availability`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to update availability");

      toast.success("Availability updated");
      setViewMenuApp(data);
      fetchFoodDeliveryStatus();
    } catch (err) {
      toast.error(err.message);
    }
  };

  // -------------------------------
  // Render
  // -------------------------------
 // -------------------------------
  // Render
  // -------------------------------
  return (
    <>
      <div className="pd-root">
        <Sidebar
          isOpen={showSidebar}
          onClose={() => setShowSidebar(false)}
          role="Vendor"
          menuConfig={vendorMenuConfig.map(item => {
            if (item.type === 'divider') return item;
            return {
              ...item,
              onClick: () => handleViewChange(item.viewId)
            };
          })}
        />
        <header className="pd-topbar">
          <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
            <List size={22} weight="bold" />
          </button>
          <div className="pd-topbar-center" role="img" aria-label="Hexa logo">
            <div className="pd-topbar-logo-with-text" aria-hidden>
              <img src={logo} className="pd-topbar-logo" alt="HEXA SYSTEM" />
              <div className="pd-topbar-logo-text">
                <span className="pd-logo-title">HEXA</span>
                <span className="pd-logo-sub">SYSTEM</span>
              </div>
            </div>
          </div>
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
                    ) : (
                      <p className="no-notifications">No notifications yet.</p>
                    )}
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
                  <div className="pd-profile-menu-header">
                    <p>Signed in as</p>
                    <strong>{user?.vendorProfile?.companyName || user?.firstName || 'Vendor'}</strong>
                  </div>
                  {/* New "View Profile" button */}
                  <button className="pd-profile-link" onClick={() => { setIsProfileModalOpen(true); setIsProfileMenuOpen(false); }}>View Profile</button>
                  <button className="pd-logout-btn" onClick={handleLogout}>Log Out</button>                  
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="pd-main">
          {/* Main Dashboard View */}
          {activeView === "dashboard" && (
            <section className="pd-hero-modern">
              <div className="pd-hero-bg"></div>
              <div className="pd-hero-content-modern">
                <div className="hexa-badge"><Sparkle size={20} weight="fill" /><span>VENDOR DASHBOARD</span></div>
                <h1 className="pd-hero-title-modern">Welcome, {user?.vendorProfile?.companyName || user?.firstName || 'Vendor'}</h1>
                <p className="pd-hero-subtitle-modern">Apply to bazaars, manage your participations, and connect with the GUC community.</p>
                <div className="pd-stats-grid" style={{ cursor: 'pointer' }}>
                  <div className="pd-stat-card" onClick={() => setActiveView('viewRequests')}>
                    <div className="pd-stat-icon"><ListChecks size={32} weight="duotone" /></div>
                    <div className="pd-stat-value">{requests.length}</div>
                    <div className="pd-stat-label">Active Requests</div>
                  </div>
                  <div className="pd-stat-card" onClick={() => setActiveView('viewAccepted')}>
                    <div className="pd-stat-icon"><CheckSquare size={32} weight="duotone" /></div>
                    <div className="pd-stat-value">{accepted.length}</div>
                    <div className="pd-stat-label">Upcoming Participations</div>
                  </div>
                  <div className="pd-stat-card" onClick={() => setActiveView('loyaltyProgram')}>
                    <div className="pd-stat-icon"><Handshake size={32} weight="duotone" /></div>
                    <div className="pd-stat-value">{loyaltyProgramStatus ? 'Active' : 'Inactive'}</div>
                    <div className="pd-stat-label">Loyalty Program</div>
                  </div>
                  <div className="pd-stat-card" onClick={() => handleViewChange('liveOrders')}>
                    <div className="pd-stat-icon"><Package size={32} weight="duotone" /></div>
                    <div className="pd-stat-value">{activeOrdersCount}</div>
                    <div className="pd-stat-label">Active Orders</div>
                  </div>
                </div>
              </div>
            </section>
          )}
          
          {activeView === 'dashboard' && (
            <>
              {/* FEATURED BAZAAR */}
              {bazaars.length > 0 && (
                <div className="dashboard-section featured-section">
                  <div className="dashboard-section-header">
                    <h3>Featured Bazaar</h3>
                  </div>
                  <div className="featured-grid">
                    <div
                      className="featured-bazaar-card"
                      style={{
                        backgroundImage: `url('https://images.unsplash.com/photo-1571060492916-93b251851ca5?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8YmF6YWFyfGVufDB8MHwwfHx8MA%3D%3D')`
                      }}
                    >
                      <div className="featured-overlay"></div>
                      <div className="featured-content">
                        <h4>{bazaars[0].name}</h4>
                        <p>{bazaars[0].location}</p>
                        <button
                          className="primary-btn"
                          onClick={() => handleViewChange('applyBazaar')}
                        >
                          Apply Now
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {/* EVERYTHING ELSE */}
              <div className="dashboard-sections-grid" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                {/* Upcoming Bazaars */}
                <div className="dashboard-section" style={{ width: '100%' }}>
                  <div className="dashboard-section-header">
                    <h3>Upcoming Bazaars</h3>
                    <button
                      className="view-all-btn"
                      onClick={() => handleViewChange('viewUpcomingBazaars')}
                    >
                      View All →
                    </button>
                  </div>
                  <div className="bazaar-cards-grid compact">
                    {bazaars.length > 0 ? (
                      bazaars.slice(0, 3).map(bazaar => {
                        const startDate = new Date(bazaar.date);
                        const endDate = bazaar.endDate ? new Date(bazaar.endDate) : startDate;
                        return (
                          <div key={bazaar.id} className="bazaar-info-card">
                            <div className="bazaar-info-header">
                              <h4 className="bazaar-info-name">{bazaar.name}</h4>
                              <p className="bazaar-info-location">
                                {bazaar.location || "Location TBD"}
                              </p>
                            </div>
                            <div className="bazaar-timeline">
                              <div className="bazaar-timeline-date start">
                                <span>{startDate.toLocaleDateString('en-US', { month: 'short' })}</span>
                                {startDate.toLocaleDateString('en-US', { day: '2-digit' })}
                              </div>
                              <div className="bazaar-timeline-bar"></div>
                              <div className="bazaar-timeline-date end">
                                <span>{endDate.toLocaleDateString('en-US', { month: 'short' })}</span>
                                {endDate.toLocaleDateString('en-US', { day: '2-digit' })}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="empty-state-card full-width">
                        <p>No upcoming bazaars found.</p>
                      </div>
                    )}
                  </div>
                </div>
                {/* My Participations */}
                <div className="dashboard-section" style={{ width: '100%' }}>
                  <div className="dashboard-section-header">
                    <h3>My Upcoming Participations</h3>
                    <button
                      className="view-all-btn"
                      onClick={() => handleViewChange('viewAccepted')}
                    >
                      View All →
                    </button>
                  </div>
                  <div className="bazaar-cards-grid compact">
                    {accepted.length > 0 ? (
                      accepted.slice(0, 3).map(item => {
                        const startDate = new Date(item.date);
                        const endDate = item.endDate ? new Date(item.endDate) : startDate;
                        return (
                          <div key={item.id} className="bazaar-info-card">
                            <div className="bazaar-info-header">
                              <h4 className="bazaar-info-name">{item.name || item.location}</h4>
                              <p className="bazaar-info-location">{item.type}</p>
                            </div>
                            <div className="bazaar-timeline">
                              <div className="bazaar-timeline-date start">
                                <span>{startDate.toLocaleDateString('en-US', { month: 'short' })}</span>
                                {startDate.toLocaleDateString('en-US', { day: '2-digit' })}
                              </div>
                              <div className="bazaar-timeline-bar"></div>
                              <div className="bazaar-timeline-date end">
                                <span>{endDate.toLocaleDateString('en-US', { month: 'short' })}</span>
                                {endDate.toLocaleDateString('en-US', { day: '2-digit' })}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="empty-state-card full-width">
                        <p>You have no upcoming participations.</p>
                      </div>
                    )}
                  </div>
                </div>
                {/* My Requests */}
                <div className="dashboard-section" style={{ width: '100%' }}>
                  <div className="dashboard-section-header">
                    <h3>My Recent Requests</h3>
                    <button
                      className="view-all-btn"
                      onClick={() => handleViewChange('viewRequests')}
                    >
                      View All →
                    </button>
                  </div>
                  <div className="requests-cards-grid compact">
                    {requests.length > 0 ? (
                      requests.slice(0, 4).map(item => (
                        <div key={item.id} className="request-card compact">
                          <div className="request-card-header">
                            <h4 className="request-name">{item.name || item.location}</h4>
                            <span className="request-type">{item.type}</span>
                          </div>
                          <div className="request-card-body">
                            <div className="request-status-line">
                              <span>Status:</span>
                              <span className={`badge ${item.status.toLowerCase()}`}>
                                {item.status}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="empty-state-card full-width">
                        <p>You have no active requests.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

        {/* Apply to Bazaar */}
        {activeView === "applyBazaar" && (
          <form onSubmit={handleBazaarSubmit} className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => handleViewChange('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>Apply to Join a Bazaar</h3>
            <div className="form-grid">
              <div className="form-field">
                <label>Select Bazaar</label>
                <select
                  value={bazaarForm.bazaarId}
                  onChange={(e) =>
                    setBazaarForm({ ...bazaarForm, bazaarId: e.target.value })
                  }
                  required
                >
                  <option value="">-- Select a bazaar --</option>
                  {bazaars.length > 0 ? (
                    bazaars.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({new Date(b.date).toLocaleDateString()})
                      </option>
                    ))
                  ) : (
                    <option disabled>No bazaars available</option>
                  )}
                </select>
              </div>
              <div className="form-field">
                <label>Booth Size</label>
                <select
                  value={bazaarForm.boothSize}
                  onChange={(e) =>
                    setBazaarForm({ ...bazaarForm, boothSize: e.target.value })
                  }
                  required
                >
                  <option value="">-- Select booth size --</option>
                  <option value="2x2">2x2</option>
                  <option value="4x4">4x4</option>
                </select>
              </div>
            </div>
            {/* Attendees */}
            <div className="attendees-section">
              <div className="attendees-header">
                <b>Attendees (max 5)</b>
                {bazaarForm.attendees.length < 5 && (
                  <button
                    type="button"
                    className="small-btn"
                    onClick={() => addAttendee(bazaarForm, setBazaarForm)}
                  >
                    Add
                  </button>
                )}
              </div>
              {bazaarForm.attendees.map((att, idx) => (
                <div key={idx} className="attendee-row">
                  <input
                    type="text"
                    placeholder="Name"
                    value={att.name}
                    onChange={(e) =>
                      handleAttendeeChange(
                        bazaarForm,
                        setBazaarForm,
                        idx,
                        "name",
                        e.target.value
                      )
                    }
                    required
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={att.email}
                    onChange={(e) =>
                      handleAttendeeChange(
                        bazaarForm,
                        setBazaarForm,
                        idx,
                        "email",
                        e.target.value
                      )
                    }
                    required
                  />
                  <div className="file-input-wrapper">
                    <input
                      type="file"
                      id={`bazaar-attendee-id-${idx}`}
                      className="file-input"
                      accept="image/png, image/jpeg, image/jpg"
                      onChange={(e) =>
                        handleAttendeeChange(bazaarForm, setBazaarForm, idx, "idImage", e.target.files[0])
                      }
                      required
                    />
                    <label htmlFor={`bazaar-attendee-id-${idx}`} className="file-input-label">
                      {att.idImage ? '✔️ ' + att.idImage.name.substring(0, 15) + '...' : 'Upload ID'}
                    </label>
                  </div>
                  {bazaarForm.attendees.length > 1 && (
                    <button
                      type="button"
                      className="remove-btn"
                      onClick={() => removeAttendee(bazaarForm, setBazaarForm, idx)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="form-actions">
              <button type="submit" className="primary-btn" disabled={isSubmitting}>
                {isSubmitting ? 'Applying...' : 'Apply'}
              </button>
            </div>
          </form>
        )}
        
        {/* Apply for Booth */}
        {activeView === "applyBooth" && (
          <form onSubmit={handleBoothSubmit} className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => handleViewChange('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>Apply for a Booth</h3>
            <div className="booth-apply-grid">
              {/* Left Side: Booth Map */}
              <div className="form-field">
                <label>Select Booth Location</label>
                
                {/* --- NEW BOOTH LAYOUT START --- */}
                <div className="booth-map-container compact" style={{ display: 'flex', gap: '15px', justifyContent: 'center', alignItems: 'stretch' }}>
                  
                  {/* Left C Building Block */}
                  <div style={{ 
                    border: '2px solid rgba(168, 178, 209, 0.2)', 
                    backgroundColor: 'rgba(168, 178, 209, 0.1)', 
                    color: '#a8b2d1',
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    borderRadius: '8px',
                    fontSize: '0.9rem',
                    fontWeight: 'bold',
                    writingMode: 'vertical-rl',
                    textOrientation: 'mixed',
                    transform: 'rotate(180deg)',
                  }}>
                    C building
                  </div>

                  {/* Central Grid */}
                  <div className="booth-map-grid compact">
                    {[
                      { id: "friends", label: "Friends", type: "static" },
                      { id: "A2", type: "booth" },
                      { id: "pronto", label: "Pronto Cafe", type: "static" },
                      
                      { id: "A4", type: "booth" },
                      { id: "empty1", type: "empty" },
                      { id: "B1", type: "booth" },
                      
                      { id: "B2", type: "booth" },
                      { id: "center", label: "This is a top view of the platform", type: "text" },
                      { id: "B4", type: "booth" },
                      
                      { id: "C1", type: "booth" },
                      { id: "empty2", type: "empty" },
                      { id: "C2", type: "booth" },
                      
                      { id: "amsaad", label: "Am Saad", type: "static" },
                      { id: "C3", type: "booth" },
                      { id: "laroma", label: "L'Aroma", type: "static" }
                    ].map((item, index) => {
                      if (item.type === "text") {
                        return <div key="center-text" className="booth-cell center-text">{item.label}</div>;
                      }
                      if (item.type === "empty") {
                        return <div key={`empty-${index}`} className="booth-cell empty" style={{ border: 'none', background: 'transparent' }}></div>;
                      }
                      if (item.type === "static") {
                        return <button key={item.id} type="button" className="booth-cell building-block" disabled>{item.label}</button>;
                      }
                      if (item.type === "reserved-static") {
                        return <button key={item.id} type="button" className="booth-cell reserved" disabled>{item.label}</button>;
                      }
                      const isSelected = boothForm.location === item.id;
                      const isReserved = reservedBooths.includes(item.id);
                      return (
                        <button key={item.id} type="button" className={`booth-cell ${isSelected ? "selected" : ""} ${isReserved ? "reserved" : ""}`} onClick={() => setBoothForm({ ...boothForm, location: item.id })} disabled={isReserved}>
                          {isReserved ? "Reserved" : item.id}
                        </button>
                      );
                    })}
                  </div>

                  {/* Right C Building Block */}
                  <div style={{ 
                    border: '2px solid rgba(168, 178, 209, 0.2)', 
                    backgroundColor: 'rgba(168, 178, 209, 0.1)', 
                    color: '#a8b2d1',
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    borderRadius: '8px',
                    fontSize: '0.9rem',
                    fontWeight: 'bold',
                    writingMode: 'vertical-rl',
                    textOrientation: 'mixed',
                    transform: 'rotate(180deg)',
                  }}>
                    D building
                  </div>

                </div>
                {/* --- NEW BOOTH LAYOUT END --- */}

                {boothForm.location && (
                  <p className="booth-selected-text">
                    Selected: <strong>{boothForm.location}</strong>
                  </p>
                )}
              </div>
              {/* Right Side: Other Details */}
              <div className="booth-details-fields">
                <div className="form-field">
                  <label>Booth Size</label>
                  <select
                    value={boothForm.boothSize}
                    onChange={(e) => setBoothForm({ ...boothForm, boothSize: e.target.value })}
                    required
                  >
                    <option value="">-- Select booth size --</option>
                    <option value="2x2">2x2</option>
                    <option value="4x4">4x4</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Duration of Booth Setup</label>
                  <select
                    value={boothForm.duration}
                    onChange={(e) => setBoothForm({ ...boothForm, duration: e.target.value })}
                    required
                  >
                    <option value="">-- Select the duration --</option>
                    <option value="1">1 week</option>
                    <option value="2">2 weeks</option>
                    <option value="3">3 weeks</option>
                    <option value="4">4 weeks</option>
                  </select>
                </div>
                {/* Attendees */}
                <div className="attendees-section">
                  <div className="attendees-header">
                    <b>Attendees (max 5)</b>
                    {boothForm.attendees.length < 5 && (
                      <button
                        type="button"
                        className="small-btn"
                        onClick={() => addAttendee(boothForm, setBoothForm)}
                      >
                        Add
                      </button>
                    )}
                  </div>
                  {boothForm.attendees.map((att, idx) => (
                    <div key={idx} className="attendee-row">
                      <input
                        type="text"
                        placeholder="Name"
                        value={att.name}
                        onChange={(e) =>
                          handleAttendeeChange(
                            boothForm,
                            setBoothForm,
                            idx,
                            "name",
                            e.target.value
                          )
                        }
                        required
                      />
                      <input
                        type="email"
                        placeholder="Email"
                        value={att.email}
                        onChange={(e) =>
                          handleAttendeeChange(
                            boothForm,
                            setBoothForm,
                            idx,
                            "email",
                            e.target.value
                          )
                        }
                        required
                      />
                      <div className="file-input-wrapper">
                        <input
                          type="file"
                          id={`booth-attendee-id-${idx}`}
                          className="file-input"
                          accept="image/png, image/jpeg, image/jpg"
                          onChange={(e) =>
                            handleAttendeeChange(boothForm, setBoothForm, idx, "idImage", e.target.files[0])
                          }
                          required
                        />
                        <label htmlFor={`booth-attendee-id-${idx}`} className="file-input-label">
                          {att.idImage ? '✔️ ' + att.idImage.name.substring(0, 15) + '...' : 'Upload ID'}
                        </label>
                      </div>
                      {boothForm.attendees.length > 1 && (
                        <button
                          type="button"
                          className="remove-btn"
                          onClick={() => removeAttendee(boothForm, setBoothForm, idx)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="primary-btn" disabled={isSubmitting}>
                {isSubmitting ? 'Applying...' : 'Apply'}
              </button>
            </div>
          </form>
        )}
        {/* Upcoming Bazaars */}
        {activeView === "viewUpcomingBazaars" && (
          <div className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => handleViewChange('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>Upcoming Bazaars</h3>
            <div className="bazaar-cards-grid">
              {(() => {
                if (bazaars.length === 0) {
                  return [...Array(3)].map((_, idx) => (
                    <div key={`empty-${idx}`} className="bazaar-info-card empty">
                      <div className="bazaar-info-header"><h4 className="bazaar-info-name">No Bazaars Available</h4><p className="bazaar-info-location">Check back later for new events</p></div>
                      <div className="bazaar-timeline"><div className="bazaar-timeline-date start"><span>---</span>--</div><div className="bazaar-timeline-bar"></div><div className="bazaar-timeline-date end"><span>---</span>--</div></div>
                    </div>
                  ));
                }
                const allApplications = [...requests, ...accepted];
                return bazaars
                  .slice()
                  .sort((a, b) => new Date(a.date) - new Date(b.date))
                  .map((bazaar) => {
                    const application = allApplications.find(app => app.bazaar === bazaar.id || app.name === bazaar.name);
                    const startDate = new Date(bazaar.date);
                    const endDate = bazaar.endDate ? new Date(bazaar.endDate) : startDate;
                    const startDay = startDate.toLocaleDateString('en-US', { day: '2-digit' });
                    const startMonth = startDate.toLocaleDateString('en-US', { month: 'short' });
                    const endDay = endDate.toLocaleDateString('en-US', { day: '2-digit' });
                    const endMonth = endDate.toLocaleDateString('en-US', { month: 'short' });
                    return (
                      <div key={bazaar.id} className="bazaar-info-card">
                        <div className="bazaar-info-header">
                          <h4 className="bazaar-info-name">{bazaar.name}</h4>
                          <p className="bazaar-info-location">{bazaar.location || "Location TBD"}</p>
                        </div>
                        <div className="bazaar-timeline">
                          <div className="bazaar-timeline-date start"><span>{startMonth}</span>{startDay}</div>
                          <div className="bazaar-timeline-bar"></div>
                          <div className="bazaar-timeline-date end"><span>{endMonth}</span>{endDay}</div>
                        </div>
                        {/* Vendor-specific details overlay */}
                        <div className="bazaar-vendor-details">
                          <h4>My Status</h4>
                          {application ? (
                            <ul>
                              <li><strong>Status:</strong> <span className={`badge ${application.status?.toLowerCase()}`}>{application.status || 'N/A'}</span></li>
                              {application.boothSize && <li><strong>Booth:</strong> {application.boothSize}</li>}
                              {application.payment?.status && <li><strong>Payment:</strong> {application.payment.status === 'paid' ? '✅ Paid' : 'Payment Due'}</li>}
                            </ul>
                          ) : (
                            <p className="not-applied">Not Applied</p>
                          )}
                        </div>
                      </div>
                    );
                  });
              })()}
            </div>
          </div>
        )}
        {/* Upcoming Participations */}
        {activeView === "viewAccepted" && (
          <div className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => handleViewChange('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>Upcoming Participations</h3>
            <div className="bazaar-cards-grid">
              {accepted.length > 0 ? (
                accepted
                  .slice()
                  .sort((a, b) => new Date(a.date) - new Date(b.date))
                  .map((item, idx) => {
                    const startDate = new Date(item.date);
                    const endDate = item.endDate ? new Date(item.endDate) : startDate;
                    const startDay = startDate.toLocaleDateString('en-US', { day: '2-digit' });
                    const startMonth = startDate.toLocaleDateString('en-US', { month: 'short' });
                    const endDay = endDate.toLocaleDateString('en-US', { day: '2-digit' });
                    const endMonth = endDate.toLocaleDateString('en-US', { month: 'short' });
                    return (
                      <div key={idx} className="bazaar-info-card">
                        <div className="bazaar-info-header">
                          <h4 className="bazaar-info-name">{item.name || item.location}</h4>
                          <p className="bazaar-info-location">{item.type}</p>
                        </div>
                        <div className="bazaar-timeline">
                          <div className="bazaar-timeline-date start"><span>{startMonth}</span>{startDay}</div>
                          <div className="bazaar-timeline-bar"></div>
                          <div className="bazaar-timeline-date end"><span>{endMonth}</span>{endDay}</div>
                        </div>
                        {/* Hover details overlay */}
                        <div className="bazaar-vendor-details">
                          <h4>My Participation Details</h4>
                          <ul>
                            {item.boothSize && <li><strong>Booth:</strong> {item.boothSize}</li>}
                            {item.payment?.status && <li><strong>Payment:</strong> <span className="badge confirmed">Paid</span></li>}
                            {item.attendees?.length > 0 && <li><strong>Attendees:</strong> {item.attendees.map(a => a.name).join(', ')}</li>}
                          </ul>
                        </div>
                      </div>
                    );
                  })
              ) : (
                [...Array(3)].map((_, idx) => (
                  <div key={`empty-${idx}`} className="bazaar-info-card empty">
                    <div className="bazaar-info-header"><h4 className="bazaar-info-name">No Participations Yet</h4><p className="bazaar-info-location">Your accepted events will show here</p></div>
                    <div className="bazaar-timeline"><div className="bazaar-timeline-date start"><span>---</span>--</div><div className="bazaar-timeline-bar"></div><div className="bazaar-timeline-date end"><span>---</span>--</div></div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
        
        {/* My Requests */}
        {activeView === "viewRequests" && (
          <div className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => handleViewChange('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>My Requests</h3>
            <div className="requests-cards-grid">
              {requests.length > 0 ? (
                requests.map((item, idx) => {
                  const isAcceptedUnpaid = item.status.toLowerCase() === 'accepted' && item.payment?.status === 'pending';
                  const isPaid = item.payment?.status === 'paid' || item.status.toLowerCase() === 'confirmed';
                  const canCancel = !isPaid && item.status.toLowerCase() !== 'rejected' && (item.status.toLowerCase() === 'pending' || item.status.toLowerCase() === 'in_poll' || item.status.toLowerCase() === 'accepted');
                  const deadline = item.payment?.deadline ? new Date(item.payment.deadline) : null;
                  const isOverdue = deadline && new Date() > deadline;
                  return (
                    <div 
                      key={idx} 
                      className="request-card interactive" // Added 'interactive' class
                      onClick={() => handleViewIdsSidebar(item)}
                    >
                      <div className="request-card-header">
                        <h4 className="request-name">{item.name || item.location}</h4>
                        <span className="request-type">{item.type}</span>
                      </div>
                      <div className="request-card-body">
                        <div className="request-status-line">
                          <span>Status:</span>
                          <div>
                            <span className={`badge ${item.status.toLowerCase()}`}>{item.status}</span>
                            {isAcceptedUnpaid && deadline && (
                              <small className={`due-date ${isOverdue ? 'overdue' : ''}`}>
                                {isOverdue ? 'Deadline Passed' : `Payment Due: ${deadline.toLocaleDateString()}`}
                              </small>
                            )}
                          </div>
                        </div>
                        {item.rejectionReason && (
                          <p className="rejection-reason"><strong>Reason:</strong> {item.rejectionReason}</p>
                        )}
                        {/* --- NEW: Add a visual prompt to click the card --- */}
                        {item.attendees && item.attendees.length > 0 && (
                          <p className="view-ids-prompt">
                            <Info size={16} weight="fill" /> Click card to view IDs
                          </p>
                        )}
                      </div>
                      <div className="request-card-footer">
                        <div className="footer-actions-wrapper">
                          {isAcceptedUnpaid && (
                            <button
                              className="primary-btn"
                              onClick={() => handlePayWithWallet(item.id, item.payment.fee)}
                              disabled={isOverdue || bazaarForm.payingId === item.id}
                            >
                              {bazaarForm.payingId === item.id ? "Processing..." : (
                                <>
                                  <span className="btn-line-one">Pay Now</span>
                                  <span className="btn-line-two">({item.payment.fee} EGP)</span>
                                </>
                              )}
                            </button>
                          )}
                          {canCancel && (
                            <button
                              className="cancel-btn"
                              onClick={() => handleCancelRequest(item.id)}
                              disabled={cancellingId === item.id}
                            >
                              {cancellingId === item.id ? "Cancelling..." : "Cancel Request"}
                            </button>
                          )}
                        </div>
                        {isPaid && <span className="paid-status">✅ Paid</span>}
                      </div>
                    </div>
                  );
                })
              ) : (
                [...Array(3)].map((_, idx) => (
                  <div key={`empty-${idx}`} className="request-card empty">
                    <div className="request-card-header">
                      <h4 className="request-name">No Requests Found</h4>
                    </div>
                    <div className="request-card-body">
                      <p>Your pending and rejected applications will appear here.</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
        {/* My Uploads */}
        {activeView === "viewUploads" && (
          <div className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => handleViewChange('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>My Uploads</h3>
            <p>This section displays all documents you have uploaded, organized by purpose.</p>

            {/* Profile Documents Section */}
            <div className="upload-section">
              <h4 className="upload-section-title">Profile Documents</h4>
              {uploads.profileDocuments.length > 0 ? (
                <div className="uploads-grid">
                  {uploads.profileDocuments.map((doc) => {
                    let docLabel = "Other Upload";
                    if (user.vendorProfile?.logo === doc.url) {
                      docLabel = "Company Logo";
                    } else if (user.vendorProfile?.taxCard === doc.url) {
                      docLabel = "Tax Card";
                    }
                    return (
                      <div key={doc._id} className="upload-item" onClick={() => handleViewImage(doc.url)}>
                        <img src={doc.url} alt={docLabel} />
                        <p className="upload-label">{docLabel}</p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="empty-upload-section">No profile documents found.</p>
              )}
            </div>

            {/* Application Uploads Section */}
            {uploads.applicationUploads.map((appGroup) => (
              <div key={appGroup.applicationId} className="upload-section">
                <h4 className="upload-section-title">{appGroup.applicationTitle}</h4>
                <div className="uploads-grid">
                  {appGroup.uploads.map((doc) => (
                    <div key={doc._id} className="upload-item" onClick={() => handleViewImage(doc.url)}>
                      <img src={doc.url} alt={doc.docLabel} />
                      <p className="upload-label">{doc.docLabel}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {uploads.profileDocuments.length === 0 && uploads.applicationUploads.length === 0 && (
              <p className="empty-upload-section">No uploads found across your profile or applications.</p>
            )}
          </div>
        )}
        {/* Loyalty Program */}
        {activeView === "loyaltyProgram" && (
          <div className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => handleViewChange('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>GUC Loyalty Program</h3>
            <p className="section-subtitle">
              Apply to participate in the GUC Loyalty Program. Provide your discount rate, promo code, and terms and conditions.
            </p>
            {loyaltyProgramStatus ? (
              <div>
                {/* Show status info */}
                <div 
                  className="loyalty-status-card" 
                  style={{ marginBottom: loyaltyProgramStatus.status === 'cancelled' || loyaltyProgramStatus.status === 'rejected' ? "20px" : "0" }}
                >
                  <h4>Application Status</h4>
                  <div>
                    <div>
                      <strong>Status:</strong>{" "}
                      <span className={`badge ${loyaltyProgramStatus.status.toLowerCase()}`}>
                        {loyaltyProgramStatus.status.charAt(0).toUpperCase() + loyaltyProgramStatus.status.slice(1)}
                      </span>
                    </div>
                    <div>
                      <strong>Discount Rate:</strong> {loyaltyProgramStatus.discountRate}%
                    </div>
                    <div>
                      <strong>Promo Code:</strong> {loyaltyProgramStatus.promoCode}
                    </div>
                    <div>
                      <strong>Applied At:</strong> {new Date(loyaltyProgramStatus.appliedAt).toLocaleString()}
                    </div>
                    {loyaltyProgramStatus.termsAndConditions && (
                      <div>
                        <strong>Terms:</strong>
                        <button
                          type="button"
                          className="view-terms-btn"
                          onClick={() => handleOpenTermsModal('Loyalty Program Terms', loyaltyProgramStatus.termsAndConditions)}>
                          View Terms & Conditions
                        </button>
                      </div>
                    )}
                    {loyaltyProgramStatus.rejectionReason && (
                      <div className="rejection-reason" style={{ gridColumn: '1 / -1' }}>
                        <span><strong>Rejection Reason:</strong> {loyaltyProgramStatus.rejectionReason}</span>
                        <Info size={14} weight="fill" className="info-icon" data-tooltip="This is the reason provided by the Events Office for this status." />
                      </div>
                    )}
                    {/* PENDING OR APPROVED STATUS */}
                    {(loyaltyProgramStatus.status === "pending" || loyaltyProgramStatus.status === "approved") && (
                      <>
                        {loyaltyProgramStatus.status === "pending" && <p className="status-message pending">Your application is pending review. You will be notified once it's reviewed.</p>}
                        {loyaltyProgramStatus.status === "approved" && <p className="status-message approved">✅ You are enrolled in the GUC Loyalty Program!</p>}
                        
                        {loyaltyProgramStatus.payment?.status !== 'paid' && (
                          <div className="form-actions">
                            <button
                              className="cancel-btn"
                              onClick={handleCancelLoyaltyProgram}
                              disabled={cancellingLoyaltyProgram}
                            >
                              {cancellingLoyaltyProgram ? "Cancelling..." : loyaltyProgramStatus.status === "pending" ? "Cancel Application" : "Cancel Participation"}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                    {loyaltyProgramStatus.status === "cancelled" && (
                      <>
                        {loyaltyProgramStatus.cancelledAt && <div><strong>Cancelled At:</strong> {new Date(loyaltyProgramStatus.cancelledAt).toLocaleString()}</div>}
                        <p className="status-message cancelled">Your participation in the loyalty program has been cancelled.</p>
                        <p style={{ color: "#a8b2d1", fontSize: "0.9rem" }}>You can reapply to the loyalty program below.</p>
                      </>
                    )}
                    {loyaltyProgramStatus.status === "rejected" && (
                      <p style={{ color: "#a8b2d1", marginTop: "16px" }}>
                        You can reapply to the loyalty program below.
                      </p>
                    )}
                  </div>
                </div>
              
              {/* Show reapply form for cancelled or rejected applications */}
              {(loyaltyProgramStatus.status === "cancelled" || loyaltyProgramStatus.status === "rejected") && (
                <div className="reapply-section">
                  <h4>Reapply to Loyalty Program</h4>
                  <form onSubmit={handleLoyaltyProgramSubmit}>
                    <div className="form-grid">
                      <div className="form-field">
                        <label>Discount Rate (%)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={loyaltyProgramForm.discountRate}
                          onChange={(e) =>
                            setLoyaltyProgramForm({
                              ...loyaltyProgramForm,
                              discountRate: e.target.value,
                            })
                          }
                          placeholder="e.g., 10"
                          required
                        />
                        <small>Enter a discount rate between 0 and 100</small>
                      </div>
                      <div className="form-field">
                        <label>Promo Code</label>
                        <input
                          type="text"
                          value={loyaltyProgramForm.promoCode}
                          onChange={(e) =>
                            setLoyaltyProgramForm({
                              ...loyaltyProgramForm,
                              promoCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                            })
                          }
                          placeholder="e.g., GUC10"
                          maxLength="20"
                          required
                        />
                        <small>3-20 alphanumeric characters (uppercase)</small>
                      </div>
                    </div>
                    <div className="form-field">
                      <label>Terms and Conditions</label>
                      <textarea
                        value={loyaltyProgramForm.termsAndConditions}
                        onChange={(e) =>
                          setLoyaltyProgramForm({
                            ...loyaltyProgramForm,
                            termsAndConditions: e.target.value,
                          })
                        }
                        placeholder="Enter the terms and conditions for your discount offer..."
                        rows="6"
                        required
                      />
                      <small>Minimum 10 characters required</small>
                    </div>
                    <div className="form-actions">
                      <button type="submit" className="primary-btn">
                        Submit Application
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
            ) : (
              <form onSubmit={handleLoyaltyProgramSubmit}>
                <div className="form-grid">
                  <div className="form-field">
                    <label>Discount Rate (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={loyaltyProgramForm.discountRate}
                      onChange={(e) =>
                        setLoyaltyProgramForm({
                          ...loyaltyProgramForm,
                          discountRate: e.target.value,
                        })
                      }
                      placeholder="e.g., 10"
                      required
                    />
                    <small>Enter a discount rate between 0 and 100</small>
                  </div>
                  <div className="form-field">
                    <label>Promo Code</label>
                    <input
                      type="text"
                      value={loyaltyProgramForm.promoCode}
                      onChange={(e) =>
                        setLoyaltyProgramForm({
                          ...loyaltyProgramForm,
                          promoCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                        })
                      }
                      placeholder="e.g., GUC10"
                      maxLength="20"
                      required
                    />
                    <small>3-20 alphanumeric characters (uppercase)</small>
                  </div>
                </div>
                <div className="form-field">
                  <label>Terms and Conditions</label>
                  <textarea
                    value={loyaltyProgramForm.termsAndConditions}
                    onChange={(e) =>
                      setLoyaltyProgramForm({
                        ...loyaltyProgramForm,
                        termsAndConditions: e.target.value,
                      })
                    }
                    placeholder="Enter the terms and conditions for your discount offer..."
                    rows="6"
                    required
                  />
                  <small>Minimum 10 characters required</small>
                </div>
                <div className="form-actions">
                  <button type="submit" className="primary-btn">
                    Submit Application
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Food Delivery */}
        {activeView === "foodDelivery" && (
          <div className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => handleViewChange('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>On-Campus Delivery Service</h3>
            <p className="section-subtitle">
              Apply to offer delivery services on campus. Link your service to one of your confirmed booths.
            </p>
            

            
            {/* List of Applications */}
            {foodDeliveryApps.length > 0 && (
              <div className="applications-list" style={{ marginBottom: '2rem' }}>
                {foodDeliveryApps.map(app => (
                    <div key={app._id} className="loyalty-status-card" style={{ marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <h4 style={{ margin: 0 }}>Delivery Service for {app.booth?.location || "Booth"}</h4>
                      <span className={`badge ${
                        app.payment?.status === 'paid' 
                          ? 'approved' 
                          : (app.status === 'approved' && app.payment?.status === 'pending') 
                            ? 'pending' 
                            : app.status.toLowerCase()
                      }`}>
                        {app.payment?.status === 'paid' ? 'Active' : (app.status === 'approved' && app.payment?.status === 'pending') ? 'Pending' : app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                      </span>
                    </div>
                    
                    <div className="app-details-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.9rem' }}>
                        <div>
                          <strong>Menu:</strong> {app.menuItems?.length || 0} Items 
                        </div>
                        <div><strong>Hours:</strong> {app.deliveryHours}</div>
                        <div><strong>Contact:</strong> {app.contactNumber}</div>
                        <div><strong>Requested:</strong> {new Date(app.appliedAt).toLocaleDateString()}</div>
                        {app.payment?.fee && (
                          <div style={{ gridColumn: '1 / -1', marginTop: '0.5rem', borderTop: '1px solid #334155', paddingTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                             <span style={{ color: '#94a3b8' }}>Fee:</span> 
                             <strong style={{ color: '#fff' }}>{app.payment.fee} EGP</strong> 
                             {app.payment.status === 'paid' && <span style={{ color: '#10b981' }}>(Paid on {new Date(app.payment.paidAt).toLocaleDateString()})</span>}
                          </div>
                        )}
                        {app.rejectionReason && (
                          <div style={{ gridColumn: '1 / -1', color: '#ff6b6b' }}>
                            <strong>Reason:</strong> {app.rejectionReason}
                          </div>
                        )}
                    </div>

                     <div className="form-actions" style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>


                     {(app.status === "pending" || app.status === "approved") && (
                          <>
                           {app.menuItems?.length > 0 && (
                              <button
                                className="small-btn"
                                onClick={() => setViewMenuApp(app)}
                                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                              >
                                View Menu
                              </button>
                            )}
                            <button
                              className="cancel-btn"
                              onClick={() => handleCancelFoodDelivery(app._id)}
                              style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                            >
                              {app.status === 'pending' ? 'Cancel' : 'Disable Service'}
                            </button>
                          </>
                      )}
                      
                     {app.status === "rejected" && (
                       <>
                         <button
                           className="cancel-btn"
                           onClick={() => handleDeleteFoodDelivery(app._id)}
                           style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                         >
                           Delete
                         </button>
                         <button
                           className="primary-btn"
                           onClick={() => {
                             setCurrentResubmittingId(app._id);
                             setFoodDeliveryForm({
                               boothId: app.booth?._id || app.booth,
                               menuItems: [], // Reset items on resubmit (user needs to re-enter/re-upload)
                               deliveryHours: "",
                               contactNumber: ""
                             });
                             setActiveView("applyFoodDelivery");
                           }}
                           style={{ padding: '5px 15px', fontSize: '0.8rem' }}
                         >
                           Edit & Resubmit
                         </button>
                       </>
                     )}

                     {/* Payment Button */}
                     {/* Payment Button */}
                     {app.status === 'approved' && app.payment?.status === 'pending' && (
                        <button
                          className="primary-btn"
                          onClick={() => handleFoodDeliveryPayment(app._id, app.payment.fee)}
                          disabled={bazaarForm.payingId === app._id}
                          style={{ padding: '5px 15px', fontSize: '0.8rem', background: 'linear-gradient(to right, #64ffda, #4cd7ba)', color: '#0a192f' }}
                        >
                          Pay {app.payment.fee} EGP
                        </button>
                     )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Eligible Booths Section */}
            <h4>Available Booths for Delivery Service</h4>

            
            <div className="available-booths-list">
              {accepted
                .filter(p => (p.type === 'Booth' || p.applicationType === 'booth') && !foodDeliveryApps.some(app => app.booth?._id === p.id || app.booth === p.id))
                .length === 0 ? (
                  <p style={{ color: '#aaa', fontStyle: 'italic' }}>
                    You have no confirmed booth participations available for new delivery services.
                  </p>
                ) : (
                  accepted
                    .filter(p => (p.type === 'Booth' || p.applicationType === 'booth') && !foodDeliveryApps.some(app => app.booth?._id === p.id || app.booth === p.id))
                    .map(booth => (
                      <div key={booth.id} className="vendor-card" style={{ border: '1px solid #334155', padding: '1.5rem', marginBottom: '1rem', background: '#0f172a', boxShadow: '0 4px 10px rgba(0, 0, 0, 0.3)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                           <div>
                             <h4 style={{ margin: 0, color: '#e2e8f0' }}>{booth.location} ({booth.boothSize})</h4>
                             <small style={{ color: '#94a3b8' }}>{new Date(booth.date).toLocaleDateString()} • {parseInt(booth.duration) || 1} Weeks</small>
                           </div>
                           <button 
                             className="primary-btn" 
                             style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                             onClick={() => {
                              setFoodDeliveryForm({ boothId: booth.id, menuItems: [], deliveryHours: "", contactNumber: "", serviceName: "", serviceImage: null });
 
                               setActiveView("applyFoodDelivery");
                             }}
                           >
                             Apply for Service
                           </button>
                        </div>
                      </div>
                    ))
                )
              }
            </div>

            {/* Food Delivery Modal REMOVED */}
          </div>
        )}

        {/* Apply for Food Delivery PAGE */}
        {activeView === "applyFoodDelivery" && (
          <div className="vendor-card">
              <button type="button" className="back-to-dash-btn" onClick={() => setActiveView('foodDelivery')}>
                &larr; Back to Delivery Services
              </button>
              
              <h3 style={{ marginBottom: '1rem', color: '#64ffda' }}>Delivery Service Application</h3>
              <p style={{ color: '#94a3b8', marginBottom: '1.5rem' }}>
                Configure delivery details for your booth.
              </p>

              <form className="food-delivery-form" onSubmit={(e) => {
                          e.preventDefault();
                          // Time Validation
                          const [start, end] = (foodDeliveryForm.deliveryHours || "").split(" - ");
                          if (!start || !end) {
                            toast.warn("Please select both start and end times.");
                            return;
                          }
                          // Phone Validation regex
                          const phoneRegex = /^01[0125][0-9]{8}$/;
                          if (!phoneRegex.test(foodDeliveryForm.contactNumber)) {
                            toast.warn("Please enter a valid Egyptian phone number (e.g., 01012345678).");
                            return;
                          }
                          handleFoodDeliverySubmit(e);
                      }}>
                          {/* Service Identity Section */}
                          <div style={{ 
                            background: 'rgba(15, 23, 42, 0.6)', 
                            border: '1px solid #334155', 
                            borderRadius: '12px', 
                            padding: '1.5rem', 
                            marginBottom: '2rem' 
                          }}>
                            <h4 style={{ margin: '0 0 1rem 0', color: '#e2e8f0', fontSize: '1rem' }}>Service Profile</h4>
                            <div style={{ display: 'flex', gap: '2rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                              
                              {/* Image Upload - Rectangular */}
                              <div style={{ flexShrink: 0 }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: '#94a3b8' }}>Service Banner</label>
                                <div className="file-input-wrapper">
                                  <div style={{ 
                                    width: '240px', 
                                    height: '135px', // 16:9 Aspect Ratio
                                    border: '2px dashed rgba(100, 255, 218, 0.3)', 
                                    borderRadius: '8px', 
                                    overflow: 'hidden', 
                                    display: 'grid', 
                                    placeItems: 'center',
                                    background: 'rgba(0, 0, 0, 0.2)',
                                    marginBottom: '0.5rem',
                                    position: 'relative'
                                  }}>
                                    {foodDeliveryForm.serviceImage ? (
                                      <img 
                                        src={URL.createObjectURL(foodDeliveryForm.serviceImage)} 
                                        alt="Service Preview" 
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                                      />
                                    ) : (
                                      <div style={{ textAlign: 'center', color: '#64748b' }}>
                                        <div style={{ fontSize: '0.8rem' }}>RECTANGULAR</div>
                                        <div style={{ fontSize: '0.7rem' }}>(16:9)</div>
                                      </div>
                                    )}
                                  </div>
                                  
                                  <input
                                    type="file"
                                    id="service-image-upload"
                                    className="file-input"
                                    accept="image/png, image/jpeg, image/jpg"
                                    onChange={(e) => setFoodDeliveryForm({ ...foodDeliveryForm, serviceImage: e.target.files[0] })}
                                    style={{ display: 'none' }}
                                    required
                                  />
                                  <label 
                                    htmlFor="service-image-upload" 
                                    className="small-btn" 
                                    style={{ 
                                      width: '100%', 
                                      textAlign: 'center', 
                                      display: 'block', 
                                      cursor: 'pointer',
                                      padding: '0.5rem',
                                      background: 'rgba(100, 255, 218, 0.1)',
                                      color: '#64ffda',
                                      border: '1px solid rgba(100, 255, 218, 0.2)'
                                    }}
                                  >
                                    {foodDeliveryForm.serviceImage ? 'Change Banner' : 'Upload Banner'}
                                  </label>
                                </div>
                              </div>

                              {/* Service Name Input */}
                              <div style={{ flex: 1, minWidth: '250px' }}>
                                <div className="form-field">
                                  <label>Service Name</label>
                                  <p style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.5rem' }}>
                                    This is the name customers will see when browsing for items.
                                  </p>
                                  <input
                                    type="text"
                                    className="form-input"
                                    placeholder="e.g. Hexa Burgers"
                                    value={foodDeliveryForm.serviceName || ""}
                                    onChange={(e) => setFoodDeliveryForm({ ...foodDeliveryForm, serviceName: e.target.value })}
                                    style={{ width: '100%' }}
                                  />
                                   <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    <Info size={16} />
                                    Note: These details cannot be changed after submission.
                                  </p>
                                </div>
                              </div>

                            </div>
                          </div>

                          {/* Contact Fields Grid - NOW AT TOP */}
                          <div className="contact-fields-grid">
                            <div className="form-field">
                              <label>Delivery Hours (7 AM - 6 PM)</label>
                              <div className="time-inputs-row">
                                <input
                                  type="time"
                                  min="07:00"
                                  max="18:00"
                                  className="form-input"
                                  onChange={(e) => {
                                      const currentEnd = foodDeliveryForm.deliveryHours ? foodDeliveryForm.deliveryHours.split(" - ")[1] : "";
                                      setFoodDeliveryForm({ ...foodDeliveryForm, deliveryHours: `${e.target.value} - ${currentEnd}` });
                                  }}
                                  required
                                />
                                <span>to</span>
                                <input
                                  type="time"
                                  min="07:00"
                                  max="18:00"
                                  className="form-input"
                                    onChange={(e) => {
                                      const currentStart = foodDeliveryForm.deliveryHours ? foodDeliveryForm.deliveryHours.split(" - ")[0] : "";
                                      setFoodDeliveryForm({ ...foodDeliveryForm, deliveryHours: `${currentStart} - ${e.target.value}` });
                                  }}
                                  required
                                />
                              </div>
                            </div>
                            
                            <div className="form-field">
                              <label>Contact Number</label>
                              <div className="time-inputs-row">
                                <input
                                  type="tel"
                                  className="form-input"
                                  placeholder="Phone Number"
                                  value={foodDeliveryForm.contactNumber}
                                  onChange={(e) => setFoodDeliveryForm({ ...foodDeliveryForm, contactNumber: e.target.value })}
                                  required
                                />
                              </div>
                            </div>
                          </div>

                          {/* Menu Items Section */}
                          <div className="menu-items-section">
                            <div className="form-field">
                              <div className="menu-items-header">
                                <label>Items List</label>
                                <button type="button" className="small-btn" onClick={addMenuItem}>+ Add Item</button>
                              </div>
                              
                              {foodDeliveryForm.menuItems.length === 0 && (
                                <p className="menu-items-empty">No items added yet. Click "+ Add Item" to add your first menu item.</p>
                              )}

                              <div className="menu-items-list">
                                {foodDeliveryForm.menuItems.map((item, index) => (
                                  <div key={index} className="menu-item-card">
                                    <div className="menu-item-card-header">
                                      <span>Item #{index + 1}</span>
                                      <button type="button" className="remove-btn" onClick={() => removeMenuItem(index)}>Remove</button>
                                    </div>
                                    
                                    <div className="menu-item-grid">
                                      {/* Left Col: Image Preview & Upload */}
                                      <div className="menu-item-image-col">
                                        <div className="menu-item-preview">
                                          {item.imageFile ? (
                                            <img src={URL.createObjectURL(item.imageFile)} alt="Preview" />
                                          ) : (
                                            <div className="preview-placeholder">
                                              <span>No Image</span>
                                            </div>
                                          )}
                                        </div>
                                        <div className="file-input-wrapper compact">
                                          <input
                                            type="file"
                                            id={`menu-item-img-${index}`}
                                            className="file-input"
                                            accept="image/png, image/jpeg, image/jpg"
                                            onChange={(e) => handleMenuItemChange(index, 'imageFile', e.target.files[0])}
                                          />
                                          <label htmlFor={`menu-item-img-${index}`} className="file-input-label">
                                            {item.imageFile ? 'Change' : 'Upload'}
                                          </label>
                                        </div>
                                      </div>

                                      {/* Right Col: Inputs */}
                                      <div className="menu-item-inputs-col">
                                        <input
                                          type="text"
                                          className="form-input"
                                          placeholder="Item Name"
                                          value={item.name}
                                          onChange={(e) => handleMenuItemChange(index, 'name', e.target.value)}
                                          required
                                        />
                                        <input
                                          type="number"
                                          className="form-input"
                                          placeholder="Price (EGP)"
                                          value={item.price || ''}
                                          onChange={(e) => handleMenuItemChange(index, 'price', e.target.value)}
                                          required
                                          min="0"
                                        />
                                        <input
                                          type="text"
                                          className="form-input"
                                          placeholder="Description"
                                          value={item.description}
                                          onChange={(e) => handleMenuItemChange(index, 'description', e.target.value)}
                                          required
                                        />
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Bottom Section: Cost Estimate + Submit Button side-by-side */}
                          <div className="bottom-section-flex">
                            {/* Cost Estimate Alert */}
                            {foodDeliveryForm.boothId && (() => {
                              const selectedBooth = accepted.find(b => b.id === foodDeliveryForm.boothId);
                              if (!selectedBooth) return null;

                              const weeks = parseInt(selectedBooth.duration || 1);
                              
                              // Determine End Date
                              let endDate;
                              if (selectedBooth.endDate) {
                                  endDate = new Date(selectedBooth.endDate);
                              } else {
                                  const startDate = new Date(selectedBooth.date);
                                  endDate = new Date(startDate);
                                  endDate.setDate(startDate.getDate() + (weeks * 7));
                              }

                              // Calculate Remaining Days
                              const now = new Date();
                              const diffTime = endDate - now;
                              const remainingDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                              const effectiveDays = remainingDays > 0 ? remainingDays : 0;
                              const cost = effectiveDays * 150;

                              return (
                                <div className="cost-estimate-alert">
                                  <div className="cost-estimate-row">
                                    <span className="cost-estimate-label">Estimated Cost ({effectiveDays} remaining days):</span>
                                    <strong className="cost-estimate-value">{cost} EGP</strong>
                                  </div>
                                  <small className="cost-estimate-note">
                                    Fee is payable upon approval (150 EGP/day for remaining duration).
                                  </small>
                                </div>
                              );
                            })()}
                            
                            <div className="form-actions">
                              <button type="submit" className="primary-btn" disabled={isSubmitting}>
                                {isSubmitting ? "Submitting..." : "Submit Application"}
                              </button>
                            </div>
                          </div>
                </form>
          </div>
        )}
        </main>
        {canHaveWallet && (
          <WalletModal
            isOpen={isWalletModalOpen}
            onClose={() => setIsWalletModalOpen(false)}
            onWalletUpdate={() => fetchBalance()}
          />
        )}
      {/* --- NEW: Profile Modal --- */}
      {isProfileModalOpen && createPortal(
        <div className="profile-modal-overlay" onClick={() => setIsProfileModalOpen(false)}>
          <div className="profile-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="profile-modal-header">
              <h3>User Profile</h3>
              <button className="profile-modal-close" onClick={() => setIsProfileModalOpen(false)}>&times;</button>
            </div>
            <div className="profile-modal-body">
              <div className="profile-details-section">
                <div className="profile-detail-item">
                  <span>Company Name</span>
                  <strong>{user?.vendorProfile?.companyName || user?.firstName || 'Vendor'}</strong>
                </div>
                <div className="profile-detail-item">
                  <span>Email</span>
                  <strong>{user.email}</strong>
                </div>
                <div className="profile-detail-item">
                  <span>Role</span>
                  <strong className="profile-role-badge">{user.role}</strong>
                </div>
              </div>

              {user.role === 'vendor' && user.vendorProfile && (
                <div className="vendor-docs-section">
                  <h4>Vendor Documents</h4>
                  <div className="vendor-docs-grid">
                    {user.vendorProfile.logo && (
                      <div className="vendor-doc-item" onClick={() => handleViewImage(user.vendorProfile.logo)}>
                        <img src={user.vendorProfile.logo} alt="Company Logo" />
                        <p>Company Logo</p>
                      </div>
                    )}
                    {user.vendorProfile.taxCard && (
                      <div className="vendor-doc-item" onClick={() => handleViewImage(user.vendorProfile.taxCard)}>
                        <img src={user.vendorProfile.taxCard} alt="Tax Card" />
                        <p>Tax Card</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="profile-modal-footer">
              <button className="pd-logout-btn" onClick={handleLogout}>Logout</button>
            </div>
          </div>
        </div>,
        document.body
      )}

        {isModalOpen && createPortal(
          <div className="image-modal-overlay" onClick={handleCloseModal}>
            <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
              <img src={selectedImage} alt="Document Preview" className="modal-image" />
              <button onClick={handleCloseModal} className="close-modal-btn">&times;</button>
              <button
                onClick={() => handleDownload(selectedImage)}
                className="download-modal-btn"
              >
                <DownloadSimple size={20} />
                <span>Download</span>
              </button>
            </div>
          </div>,
          document.body
        )}
        {/* Confirm Modal (Vendor Dashboard) */}
        <ConfirmModal
          isOpen={showConfirmModal}
          onClose={closeConfirmModal}
          onConfirm={handleConfirmModal}
          title={confirmTitle}
          message={confirmMessage}
          confirmText={confirmText}
          cancelText={cancelText}
          type={confirmType}
        />
        {/* --- NEW ID VIEWER SIDEBAR --- */}
        {isIdSidebarOpen && createPortal(
          <>
            <div className="id-sidebar-overlay" onClick={() => setIsIdSidebarOpen(false)}></div>
            <div className="id-sidebar">
              <div className="id-sidebar-header">
                <h3>
                  Attendee IDs for{' '}
                  <strong>{appForIdViewer?.name || appForIdViewer?.location || 'Application'}</strong>
                </h3>
                <button className="id-sidebar-close" onClick={() => setIsIdSidebarOpen(false)}>
                  <X size={20} weight="bold" />
                </button>
              </div>
              <div className="id-sidebar-body">
                {(appForIdViewer?.attendees || [])
                  .filter(att => att.idImage)
                  .map((attendee, idx) => (
                    <div key={idx} className="id-sidebar-item" onClick={() => handleViewImage(attendee.idImage)}>
                      <img src={attendee.idImage} alt={`ID for ${attendee.name}`} className="id-sidebar-thumbnail" />
                      <div className="id-sidebar-info">
                        <span className="id-sidebar-name">{attendee.name}</span>
                        <span className="id-sidebar-email">{attendee.email}</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </>,
          document.body
        )}
      </div>
      {/* --- NEW: Terms & Conditions Modal --- */}
      {showTermsModal && createPortal(
        <div className="terms-modal-overlay" onClick={handleCloseTermsModal}>
          <div className="terms-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="terms-modal-header">
              <h3>{termsModalContent.title}</h3>
              <button className="terms-modal-close" onClick={handleCloseTermsModal}>
                &times;
              </button>
            </div>
            <div className="terms-modal-body">
              <p>{termsModalContent.content}</p>
            </div>
          </div>
        </div>,
        document.body
      )}
      
      {/* View Menu Modal */}
      {viewMenuApp && createPortal(
        <div className="modal-overlay" onClick={() => setViewMenuApp(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px', width: '90%', maxHeight: '85vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', position: 'sticky', top: 0, background: '#112240', paddingBottom: '1rem', borderBottom: '1px solid #233554', zIndex: 10 }}>
              <h3 style={{ margin: 0, color: '#e6f1ff' }}>Menu for {viewMenuApp.booth?.location || "Booth"}</h3>
              <button 
                onClick={() => setViewMenuApp(null)} 
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="menu-items-review-list">
              {viewMenuApp.menuItems?.length > 0 ? (
                viewMenuApp.menuItems.map((item, idx) => (
                  <div key={idx} style={{ 
                      display: 'flex', 
                      gap: '20px', 
                      marginBottom: '15px', 
                      background: 'rgba(255, 255, 255, 0.03)', 
                      padding: '15px', 
                      borderRadius: '8px', 
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      alignItems: 'stretch',
                      position: 'relative',
                      height: '170px'
                  }}>
                    <div style={{ flexShrink: 0, width: '120px', position: 'relative', opacity: item.available === false ? 0.6 : 1 }}>
                       {/* Unavailable Overlay on Image */}
                       {item.available === false && (
                         <div style={{ 
                             position: 'absolute', 
                             top: '50%', 
                             left: '50%', 
                             transform: 'translate(-50%, -50%)',
                             background: 'rgba(15, 23, 42, 0.9)', 
                             color: '#e2e8f0', 
                             padding: '4px 8px', 
                             borderRadius: '4px', 
                             fontSize: '0.75rem', 
                             fontWeight: 'bold', 
                             zIndex: 10,
                             whiteSpace: 'nowrap',
                             boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
                         }}>
                           Unavailable
                         </div>
                       )}

                       <img 
                         src={item.image} 
                         alt={item.name} 
                         style={{ width: '100%', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.05)', height: '100%', objectFit: 'cover', filter: item.available === false ? 'grayscale(100%)' : 'none' }}
                         onError={(e) => e.target.src = "https://via.placeholder.com/140?text=No+Img"}
                       />
                    </div>
                     <div style={{ flex: 1, paddingRight: '1rem', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                       <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', opacity: item.available === false ? 0.6 : 1 }}>
                         <h4 style={{ margin: '0 0 8px 0', color: '#e2e8f0', fontSize: '1.1rem' }}>{item.name}</h4>
                         <span style={{ color: '#64ffda', fontWeight: 'bold', whiteSpace: 'nowrap', marginLeft: '10px' }}>{item.price} EGP</span>
                       </div>
                       <p style={{ 
                           margin: 0, 
                           color: '#cbd5e1', 
                           fontSize: '0.9rem', 
                           lineHeight: '1.5', 
                           marginBottom: '1rem',
                           display: '-webkit-box',
                           WebkitLineClamp: 3,
                           WebkitBoxOrient: 'vertical',
                           overflow: 'hidden',
                           opacity: item.available === false ? 0.6 : 1
                       }}>{item.description}</p>
                     
                       <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: 'auto' }}>
                            <button 
                                onClick={() => handleToggleAvailability(item._id)}
                                style={{ 
                                    background: item.available === false ? 'linear-gradient(135deg, #64ffda 0%, #4cd7ba 100%)' : '#f59e0b', 
                                    border: 'none', 
                                    borderRadius: '4px', 
                                    padding: '6px 12px', 
                                    cursor: 'pointer', 
                                    color: '#0a192f',
                                    fontSize: '0.85rem',
                                    fontWeight: '600',
                                    whiteSpace: 'nowrap',
                                    minWidth: 'auto',
                                    boxShadow: item.available === false ? '0 4px 6px rgba(100, 255, 218, 0.2)' : 'none'
                                }}
                            >
                                {item.available === false ? "Make Available" : "Make Unavailable"}
                            </button>
                            <button 
                                onClick={() => handleRemoveMenuItemFromModal(item._id)}
                                style={{ 
                                    background: 'rgba(239, 68, 68, 0.1)', 
                                    border: '1px solid #ef4444', 
                                    borderRadius: '4px', 
                                    padding: '6px 12px', 
                                    cursor: 'pointer', 
                                    color: '#ef4444',
                                    fontSize: '0.85rem',
                                    fontWeight: '600',
                                    whiteSpace: 'nowrap',
                                    minWidth: 'auto'
                                }}
                            >
                                Delete Item
                            </button>
                       </div>
                     </div>
                  </div>
                ))
              ) : (
                <p style={{ color: '#94a3b8', textAlign: 'center', fontStyle: 'italic' }}>No menu items yet.</p>
              )}
            </div>

            {/* Add New Item Form */}
            <div style={{ marginTop: '2rem', borderTop: '1px solid #233554', paddingTop: '1.5rem' }}>
                <h4 style={{ color: '#64ffda', marginTop: 0, marginBottom: '1rem' }}>Add New Item</h4>
                <form onSubmit={handleAddNewMenuItem}>
                    <div className="form-grid" style={{ gridTemplateColumns: '1fr', gap: '10px' }}>
                         <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: '15px' }}>
                            <div className="file-input-wrapper compact" style={{ height: '100%' }}>
                                <input
                                type="file"
                                id="new-item-img-modal"
                                className="file-input"
                                accept="image/png, image/jpeg, image/jpg"
                                onChange={(e) => setNewMenuItem({ ...newMenuItem, imageFile: e.target.files[0] })}
                                />
                                <label htmlFor="new-item-img-modal" className="file-input-label" style={{ width: '100%', height: '100%', padding: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                                    {newMenuItem.imageFile ? <img src={URL.createObjectURL(newMenuItem.imageFile)} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }} alt="Preview" /> : <Upload size={20} />}
                                </label>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="Item Name"
                                    value={newMenuItem.name}
                                    onChange={(e) => setNewMenuItem({ ...newMenuItem, name: e.target.value })}
                                    required
                                />
                                <input
                                    type="number"
                                    className="form-input"
                                    placeholder="Price (EGP)"
                                    value={newMenuItem.price}
                                    onChange={(e) => setNewMenuItem({ ...newMenuItem, price: e.target.value })}
                                    required
                                    min="0"
                                />
                            </div>
                         </div>
                         <input
                            type="text"
                            className="form-input"
                            placeholder="Description"
                            value={newMenuItem.description}
                            onChange={(e) => setNewMenuItem({ ...newMenuItem, description: e.target.value })}
                            required
                            style={{ width: '100%' }}
                        />
                         <button type="submit" className="primary-btn" style={{ width: '100%', marginTop: '10px' }}>Add Item</button>
                    </div>
                </form>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
export default VendorDashboard;