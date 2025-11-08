import { Router } from 'express';
import { authMiddleware, isVendor } from '../middleware/auth.js';
import {
  getUpcomingBazaars,
  applyToBazaar,
  applyForBooth,
  getMyApplications,
  getMyAcceptedParticipations,
  getVendorUploads // Import the new controller function
} from '../controllers/vendorController.js';



const router = Router();

// All routes require authentication and vendor role
router.use(authMiddleware, isVendor);

// GET /api/vendor/bazaars - List all upcoming/published bazaars
router.get('/bazaars', getUpcomingBazaars);

// POST /api/vendor/apply-bazaar - Apply to join a bazaar
router.post('/apply-bazaar', applyToBazaar);

// POST /api/vendor/apply-booth - Apply for standalone booth
router.post('/apply-booth', applyForBooth);

// GET /api/vendor/requests - Get vendor's pending/rejected applications
router.get('/requests', getMyApplications);

// GET /api/vendor/accepted - Get vendor's accepted participations
router.get('/accepted', getMyAcceptedParticipations);

// GET /api/vendor/uploads - Get all documents uploaded by the vendor
router.get('/uploads', getVendorUploads);




export default router;
