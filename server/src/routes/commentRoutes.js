
import express from 'express';
import { addComment, updateComment, getCommentsForEvent, deleteComment } from '../controllers/CommentController.js';
import { authMiddleware, isAdmin } from '../middleware/auth.js';

const router = express.Router();

// Add a comment to an event
router.post('/', authMiddleware, addComment);

// Update a comment
router.put('/:commentId', authMiddleware, updateComment);

// Get all comments for a specific event
router.get('/event/:eventId', authMiddleware, getCommentsForEvent);

// Delete a comment (Admin only)
router.delete('/:commentId', authMiddleware, isAdmin, deleteComment);

export default router;
