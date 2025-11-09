import {Router} from 'express';
import { createSession, getAllSessions, getSessionById, updateSession, deleteSession, registerToAttendSession,
    cancelAttendance } from '../controllers/GymSessionController.js';
import { authMiddleware, isEventsOffice, isRegistrant } from '../middleware/auth.js';
const router=Router();

router.post('/',authMiddleware,isEventsOffice,createSession);
router.get('/',authMiddleware,getAllSessions);
router.get('/:id', authMiddleware,getSessionById);
router.put('/:id',authMiddleware,isEventsOffice,updateSession);
router.delete('/:id',authMiddleware,isEventsOffice,deleteSession);
router.route('/:id/register').post(authMiddleware, isRegistrant, registerToAttendSession).delete(authMiddleware, isRegistrant, cancelAttendance);

export default router;