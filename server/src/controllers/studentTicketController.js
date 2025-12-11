import OfficeTicket from "../models/OfficeTicket.js";
import Office from "../models/Office.js";

/**
 * @desc    Student registers for a ticket at a specific office
 * @route   POST /api/student/tickets/register
 * @access  Private (Student only)
 */
export const registerForTicket = async (req, res, next) => {
  try {
    const { officeType } = req.body;
    const studentId = req.user._id;

    // 1. Validate office type
    const validOfficeTypes = ['military', 'financial_affairs', 'student_affairs', 'transport'];
    if (!officeType || !validOfficeTypes.includes(officeType)) {
      return res.status(400).json({ 
        message: "Invalid office type. Must be one of: military, financial_affairs, student_affairs, transport" 
      });
    }

    // 2. Check if office exists and is open
    const office = await Office.findOne({ type: officeType });
    if (!office) {
      return res.status(404).json({ message: "Office not found." });
    }

    if (!office.isOpen) {
      return res.status(403).json({ 
        message: `${office.name} is currently closed for registration. Please try again later.` 
      });
    }

    // 3. Check if student already has an active ticket for this office today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const existingTicket = await OfficeTicket.findOne({
      student: studentId,
      officeType: officeType,
      createdAt: { $gte: today },
      status: { $in: ['waiting', 'serving'] }
    });

    if (existingTicket) {
      return res.status(409).json({ 
        message: `You already have an active ticket (#${existingTicket.ticketNumber}) for ${office.name} today.`,
        ticket: {
          ticketNumber: existingTicket.ticketNumber,
          status: existingTicket.status,
          currentServing: office.currentServingNumber
        }
      });
    }

    // 4. Generate next ticket number for today
    const lastTicket = await OfficeTicket.findOne({
      officeType: officeType,
      createdAt: { $gte: today }
    }).sort({ ticketNumber: -1 });

    const ticketNumber = lastTicket ? lastTicket.ticketNumber + 1 : 1;

    // 5. Create the ticket
    const newTicket = new OfficeTicket({
      officeType: officeType,
      student: studentId,
      ticketNumber: ticketNumber,
      status: 'waiting'
    });

    await newTicket.save();

    // 6. Calculate people ahead
    const peopleAhead = await OfficeTicket.countDocuments({
      officeType: officeType,
      createdAt: { $gte: today },
      status: 'waiting',
      ticketNumber: { $lt: ticketNumber }
    });

    res.status(201).json({
      message: `Successfully registered for ${office.name}`,
      student: `${req.user.firstName} ${req.user.lastName}`,
      gucId: req.user.gucId,
      ticket: {
        ticketId: newTicket._id,
        ticketNumber: ticketNumber,
        officeName: office.name,
        officeType: officeType,
        status: 'waiting',
        currentServing: office.currentServingNumber,
        peopleAhead: peopleAhead,
        registeredAt: newTicket.createdAt
      }
    });

  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all tickets for the logged-in student
 * @route   GET /api/student/tickets/my-tickets
 * @access  Private (Student only)
 */
export const getMyTickets = async (req, res, next) => {
  try {
    const studentId = req.user._id;

    // Get today's date for filtering
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Find all tickets for this student
    const tickets = await OfficeTicket.find({ student: studentId })
      .sort({ createdAt: -1 })
      .lean();

    // Get all offices to map names
    const offices = await Office.find({});
    const officeMap = {};
    offices.forEach(office => {
      officeMap[office.type] = {
        name: office.name,
        currentServing: office.currentServingNumber
      };
    });

    // Process tickets
    const processedTickets = tickets.map(ticket => {
      const isToday = new Date(ticket.createdAt) >= today;
      const office = officeMap[ticket.officeType];
      
      return {
        ticketId: ticket._id,
        ticketNumber: ticket.ticketNumber,
        officeName: office?.name || ticket.officeType,
        officeType: ticket.officeType,
        status: ticket.status,
        currentServing: office?.currentServing || 0,
        isToday: isToday,
        registeredAt: ticket.createdAt,
        servedAt: ticket.servedAt
      };
    });

    // Separate today's and past tickets
    const todayTickets = processedTickets.filter(t => t.isToday);
    const pastTickets = processedTickets.filter(t => !t.isToday);

    res.status(200).json({
      message: "Your tickets retrieved successfully",
      student: `${req.user.firstName} ${req.user.lastName}`,
      gucId: req.user.gucId,
      totalTickets: tickets.length,
      todayCount: todayTickets.length,
      pastCount: pastTickets.length,
      todayTickets,
      pastTickets
    });

  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get current serving number for a specific office
 * @route   GET /api/student/tickets/current-serving/:officeType
 * @access  Private (Student only)
 */
export const getCurrentServing = async (req, res, next) => {
  try {
    const { officeType } = req.params;

    // Validate office type
    const validOfficeTypes = ['military', 'financial_affairs', 'student_affairs', 'transport'];
    if (!validOfficeTypes.includes(officeType)) {
      return res.status(400).json({ 
        message: "Invalid office type" 
      });
    }

    const office = await Office.findOne({ type: officeType });
    if (!office) {
      return res.status(404).json({ message: "Office not found" });
    }

    // Get today's waiting tickets count
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const waitingCount = await OfficeTicket.countDocuments({
      officeType: officeType,
      createdAt: { $gte: today },
      status: 'waiting'
    });

    const servingTicket = await OfficeTicket.findOne({
      officeType: officeType,
      createdAt: { $gte: today },
      status: 'serving'
    }).populate('student', 'firstName lastName');

    res.status(200).json({
      message: "Current serving information retrieved",
      office: {
        name: office.name,
        type: office.type,
        isOpen: office.isOpen,
        currentServingNumber: office.currentServingNumber,
        waitingInQueue: waitingCount,
        nowServing: servingTicket ? {
          ticketNumber: servingTicket.ticketNumber,
          studentName: servingTicket.student ? 
            `${servingTicket.student.firstName} ${servingTicket.student.lastName}` : 
            'Unknown'
        } : null
      }
    });

  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Cancel student's own ticket (only if status is 'waiting')
 * @route   DELETE /api/student/tickets/cancel/:ticketId
 * @access  Private (Student only)
 */
export const cancelTicket = async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const studentId = req.user._id;

    const ticket = await OfficeTicket.findById(ticketId);

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    // Verify the ticket belongs to this student
    if (ticket.student.toString() !== studentId.toString()) {
      return res.status(403).json({ 
        message: "You are not authorized to cancel this ticket" 
      });
    }

    // Only allow cancellation if ticket is still waiting
    if (ticket.status !== 'waiting') {
      return res.status(400).json({ 
        message: `Cannot cancel ticket. Current status: ${ticket.status}` 
      });
    }

    // Update status to cancelled
    ticket.status = 'cancelled';
    await ticket.save();

    res.status(200).json({
      message: "Ticket cancelled successfully",
      ticket: {
        ticketId: ticket._id,
        ticketNumber: ticket.ticketNumber,
        officeType: ticket.officeType,
        status: ticket.status
      }
    });

  } catch (err) {
    next(err);
  }
};