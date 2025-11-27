import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  DownloadSimple,
  Image,
  IdentificationCard,
  X
} from "phosphor-react";
import "./AllVendors.css";
import Sidebar from "../../components/Sidebar"; // Import Sidebar
import Header from "../../components/Header"; // Import Header

const AllVendors = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // --- State for Header & Sidebar ---
  const [showSidebar, setShowSidebar] = useState(false);
  const user = JSON.parse(localStorage.getItem("user"));
  const userRole = localStorage.getItem("userRole");

  // --- State for Modals ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedVendor, setSelectedVendor] = useState(null); // For the new attendee modal
  const token = localStorage.getItem("token");

  const fetchAllVendors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // This new endpoint will fetch all users with the 'vendor' role.
      const res = await axios.get(
        "http://localhost:3000/api/events-office/vendors",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setVendors(res.data.vendors || []);
    } catch (err) {
      console.error("Error fetching vendors:", err);
      const errorMessage = err.response?.data?.message || "Failed to fetch vendors. Please try again.";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchAllVendors();
  }, [fetchAllVendors]);

  // Listen for the global sidebar toggle event from the Header
  useEffect(() => {
    const handleToggle = () => setShowSidebar((prev) => !prev);
    window.addEventListener("toggleSidebar", handleToggle);
    return () => window.removeEventListener("toggleSidebar", handleToggle);
  }, []);

  const handleViewImage = (imageUrl) => {
    setSelectedImage(imageUrl);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedImage(null);
  };

  const openAttendeeModal = (vendor) => {
    setSelectedVendor(vendor);
  };

  const closeAttendeeModal = () => {
    setSelectedVendor(null);
  };

  const handleDownload = async (imageUrl) => {
    if (!imageUrl) return;
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      
      // Extract filename from URL or use a default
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

  if (loading) {
    return <div className="all-vendors-container"><h2>Loading Vendors...</h2></div>;
  }

  if (error) {
    return <div className="all-vendors-container error-message"><h2>Error</h2><p>{error}</p></div>;
  }

  return (
    <div className="pd-root all-vendors-container"> {/* Use pd-root for consistency */}
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role={userRole || "events_office"}
      />
      <Header />

      <main className="pd-main"> {/* Use pd-main for consistent padding */}
        <button className="back-to-dash-btn" onClick={() => navigate(-1)}>
          &larr; Back
        </button>
        <h1>All Registered Vendors</h1>
        <p>A complete list of all vendors registered in the system.</p>

        {vendors.length === 0 ? (
          <div className="empty-state-card">
            <h3>No vendors found.</h3>
          </div>
        ) : (
          <div className="vendors-grid">
            {vendors.map((vendor) => (
              <div key={vendor._id} className="vendor-card-item">
                <div className="vendor-card-header">
                  <img
                    src={
                      vendor.vendorProfile?.logo ||
                      "https://via.placeholder.com/80"
                    }
                    alt={`${vendor.vendorProfile?.companyName} Logo`}
                    className="vendor-logo"
                  />
                  <div className="vendor-info">
                    <h3 className="company-name">
                      {vendor.vendorProfile?.companyName}
                    </h3>
                    <a
                      href={`mailto:${vendor.email}`}
                      className="vendor-email-link"
                    >
                      {vendor.email}
                    </a>
                  </div>
                </div>
                <div className="vendor-documents">
                  <h4>Documents</h4>
                  {vendor.vendorProfile?.taxCard && (
                    <button
                      onClick={() =>
                        handleViewImage(vendor.vendorProfile.taxCard)
                      }
                      className="document-link"
                    >
                      <Image size={20} />
                      <span>View Tax Card</span>
                    </button>
                  )}
                  {vendor.vendorProfile?.logo && (
                    <button
                      onClick={() => handleViewImage(vendor.vendorProfile.logo)}
                      className="document-link"
                    >
                      <Image size={20} />
                      <span>View Logo</span>
                    </button>
                  )}
                </div>
                {/* Attendee IDs Section */}
                {vendor.applications && vendor.applications.length > 0 && (
                  <div className="vendor-actions-footer">
                    <button
                      className="document-link"
                      onClick={() => openAttendeeModal(vendor)}
                    >
                      <IdentificationCard size={20} />
                      <span>Attendee IDs</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Attendee IDs Modal */}
        {selectedVendor && (
          <div className="id-sidebar-overlay" onClick={closeAttendeeModal}>
            <div className="id-sidebar" onClick={(e) => e.stopPropagation()}>
              <button className="id-sidebar-close" onClick={closeAttendeeModal}>
                <X size={20} />
              </button>
              <h3>
                Attendee IDs for{" "}
                <strong>{selectedVendor.vendorProfile?.companyName}</strong>
              </h3>
              <div className="attendee-modal-body">
                {selectedVendor.applications.map((app) => (
                  <div key={app._id} className="attendee-app-group">
                    <h5 className="app-group-title">
                      {app.applicationType === "bazaar"
                        ? `Bazaar: ${app.bazaar?.title || "N/A"}`
                        : `Booth: ${app.location}`}
                    </h5>
                    <div className="attendee-id-grid">
                      {app.attendees
                        .filter((att) => att.idImage)
                        .map((attendee, idx) => (
                          <div
                            key={`${app._id}-${idx}`}
                            className="attendee-id-item"
                            onClick={() => handleViewImage(attendee.idImage)}
                          >
                            <img
                              src={attendee.idImage}
                              alt={`ID for ${attendee.name}`}
                              className="attendee-id-thumbnail"
                            />
                            <div className="attendee-id-info">
                              <span className="attendee-name">
                                {attendee.name}
                              </span>
                              <span className="attendee-email-link">
                                {attendee.email}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {isModalOpen && (
          <div className="image-modal-overlay" onClick={handleCloseModal}>
            <div
              className="image-modal-content"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={selectedImage}
                alt="Vendor Document Preview"
                className="modal-image"
              />
              <button onClick={handleCloseModal} className="close-modal-btn">
                &times;
              </button>
              <button
                onClick={() => handleDownload(selectedImage)}
                className="download-modal-btn"
              >
                <DownloadSimple size={20} />
                <span>Download</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AllVendors;
