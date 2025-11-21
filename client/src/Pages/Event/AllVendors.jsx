import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { DownloadSimple, Image } from "phosphor-react";
import "./AllVendors.css";

const AllVendors = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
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

  const handleViewImage = (imageUrl) => {
    setSelectedImage(imageUrl);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedImage(null);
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
    <div className="all-vendors-container">
      <button className="back-btn" onClick={() => navigate(-1)}>
        ← Back
      </button>
      <h1>All Registered Vendors</h1>
      <p>A complete list of all vendors registered in the system.</p>

      {vendors.length === 0 ? (
        <div className="no-vendors">
          <h3>No vendors found.</h3>
        </div>
      ) : (
        <div className="vendors-grid">
          {vendors.map((vendor) => (
            <div key={vendor._id} className="vendor-card-item">
              <div className="vendor-card-header">
                <img 
                  src={vendor.vendorProfile?.logo || 'https://via.placeholder.com/150'} 
                  alt={`${vendor.vendorProfile?.companyName} Logo`} 
                  className="vendor-logo"
                />
                <div className="vendor-info">
                  <h3 className="company-name">{vendor.vendorProfile?.companyName}</h3>
                  <a href={`mailto:${vendor.email}`} className="vendor-email">{vendor.email}</a>
                </div>
              </div>
              <div className="vendor-documents">
                <h4>Documents</h4>
                {vendor.vendorProfile?.taxCard && (
                  <button
                    onClick={() => handleViewImage(vendor.vendorProfile.taxCard)}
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
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="image-modal-overlay" onClick={handleCloseModal}>
          <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
            <img src={selectedImage} alt="Vendor Document Preview" className="modal-image" />
            <button onClick={handleCloseModal} className="close-modal-btn">&times;</button>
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
    </div>
  );
};

export default AllVendors;
