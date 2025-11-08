
import express from 'express';
import { addComment, updateComment, getCommentsForEvent } from '../controllers/CommentController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// Add a comment to an event
router.post('/', authMiddleware, addComment);

// Update a comment
router.put('/:commentId', authMiddleware, updateComment);

// Get all comments for a specific event
router.get('/event/:eventId', authMiddleware, getCommentsForEvent);

export default router;
