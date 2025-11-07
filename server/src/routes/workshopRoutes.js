import express from 'express';

import { acceptWorkshop, rejectWorkshop, requestWorkshopEdits } from '../controllers/WorkshopStatusController.js';
import { isEventsOffice,authMiddleware } from '../middleware/auth.js';
const router = express.Router()

router.put('/:id/accept',authMiddleware,isEventsOffice,acceptWorkshop);
router.put('/:id/reject',authMiddleware,isEventsOffice,rejectWorkshop);
router.put('/:id/request-edits',authMiddleware,isEventsOffice,requestWorkshopEdits);

export default router;