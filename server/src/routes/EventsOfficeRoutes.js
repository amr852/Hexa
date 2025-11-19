import { Router } from "express";
import {createConference ,getAllConferences ,getConference ,updateConference ,deleteConference} from "../controllers/ConferencesController.js";
import { getWorkshops, getBooths, getVendorApplications, deleteEvent, archiveEvent, getArchivedEvents, exportEventRegistrations, getPendingVendorApplications } from "../controllers/EventOfficeController.js";
import { authMiddleware, isEventsOffice } from "../middleware/auth.js";
import workshopStatusRoutes from './workshopRoutes.js'; // Import the workshop status routes
import { acceptApplication, rejectApplication, } from '../controllers/VendorApplicationStatusController.js';
import { getLoyaltyProgramApplications, reviewLoyaltyProgramApplication } from '../controllers/LoyaltyProgramAdminController.js';
 

const router = Router();

router.get('/vendor-applications/pending', authMiddleware, isEventsOffice, getPendingVendorApplications);
router.get('/loyalty-program/applications', authMiddleware, isEventsOffice, getLoyaltyProgramApplications);
router.put('/loyalty-program/applications/:applicationId/review', authMiddleware, isEventsOffice, reviewLoyaltyProgramApplication);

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

// Generic route for Events Office to delete any event
router.delete('/events/:id', authMiddleware, isEventsOffice, deleteEvent);
router.put('/events/:id/archive', authMiddleware, isEventsOffice, archiveEvent);

// Route to export event registrations to XLSX
router.get('/events/:id/registrations/export', authMiddleware, isEventsOffice, exportEventRegistrations);

// Route to get all archived events
router.get('/events/archived', authMiddleware, isEventsOffice, getArchivedEvents);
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



export default router;