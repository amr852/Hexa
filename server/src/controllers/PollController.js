import Poll from '../models/Poll.js';
import VendorApplication from '../models/vendorApplication.js';
import mongoose from 'mongoose';

// --- Utility Function ---
export function getVoteCounts(poll) {
  return poll.options
    .map(option => {
      const app = option.vendorApplication;

      return {
        vendorApplication: app?._id || null,
        vendorName: app?.vendor?.name || app?.vendor?.email || 'Unknown Vendor',
        location: app?.location || 'N/A',
        duration: app?.duration || 'N/A',
        boothSize: app?.boothSize || 'N/A',
        voteCount: option.votes.length,
        votes: option.votes
      };
    })
    .sort((a, b) => b.voteCount - a.voteCount);
}

// --- Controller Class ---
class PollController {
  async createPoll(pollData) {
    try {
      if (!pollData.conflictType || !pollData.conflictDetails || !pollData.options) {
        throw new Error('Missing required fields for poll creation.');
      }
      if (pollData.options.length < 2) {
        throw new Error('A poll must have at least two options.');
      }

      const poll = await Poll.create(pollData);
      return { success: true, poll, message: 'Poll created successfully' };
    } catch (error) {
      throw new Error(`Failed to create poll: ${error.message}`);
    }
  }

  async getAllPolls(eventId = null, status = null) {
    try {
      const query = {};
      if (eventId) query.event = eventId;
      if (status) query.status = status;

      const polls = await Poll.find(query)
        .populate({
          path: 'options.vendorApplication',
          select: 'vendor location duration boothSize',
          populate: { path: 'vendor', select: 'name email' }
        })
        .populate('winner', 'vendor location duration boothSize')
        .populate('resolvedBy', 'name email')
        .sort({ createdAt: -1 });

      return { success: true, polls, count: polls.length };
    } catch (error) {
      throw new Error(`Failed to fetch polls: ${error.message}`);
    }
  }

  async getPollDetails(pollId) {
    try {
      const poll = await Poll.findById(pollId)
        .populate({
          path: 'options.vendorApplication',
          select: 'vendor location duration boothSize',
          populate: { path: 'vendor', select: 'name email' }
        })
        .populate('winner')
        .populate('resolvedBy', 'name email')
        .populate('event', 'name');

      if (!poll) throw new Error('Poll not found');

      const voteCounts = getVoteCounts(poll);
      const totalVotes = voteCounts.reduce((sum, opt) => sum + opt.voteCount, 0);

      return {
        success: true,
        poll,
        voteCounts,
        totalVotes,
        isActive: poll.status === 'active' && (!poll.closesAt || new Date() < poll.closesAt),
        hasEnded: poll.closesAt ? new Date() > poll.closesAt : false
      };
    } catch (error) {
      throw new Error(`Failed to fetch poll details: ${error.message}`);
    }
  }

  async updatePoll(pollId, updateData) {
    try {
      const allowedUpdates = ['question', 'description', 'closesAt', 'allowMultipleVotes', 'maxVotesPerUser'];
      const updates = Object.keys(updateData).reduce((acc, key) => {
        if (allowedUpdates.includes(key)) acc[key] = updateData[key];
        return acc;
      }, {});

      if (!Object.keys(updates).length) throw new Error('No valid fields provided for update.');

      const poll = await Poll.findByIdAndUpdate(pollId, updates, { new: true, runValidators: true });
      if (!poll) throw new Error('Poll not found');

      return { success: true, poll, message: 'Poll updated successfully' };
    } catch (error) {
      throw new Error(`Failed to update poll: ${error.message}`);
    }
  }

  async deletePoll(pollId) {
    try {
      const poll = await Poll.findByIdAndDelete(pollId);
      if (!poll) throw new Error('Poll not found');
      return { success: true, message: 'Poll deleted successfully' };
    } catch (error) {
      throw new Error(`Failed to delete poll: ${error.message}`);
    }
  }

  async castVote(pollId, userId, vendorApplicationId) {
    try {
      const poll = await Poll.findById(pollId);
      if (!poll) throw new Error('Poll not found');
      if (poll.status !== 'active') throw new Error('Poll is not active');
      if (poll.closesAt && new Date() > poll.closesAt) throw new Error('Voting period has ended');

      const userIdStr = userId.toString();
      const targetOption = poll.options.find(opt => opt.vendorApplication.toString() === vendorApplicationId.toString());
      if (!targetOption) throw new Error('Invalid vendor application selected');

      const currentVoteCount = poll.options.reduce(
        (count, option) => count + option.votes.filter(vote => vote.toString() === userIdStr).length,
        0
      );

      if (!poll.allowMultipleVotes && currentVoteCount >= 1) {
        // Clear previous votes
        poll.options.forEach(opt => {
          opt.votes = opt.votes.filter(vote => vote.toString() !== userIdStr);
        });
      } else if (poll.allowMultipleVotes && currentVoteCount >= poll.maxVotesPerUser) {
        throw new Error(`You have reached the maximum of ${poll.maxVotesPerUser} votes for this poll.`);
      }

      if (!targetOption.votes.some(vote => vote.toString() === userIdStr)) {
        targetOption.votes.push(userId);
      } else if (poll.allowMultipleVotes) {
        throw new Error('You have already voted for this specific option.');
      }

      await poll.save();

      return { success: true, poll, message: 'Vote cast successfully' };
    } catch (error) {
      throw new Error(`Failed to cast vote: ${error.message}`);
    }
  }

  async closeAndResolvePoll(pollId, eventOfficerId) {
    try {
      const poll = await Poll.findById(pollId).populate({
        path: 'options.vendorApplication',
        select: 'vendor location duration boothSize',
        populate: { path: 'vendor', select: 'name email' }
      });

      if (!poll) throw new Error('Poll not found');
      if (poll.status !== 'active') throw new Error('Poll is already closed or resolved');

      const voteCounts = getVoteCounts(poll);
      const allOptionIds = poll.options.map(opt => opt.vendorApplication).filter(Boolean);

      if (!voteCounts.length || voteCounts[0].voteCount === 0) {
        poll.status = 'closed';
        poll.resolvedAt = new Date();
        poll.resolvedBy = eventOfficerId;
        await poll.save();

        await VendorApplication.updateMany(
          { _id: { $in: allOptionIds } },
          { $set: { status: 'pending', currentPollId: null } }
        );

        return {
          success: true,
          poll,
          message: 'Poll closed with no votes. Applications reset to pending.'
        };
      }

      // Determine winner
      const winner = voteCounts[0];
      const winningId = winner.vendorApplication;

      poll.status = 'resolved';
      poll.winner = winningId;
      poll.resolvedAt = new Date();
      poll.resolvedBy = eventOfficerId;
      await poll.save();

      await VendorApplication.updateMany(
        { _id: { $in: allOptionIds, $ne: winningId }, status: 'in_poll' },
        {
          status: 'rejected',
          rejectionReason: `Lost conflict resolution poll (ID: ${pollId})`,
          reviewedAt: new Date(),
          reviewedBy: eventOfficerId,
          currentPollId: null
        }
      );

      await VendorApplication.findByIdAndUpdate(winningId, {
        status: 'accepted',
        reviewedAt: new Date(),
        reviewedBy: eventOfficerId,
        currentPollId: null
      });

      return {
        success: true,
        poll,
        winner: { vendorApplication: winningId, vendorName: winner.vendorName, voteCount: winner.voteCount },
        message: 'Poll resolved successfully. Winner accepted, losers rejected.'
      };
    } catch (error) {
      throw new Error(`Failed to close and resolve poll: ${error.message}`);
    }
  }
}

const pollController = new PollController();
export default pollController;
