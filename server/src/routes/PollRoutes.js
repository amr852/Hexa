import express from 'express';
import mongoose from 'mongoose';
import pollController from '../controllers/PollController.js';
import { authMiddleware, isEventsOffice, isGucMember  } from '../middleware/auth.js';

const router = express.Router();

// Apply authentication to all routes
router.use(authMiddleware);

// -------------------- Poll Routes --------------------

// Create a new poll → Event Officer only
router.post('/', isEventsOffice, async (req, res) => {
  try {
    const result = await pollController.createPoll(req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Get all polls → Any authenticated user
router.get('/', async (req, res) => {
  try {
    const { eventId, status } = req.query;
    const result = await pollController.getAllPolls(eventId, status);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get a specific poll by ID → Any authenticated user
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ success: false, message: 'Invalid poll ID' });

    const result = await pollController.getPollDetails(id);
    res.status(200).json(result);
  } catch (error) {
    res.status(404).json({ success: false, message: error.message });
  }
});

// Update a poll → Event Officer only
router.patch('/:id', isEventsOffice, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ success: false, message: 'Invalid poll ID' });

    const result = await pollController.updatePoll(id, req.body);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Delete a poll → Event Officer only
router.delete('/:id', isEventsOffice, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ success: false, message: 'Invalid poll ID' });

    const result = await pollController.deletePoll(id);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Cast a vote → Vendors only
router.post('/:id/vote', isGucMember, async (req, res) => {
  try {
    const { id } = req.params;
    const { vendorApplicationId } = req.body;
    const userId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ success: false, message: 'Invalid poll ID' });

    if (!vendorApplicationId)
      return res.status(400).json({ success: false, message: 'vendorApplicationId is required' });

    const result = await pollController.castVote(id, userId, vendorApplicationId);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Close and resolve a poll → Event Officer only
router.patch('/:id/close', isEventsOffice, async (req, res) => {
  try {
    const { id } = req.params;
    const eventOfficerId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ success: false, message: 'Invalid poll ID' });

    const result = await pollController.closeAndResolvePoll(id, eventOfficerId);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;
