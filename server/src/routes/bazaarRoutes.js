import {Router} from 'express';
import { createBazaar, updateBazaar, getAllBazaar, getBazaarById, deleteBazaar} from '../controllers/BazaarController.js';
import { authMiddleware, isEventsOffice } from '../middleware/auth.js'
const router= new Router();


router.post('/',authMiddleware,isEventsOffice,createBazaar)
router.get('/',authMiddleware,getAllBazaar)
router.get('/:id',authMiddleware,getBazaarById)
router.put('/:id',authMiddleware,isEventsOffice,updateBazaar)
router.delete('/:id',authMiddleware,isEventsOffice,deleteBazaar)

export default router;