import Poll from '../models/Poll.js';
import VendorApplication from '../models/vendorApplication.js';
import mongoose from 'mongoose';

// --- Utility Function ---
export function getVoteCounts(poll) {
  return poll.options
    .map(option => {
      const app = option.vendorApplication;
      const vendor = app?.vendor;
      
      // Build vendor name from firstName/lastName or companyName
      let vendorName = 'Unknown Vendor';
      if (vendor) {
        if (vendor.firstName && vendor.lastName) {
          vendorName = `${vendor.firstName} ${vendor.lastName}`;
        } else if (vendor.vendorProfile?.companyName) {
          vendorName = vendor.vendorProfile.companyName;
        } else if (vendor.email) {
          vendorName = vendor.email;
        }
      }

      return {
        vendorApplication: app?._id || null,
        vendorName: vendorName,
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
  console.log('🚀 getAllPolls called!');
  try {
    const query = {};
    if (eventId) query.event = eventId;
    if (status) query.status = status;

    const polls = await Poll.find(query)
      .populate({
        path: 'options.vendorApplication',
        select: 'vendor location duration boothSize applicationType bazaar attendees',
        populate: [
          { 
            path: 'vendor', 
            select: 'email vendorProfile firstName lastName'
          },
          {
            path: 'bazaar',
            select: 'title startDate location'
          }
        ]
      })
      .populate({
        path: 'winner',
        select: 'vendor location duration boothSize',
        populate: {
          path: 'vendor',
          select: 'email vendorProfile firstName lastName'
        }
      })
      .populate('resolvedBy', 'firstName lastName email')
      .sort({ createdAt: -1 });

    // DEBUG: Log the first poll to see what's being populated
    if (polls.length > 0) {
      console.log('📊 Sample Poll Data:', JSON.stringify(polls[0], null, 2));
    }

    return { success: true, polls, count: polls.length };
  } catch (error) {
    console.error('❌ Error in getAllPolls:', error);
    throw new Error(`Failed to fetch polls: ${error.message}`);
  }
}

  async getPollDetails(pollId) {
    try {
      const poll = await Poll.findById(pollId)
        .populate({
          path: 'options.vendorApplication',
          select: 'vendor location duration boothSize applicationType bazaar',
          populate: [
            { 
              path: 'vendor', 
              select: 'firstName lastName email vendorProfile'
            },
            {
              path: 'bazaar',
              select: 'title startDate location'
            }
          ]
        })
        .populate('winner')
        .populate('resolvedBy', 'firstName lastName email')
        .populate('event', 'title');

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
        select: 'vendor location duration boothSize applicationType bazaar',
        populate: [
          { 
            path: 'vendor', 
            select: 'firstName lastName email vendorProfile'
          },
          {
            path: 'bazaar',
            select: 'title startDate location'
          }
        ]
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

      const rejectionReason = `Lost conflict resolution poll (ID: ${pollId})`;
      
      await VendorApplication.updateMany(
        { _id: { $in: allOptionIds, $ne: winningId }, status: 'in_poll' },
        {
          status: 'rejected',
          rejectionReason,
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

      // Send email notifications
      try {
        const { sendEmail } = await import("../utils/sendEmail.js");
        const VendorApplicationModel = (await import("../models/vendorApplication.js")).default;
        const EventModel = (await import("../models/Event.js")).default;

        // Fetch all affected applications with populated data for email
        const rejectedApps = await VendorApplicationModel.find({
          _id: { $in: allOptionIds, $ne: winningId }
        }).populate({
          path: "vendor",
          select: "email vendorProfile.companyName firstName lastName",
        }).populate({
          path: "bazaar",
          select: "title startDate endDate",
        });

        const winningApp = await VendorApplicationModel.findById(winningId)
          .populate({
            path: "vendor",
            select: "email vendorProfile.companyName firstName lastName",
          }).populate({
            path: "bazaar",
            select: "title startDate endDate",
          });

        // Send rejection emails
        for (const app of rejectedApps) {
          try {
            const vendor = app.vendor;
            const vendorEmail = vendor?.email;
            if (!vendorEmail) continue;

            const vendorName = vendor?.vendorProfile?.companyName || vendor?.firstName || "Vendor";
            
            let eventDetails = "";
            if (app.applicationType === "bazaar" && app.bazaar) {
              const bazaar = app.bazaar;
              eventDetails = `
                <p><strong>Bazaar Name:</strong> ${bazaar.title || "N/A"}</p>
                <p><strong>Date:</strong> ${bazaar.startDate ? new Date(bazaar.startDate).toLocaleDateString() : "N/A"}</p>
              `;
            } else if (app.applicationType === "booth") {
              eventDetails = `
                <p><strong>Booth Location:</strong> ${app.location || "N/A"}</p>
                <p><strong>Duration:</strong> ${app.duration || "N/A"} week(s)</p>
              `;
            }

            const emailHtml = `
              <h3>Dear ${vendorName},</h3>
              <p>We regret to inform you that your application to join a ${app.applicationType === "bazaar" ? "bazaar" : "booth"} has been <strong>rejected</strong>.</p>
              
              <div style="background-color: #fef2f2; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h4 style="margin-top: 0;">Application Details:</h4>
                ${eventDetails}
                <p><strong>Booth Size:</strong> ${app.boothSize || "N/A"}</p>
                <p><strong>Status:</strong> Rejected</p>
                <p><strong>Reviewed At:</strong> ${new Date(app.reviewedAt).toLocaleString()}</p>
              </div>

              <div style="background-color: #fff7ed; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h4 style="margin-top: 0;">Rejection Reason:</h4>
                <p>${rejectionReason}</p>
              </div>

              <p>If you have any questions or would like to discuss this decision, please feel free to contact us.</p>
              
              <p>Best Regards,<br>GUC Events Office</p>
            `;

            await sendEmail(
              vendorEmail,
              `Your ${app.applicationType === "bazaar" ? "Bazaar" : "Booth"} Application Has Been Rejected`,
              emailHtml
            );
          } catch (emailError) {
            console.error(`Error sending rejection email for application ${app._id}:`, emailError);
          }
        }

        // Send acceptance email for winner
        if (winningApp) {
          try {
            const vendor = winningApp.vendor;
            const vendorEmail = vendor?.email;
            if (vendorEmail) {
              const vendorName = vendor?.vendorProfile?.companyName || vendor?.firstName || "Vendor";
              
              let eventDetails = "";
              if (winningApp.applicationType === "bazaar" && winningApp.bazaar) {
                const bazaar = winningApp.bazaar;
                eventDetails = `
                  <p><strong>Bazaar Name:</strong> ${bazaar.title || "N/A"}</p>
                  <p><strong>Date:</strong> ${bazaar.startDate ? new Date(bazaar.startDate).toLocaleDateString() : "N/A"}</p>
                `;
              } else if (winningApp.applicationType === "booth") {
                eventDetails = `
                  <p><strong>Booth Location:</strong> ${winningApp.location || "N/A"}</p>
                  <p><strong>Duration:</strong> ${winningApp.duration || "N/A"} week(s)</p>
                `;
              }

              const emailHtml = `
                <h3>Dear ${vendorName},</h3>
                <p>We are pleased to inform you that your application to join a ${winningApp.applicationType === "bazaar" ? "bazaar" : "booth"} has been <strong>accepted</strong>!</p>
                
                <div style="background-color: #f0f9ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
                  <h4 style="margin-top: 0;">Application Details:</h4>
                  ${eventDetails}
                  <p><strong>Booth Size:</strong> ${winningApp.boothSize || "N/A"}</p>
                  <p><strong>Status:</strong> Accepted</p>
                  <p><strong>Reviewed At:</strong> ${new Date(winningApp.reviewedAt).toLocaleString()}</p>
                </div>

                <p>You can now proceed with the next steps for your participation. If you have any questions, please don't hesitate to contact us.</p>
                
                <p>Best Regards,<br>GUC Events Office</p>
              `;

              await sendEmail(
                vendorEmail,
                `Your ${winningApp.applicationType === "bazaar" ? "Bazaar" : "Booth"} Application Has Been Accepted`,
                emailHtml
              );
            }
          } catch (emailError) {
            console.error(`Error sending acceptance email for application ${winningId}:`, emailError);
          }
        }
      } catch (emailError) {
        // Log email error but don't fail the poll resolution
        console.error("Error sending poll resolution emails:", emailError);
      }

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