import express from 'express';

import { acceptWorkshop, rejectWorkshop, requestWorkshopEdits } from '../controllers/WorkshopStatusController.js';

const router = express.Router()

router.put('/:id/accept',acceptWorkshop);
router.put('/:id/reject',rejectWorkshop);
router.put('/id/request-edits',requestWorkshopEdits);

export default router;