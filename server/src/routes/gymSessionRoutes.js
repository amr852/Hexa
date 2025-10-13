import {Router} from 'express';
import { createSession, getAllSessions, getSessionById, updateSession, deleteSession } from '../controllers/GymSessionController.js';
import { authMiddleware, isEventsOffice } from '../middleware/auth.js';
const router=Router();

router.post('/',authMiddleware,isEventsOffice,createSession);
router.get('/',authMiddleware,getAllSessions);
router.get('/:id', authMiddleware,getSessionById);
router.put('/:id',authMiddleware,isEventsOffice,updateSession);
router.delete('/:id',authMiddleware,isEventsOffice,deleteSession);

export default router;