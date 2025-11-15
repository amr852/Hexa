// server/routes/studentRoutes.js

import express from "express";
import { authMiddleware, isStudent } from "../middleware/auth.js";
import { viewCourtsAvailability, reserveCourtSlot} from "../controllers/studentController.js";

const router = express.Router();

// This route is correct for the frontend's API call: /api/student/courts/availability
router.get("/courts/availability", authMiddleware, isStudent, viewCourtsAvailability);
router.post("/courts/:courtId/slots/:slotId/reserve", authMiddleware, isStudent, reserveCourtSlot);
export default router;