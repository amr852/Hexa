import {Router} from 'express';
import { createBazaar, updateBazaar, getAllBazaar, getBazaarById, deleteBazaar} from '../controllers/BazaarController.js';

const router= new Router();

router.post('/',createBazaar)
router.get('/',getAllBazaar)
router.get('/:id',getBazaarById)
router.put('/:id',updateBazaar)
router.delete('/:id',deleteBazaar)

export default router;