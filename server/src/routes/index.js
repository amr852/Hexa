import { Router } from 'express';
import authRoutes from './auth.routes.js';
import adminRoutes from './adminRoutes.js';
import eventsOfficeRoutes from './EventsOfficeRoutes.js';
import gymSessionRoutes from './gymSessionRoutes.js';
import tripsRoutes from './tripsRoutes.js';
import bazaarRoutes from './bazaarRoutes.js';
import workshopRoutes from './workshopRoutes.js';
// Import other route files as you create them
// import eventRoutes from './events.routes.js';
// import userRoutes from './users.routes.js';

const router = Router();

// API health check
router.get('/', (req, res) => {
  res.json({ status: 'API is running' });
});

router.use('/auth', authRoutes);
router.use("/admin", adminRoutes);
router.use("/events-office", eventsOfficeRoutes);
router.use('/gym-sessions',gymSessionRoutes);
router.use("/trips", tripsRoutes);
router.use("/bazaar", bazaarRoutes)
router.use("/workshop",workshopRoutes);


// router.use('/events', eventRoutes);
// router.use('/users', userRoutes);


export default router;