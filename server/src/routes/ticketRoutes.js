import express from 'express';
import { getMyTickets, getAllTickets, createTicket, addTicketMessage, getTicketDetails, updateTicketStatus, assignTicketToSelf, getTicketCountForStaff } from '../controllers/ticketController.js';
import { authMiddleware, isEventsOffice } from '../middleware/auth.js';

const router = express.Router();

router.get('/my-tickets', authMiddleware, getMyTickets);
router.get('/all', authMiddleware, isEventsOffice, getAllTickets);

// ✅ NEW: Route to get the ticket count for staff
router.get('/count', authMiddleware, isEventsOffice, getTicketCountForStaff);

// ✅ NEW: Create a ticket
router.post('/', authMiddleware, createTicket);

// ✅ NEW ROUTES
router.get('/:ticketId', authMiddleware, getTicketDetails); // Get chat history
router.post('/:ticketId/message', authMiddleware, addTicketMessage); // Send a message

// ✅ NEW: Route to update a ticket's status
router.put('/:ticketId/status', authMiddleware, isEventsOffice, updateTicketStatus);
// ✅ NEW: Route for a staff member to assign a ticket to themselves
router.put('/:ticketId/assign', authMiddleware, isEventsOffice, assignTicketToSelf);

export default router;