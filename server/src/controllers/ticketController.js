import Ticket from '../models/Ticket.js';
import { getIo, getReceiverSocketId } from "../socket.js"; // ✅ Import Socket Helpers

export const getMyTickets = async (req, res) => {
  // ... (Keep existing logging/logic for getMyTickets)
  try {
    const tickets = await Ticket.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(tickets);
  } catch (error) {
    console.error("❌ Error in getMyTickets:", error);
    res.status(500).json({ message: "Error fetching tickets" });
  }
};

export const getAllTickets = async (req, res) => {
  // ... (Keep existing logging/logic for getAllTickets)
  try {
    const tickets = await Ticket.find({})
      .populate('user', 'firstName lastName email gucId')
      .sort({ createdAt: -1 });
    res.json(tickets);
  } catch (error) {
    console.error("❌ Error in getAllTickets:", error);
    res.status(500).json({ message: "Error fetching all tickets" });
  }
};

// ✅ ADD MESSAGE (With Fixed Socket Logic)
export const addTicketMessage = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { content } = req.body;
    const senderId = req.user._id;

    // Populate user to get their ID later for socket notification
    const ticket = await Ticket.findById(ticketId).populate('user');
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    // Security check
    const isAdmin = ['admin', 'events_office'].includes(req.user.role);
    if (ticket.user._id.toString() !== senderId.toString() && !isAdmin) {
      return res.status(403).json({ message: "Not authorized to reply to this ticket" });
    }

    // Add message
    const newMessage = {
      sender: senderId,
      content: content,
      createdAt: new Date()
    };

    ticket.messages.push(newMessage);
    
    // Auto-update status if admin replies
    if (isAdmin && ticket.status === 'open') {
      ticket.status = 'in-progress';
    }

    await ticket.save();

    // Populate sender info for the response
    await ticket.populate('messages.sender', 'firstName lastName role');
    const addedMessage = ticket.messages[ticket.messages.length - 1];

    // ✅ FIXED SOCKET LOGIC
    const io = getIo();
    const ticketOwnerId = ticket.user._id.toString();

    // Notify the user (Ticket Owner) regardless of who replied (so they see it on other devices too)
    const ownerSocketId = getReceiverSocketId(ticketOwnerId);
    
    // Payload to send to client
    const socketPayload = { 
        ticketId: ticket._id, 
        newMessage: addedMessage 
    };

    if (ownerSocketId) {
        // 1. Emit specific ticket update (for ChatPage)
        io.to(ownerSocketId).emit('ticket-updated', socketPayload);
        // 2. Emit generic refetch (for ConversationsPage list to update "last message")
        io.to(ownerSocketId).emit('refetchMessages');
    }

    // If you have an admin room, emit to admins here too so they see user replies live
    // io.to('admin-room').emit('ticket-updated', socketPayload);

    res.status(201).json(addedMessage);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to send message" });
  }
};

// ✅ GET DETAILS
export const getTicketDetails = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const ticket = await Ticket.findById(ticketId)
      .populate('user', 'firstName lastName email')
      .populate('messages.sender', 'firstName lastName role');

    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    res.json(ticket);
  } catch (error) {
    res.status(500).json({ message: "Error fetching ticket details" });
  }
};

// ✅ UPDATE STATUS (With Socket Notification)
export const updateTicketStatus = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { status } = req.body;
    const staffMember = req.user;

    const ticket = await Ticket.findById(ticketId).populate('user'); // Populate user for socket ID
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    const oldStatus = ticket.status;
    if (oldStatus === status) {
      return res.status(200).json(ticket);
    }

    // Create system message
    const systemMessage = {
      sender: staffMember._id,
      content: `Status changed from "${oldStatus}" to "${status}" by ${staffMember.firstName}.`,
      messageType: 'system',
      createdAt: new Date(),
    };

    ticket.status = status;
    ticket.messages.push(systemMessage);

    await ticket.save();

    // ✅ FIXED SOCKET LOGIC FOR STATUS
    const io = getIo();
    const ticketOwnerId = ticket.user._id.toString();
    const ownerSocketId = getReceiverSocketId(ticketOwnerId);

    if (ownerSocketId) {
        // Notify client to refresh header/status
        io.to(ownerSocketId).emit('ticket-status-changed', { ticketId: ticket._id });
        // Also push the new system message so it appears in chat immediately
        io.to(ownerSocketId).emit('ticket-updated', { 
            ticketId: ticket._id, 
            newMessage: ticket.messages[ticket.messages.length - 1] 
        });
    }

    res.status(200).json(ticket);
  } catch (error) {
    console.error("Error updating ticket status:", error);
    res.status(500).json({ message: "Failed to update ticket status" });
  }
};