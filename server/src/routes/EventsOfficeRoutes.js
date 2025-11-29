import { Router } from "express";
import {createConference ,getAllConferences ,getConference ,updateConference ,deleteConference} from "../controllers/ConferencesController.js";
import { getWorkshops, getBooths, getVendorApplications, deleteEvent, getEventById, getAllVendors, sendQRCodeToVendor, getArchivedEvents, getPendingVendorApplications, updateApplicationsPollStatus, getReservedBoothLocations, archiveEvent, exportEventRegistrations } from "../controllers/EventOfficeController.js";
import { authMiddleware, isEventsOffice } from "../middleware/auth.js";
import { acceptApplication, rejectApplication } from "../controllers/VendorApplicationStatusController.js";
import workshopStatusRoutes from './workshopRoutes.js'; // Import the workshop status routes
import VendorApplication from "../models/vendorApplication.js";


const router = Router();


router.delete("/conference/:id", authMiddleware, isEventsOffice, deleteConference);
router.patch("/conference/:id", authMiddleware, isEventsOffice, updateConference);
router.get("/conference", authMiddleware, getAllConferences);
router.get("/conference/:id", authMiddleware, getConference);
router.post("/conference", authMiddleware, isEventsOffice, createConference);

router.get('/workshops', authMiddleware, getWorkshops);
router.get('/booths', authMiddleware, getBooths);

// Mount the workshop status routes (accept, reject, request-edits) under the /workshops path
router.use('/workshops', workshopStatusRoutes);

// Routes for managing vendor applications
router.get('/vendor-applications', authMiddleware, isEventsOffice, getVendorApplications);
router.put('/vendor-applications/:appId/accept', authMiddleware, isEventsOffice, acceptApplication);
router.put('/vendor-applications/:appId/reject', authMiddleware, isEventsOffice, rejectApplication);
router.get('/vendor-applications/pending', authMiddleware, isEventsOffice, getPendingVendorApplications);
router.put('/vendor-applications/update-poll-status', authMiddleware, isEventsOffice, updateApplicationsPollStatus);

// Generic route for Events Office to delete any event
router.delete('/events/:id', authMiddleware, isEventsOffice, deleteEvent);
// Handle more specific event list endpoints before the param route
router.get('/events/archived', authMiddleware, isEventsOffice, getArchivedEvents);
router.put('/events/:id/archive', authMiddleware, isEventsOffice, archiveEvent);
router.get('/events/:id', getEventById); // Generic public route to get any event by ID

router.get('/events/:id/registrations/export', authMiddleware, isEventsOffice, exportEventRegistrations);

// Route to get all registered vendors
router.get('/vendors', authMiddleware, isEventsOffice, getAllVendors);

// Route to get all reserved booth locations from the Event model
router.get('/booths/reserved-locations', authMiddleware, getReservedBoothLocations);

router.get("/search", async (req, res, next) => {
  try {
    const { q, type } = req.query;
    const filter = {};

    // Match title (event name)
    if (q) {
      filter.title = { $regex: q, $options: "i" }; // case-insensitive match
    }

    // Filter by type (conference, workshop, etc.)
    if (type) {
      filter.type = type;
    }

    // Populate organizer name if needed (if stored in User model)
    const events = await Event.find(filter).populate("organizer", "name");

    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
});


// Get vendor applications by status
router.get('/vendor-applications/accepted', async (req, res) => {
  try {
    // Fetch applications with populated vendor and event details
    const applications = await VendorApplication.find({
      status: { $in: ['confirmed', 'accepted'] }
    })
      .populate('vendor', 'name email vendorProfile')  // ← Added vendorProfile
      .populate('bazaar', 'title date location')
      .sort({ appliedAt: -1 });

    res.json({
      message: 'Vendor applications fetched successfully',
      applications
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Send QR code to a vendor
router.post('/vendor-applications/:id/send-qr', async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log('Attempting to send QR code for application:', id);
    
    const result = await sendQRCodeToVendor(id);
    
    res.json({
      success: true,
      message: `QR code sent to ${result.vendorName} (${result.vendorEmail})`
    });
  } catch (error) {
    console.error('Error in send-qr endpoint:', error);
    
    res.status(500).json({ 
      success: false, 
      error: error.message,
      message: error.message
    });
  }
});

export default router;