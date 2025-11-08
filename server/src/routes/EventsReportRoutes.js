import express from 'express';
import { getAttendeesReport, getReportFilterOptions } from '../controllers/EventsReportController.js';
import { authMiddleware, isEventsOffice } from '../middleware/auth.js';

const router = express.Router();

// GET /api/reports/attendees
router.get('/attendees', authMiddleware, isEventsOffice, getAttendeesReport);

// GET /api/reports/filter-options
router.get('/filter-options', authMiddleware, isEventsOffice, getReportFilterOptions);

export default router;