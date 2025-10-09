import { Router } from 'express';
import authRoutes from './auth.routes.js';
import adminRoutes from './adminRoutes.js';
import userRoutes from './userRoutes.js';
import professorRoutes from './professorRoutes.js';
import studentRoutes from './studentRoutes.js';
// import eventRoutes from './events.routes.js';


const router = Router();

// API health check
router.get('/', (req, res) => {
  res.json({ status: 'API is running' });
});

router.use('/auth', authRoutes);
router.use("/admin", adminRoutes);

// router.use('/events', eventRoutes);
router.use('/users', userRoutes);
router.use('/professor', professorRoutes);
router.use('/student', studentRoutes);

export default router;