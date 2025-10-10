import { Router } from 'express';
import { createTrip, getTrips, getTripById, updateTrip, deleteTrip } from '../controllers/tripController.js';
import { authMiddleware, isEventsOffice } from '../middleware/auth.js';


const router = Router();

router.use(authMiddleware);

router.post('/', isEventsOffice, createTrip); 
router.get('/', getTrips); 
router.get('/:id', getTripById); 
router.patch('/:id', isEventsOffice, updateTrip); 
router.delete('/:id', isEventsOffice, deleteTrip); 

export default router;
