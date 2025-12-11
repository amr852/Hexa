// server/routes/studentRoutes.js

import express from "express";
import { authMiddleware, isStudent } from "../middleware/auth.js";
import { viewCourtsAvailability, reserveCourtSlot, viewMyReservations} from "../controllers/studentController.js";
import { 
  registerForTicket, 
  getMyTickets, 
  getCurrentServing, 
  cancelTicket 
} from "../controllers/studentTicketController.js";

const router = express.Router();

// Court routes
router.get('/courts/my-reservations', authMiddleware, isStudent, viewMyReservations);
router.get("/courts/availability", authMiddleware, isStudent, viewCourtsAvailability);
router.post("/courts/:courtId/slots/:slotId/reserve", authMiddleware, isStudent, reserveCourtSlot);

// Ticket routes
router.post('/tickets/register', authMiddleware, isStudent, registerForTicket);
router.get('/tickets/my-tickets', authMiddleware, isStudent, getMyTickets);
router.get('/tickets/current-serving/:officeType', authMiddleware, isStudent, getCurrentServing);
router.delete('/tickets/cancel/:ticketId', authMiddleware, isStudent, cancelTicket);

export default router;