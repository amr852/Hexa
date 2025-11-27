import { Router } from 'express';
import { authMiddleware, isVendor } from '../middleware/auth.js';
import upload from '../middleware/upload.js'; // ✅ Import multer middleware
import {
  getUpcomingBazaars,
  applyToBazaar,
  applyForBooth,
  getMyApplications,
  getMyAcceptedParticipations,
  getVendorUploads, // Import the new controller function
  cancelParticipationRequest,
  applyToLoyaltyProgram,
  getLoyaltyProgramStatus,
  cancelLoyaltyProgram,
  addAttendeeIds,            // NEW
  getAttendeeIdsGrouped,     // NEW
  payWithWallet              // ✅ NEW
} from '../controllers/vendorController.js';



const router = Router();

// All routes require authentication and vendor role
router.use(authMiddleware, isVendor);

// GET /api/vendor/bazaars - List all upcoming/published bazaars
router.get('/bazaars', getUpcomingBazaars);

// POST /api/vendor/apply-bazaar - Apply to join a bazaar
router.post('/apply-bazaar', upload.array('attendeeIdImages', 5), applyToBazaar);

// POST /api/vendor/apply-booth - Apply for standalone booth
router.post('/apply-booth', upload.array('attendeeIdImages', 5), applyForBooth);

// GET /api/vendor/requests - Get vendor's pending/rejected applications
router.get('/requests', getMyApplications);

// GET /api/vendor/accepted - Get vendor's accepted participations
router.get('/accepted', getMyAcceptedParticipations);

// GET /api/vendor/uploads - Get all documents uploaded by the vendor
router.get('/uploads', getVendorUploads);

// DELETE /api/vendor/cancel-request/:applicationId - Cancel vendor participation request
router.delete('/cancel-request/:applicationId', cancelParticipationRequest);

// POST /api/vendor/apply-loyalty-program - Apply for GUC Loyalty Program
router.post('/apply-loyalty-program', applyToLoyaltyProgram);

// GET /api/vendor/loyalty-program-status - Get vendor's loyalty program application status
router.get('/loyalty-program-status', getLoyaltyProgramStatus);

// DELETE /api/vendor/cancel-loyalty-program - Cancel vendor's loyalty program participation
router.delete('/cancel-loyalty-program', cancelLoyaltyProgram);

// GET /api/vendor/applications/attendee-ids - Get all applications with attendee IDs grouped
router.get('/applications/attendee-ids', getAttendeeIdsGrouped);

// POST /api/vendor/applications/:id/attendee-ids - Save attendee IDs for an application
router.post('/applications/:id/attendee-ids', addAttendeeIds);

// POST /api/vendor/applications/:id/pay-with-wallet - Pay for an application using wallet
router.post('/applications/:id/pay-with-wallet', payWithWallet);

export default router;
