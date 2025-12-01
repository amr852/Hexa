// server/routes/studentRoutes.js

import express from "express";
import { authMiddleware, isStudent } from "../middleware/auth.js";
import { viewCourtsAvailability, reserveCourtSlot, viewMyReservations} from "../controllers/studentController.js";

const router = express.Router();

router.get('/courts/my-reservations', authMiddleware, isStudent, viewMyReservations);
router.get("/courts/availability", authMiddleware, isStudent, viewCourtsAvailability);
router.post("/courts/:courtId/slots/:slotId/reserve", authMiddleware, isStudent, reserveCourtSlot);
export default router;