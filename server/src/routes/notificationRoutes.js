import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import {
  getMyNotifications,
  markNotificationAsRead,
  markAllAsRead,
} from '../controllers/notificationController.js';

const router = express.Router();

router.get('/', authMiddleware, getMyNotifications);
router.put('/read-all', authMiddleware, markAllAsRead);
router.put('/:id/read', authMiddleware, markNotificationAsRead);

export default router;