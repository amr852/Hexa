import express from 'express';
import { getAttendeesReport, getReportFilterOptions, getSalesReport, getSalesBreakdownByType } from '../controllers/EventsReportController.js';
import { authMiddleware, isEventsOffice } from '../middleware/auth.js';

const router = express.Router();

// GET /api/reports/attendees
router.get('/attendees', authMiddleware, isEventsOffice, getAttendeesReport);

// GET /api/reports/filter-options
router.get('/filter-options', authMiddleware, isEventsOffice, getReportFilterOptions);


// GET /api/reports/sales
router.get('/sales', authMiddleware, isEventsOffice, getSalesReport);


// GET /api/reports/sales/breakdown
router.get('/sales/breakdown', authMiddleware, isEventsOffice, getSalesBreakdownByType);

export default router;