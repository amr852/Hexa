import OfficeTicket from "../models/OfficeTicket.js";
import Office from "../models/Office.js";
import Notification from "../models/Notification.js";

/**
 * @desc    Get all tickets for a specific office
 * @route   GET /api/admin/tickets/:officeType
 * @access  Private (Admin only)
 */
export const getAllTickets = async (req, res, next) => {
  try {
    const { officeType } = req.params;
    const { status, date } = req.query;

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

    // Build query
    let query = { officeType: officeType };

    // Filter by status if provided
    if (status) {
      const validStatuses = ['waiting', 'serving', 'served', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      query.status = status;
    }

    // Filter by date (default to today)
    let startDate, endDate;
    if (date) {
      startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
    } else {
      startDate = new Date();
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date();
      endDate.setHours(23, 59, 59, 999);
    }
    query.createdAt = { $gte: startDate, $lte: endDate };

    // Get tickets with student details
    const tickets = await OfficeTicket.find(query)
      .populate('student', 'firstName lastName gucId email')
      .sort({ ticketNumber: 1 })
      .lean();

    // Calculate statistics
    const stats = {
      total: tickets.length,
      waiting: tickets.filter(t => t.status === 'waiting').length,
      serving: tickets.filter(t => t.status === 'serving').length,
      served: tickets.filter(t => t.status === 'served').length,
      cancelled: tickets.filter(t => t.status === 'cancelled').length
    };

    // Process tickets
    const processedTickets = tickets.map(ticket => ({
      ticketId: ticket._id,
      ticketNumber: ticket.ticketNumber,
      student: ticket.student ? {
        name: `${ticket.student.firstName} ${ticket.student.lastName}`,
        gucId: ticket.student.gucId,
        email: ticket.student.email
      } : null,
      status: ticket.status,
      registeredAt: ticket.createdAt,
      servedAt: ticket.servedAt
    }));

    res.status(200).json({
      message: "Tickets retrieved successfully",
      office: {
        name: office.name,
        type: office.type,
        isOpen: office.isOpen,
        currentServingNumber: office.currentServingNumber
      },
      date: startDate.toISOString().split('T')[0],
      stats,
      tickets: processedTickets
    });

  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Call next ticket in queue (increment serving number)
 * @route   POST /api/admin/tickets/call-next/:officeType
 * @access  Private (Admin only)
 */
export const callNext = async (req, res, next) => {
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

    // Get today's date
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Mark current serving ticket as 'served' if exists
    const currentServingTicket = await OfficeTicket.findOne({
      officeType: officeType,
      status: 'serving',
      createdAt: { $gte: today }
    });

    if (currentServingTicket) {
      currentServingTicket.status = 'served';
      currentServingTicket.servedAt = new Date();
      await currentServingTicket.save();
    }

    // Find next waiting ticket
    const nextTicket = await OfficeTicket.findOne({
      officeType: officeType,
      status: 'waiting',
      createdAt: { $gte: today }
    })
    .sort({ ticketNumber: 1 })
    .populate('student', 'firstName lastName gucId email');

    if (!nextTicket) {
      return res.status(404).json({ 
        message: "No more tickets in queue",
        office: {
          name: office.name,
          currentServingNumber: office.currentServingNumber
        }
      });
    }

    // Update ticket status to 'serving'
    nextTicket.status = 'serving';
    await nextTicket.save();

    // Update office's current serving number
    office.currentServingNumber = nextTicket.ticketNumber;
    await office.save();

    // Notify the student
    if (nextTicket.student) {
      try {
        await Notification.createTicketNotification(
          nextTicket.student._id,
          office.name,
          nextTicket.ticketNumber
        );
      } catch (error) {
        console.error("Error sending ticket notification:", error);
      }
    }

    // Get remaining waiting tickets count
    const remainingCount = await OfficeTicket.countDocuments({
      officeType: officeType,
      status: 'waiting',
      createdAt: { $gte: today }
    });

    res.status(200).json({
      message: "Next ticket called successfully",
      office: {
        name: office.name,
        currentServingNumber: office.currentServingNumber
      },
      nowServing: {
        ticketId: nextTicket._id,
        ticketNumber: nextTicket.ticketNumber,
        student: nextTicket.student ? {
          name: `${nextTicket.student.firstName} ${nextTicket.student.lastName}`,
          gucId: nextTicket.student.gucId,
          email: nextTicket.student.email
        } : null,
        registeredAt: nextTicket.createdAt
      },
      remainingInQueue: remainingCount
    });

  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Toggle office registration status (open/close)
 * @route   PATCH /api/admin/tickets/toggle-office/:officeType
 * @access  Private (Admin only)
 */
export const toggleOfficeStatus = async (req, res, next) => {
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

    // Toggle the isOpen status
    office.isOpen = !office.isOpen;
    await office.save();

    res.status(200).json({
      message: `${office.name} registration has been ${office.isOpen ? 'opened' : 'closed'}`,
      office: {
        name: office.name,
        type: office.type,
        isOpen: office.isOpen,
        currentServingNumber: office.currentServingNumber
      }
    });

  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Reset office queue (set serving number to 0)
 * @route   POST /api/admin/tickets/reset-queue/:officeType
 * @access  Private (Admin only)
 */
export const resetQueue = async (req, res, next) => {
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

    // Get today's date
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Delete all tickets for this office for today to restart queue from #1
    await OfficeTicket.deleteMany({
      officeType: officeType,
      createdAt: { $gte: today }
    });

    // Reset serving number
    office.currentServingNumber = 0;
    office.lastResetDate = new Date();
    await office.save();

    res.status(200).json({
      message: `${office.name} queue has been reset`,
      office: {
        name: office.name,
        type: office.type,
        currentServingNumber: office.currentServingNumber,
        lastResetDate: office.lastResetDate
      }
    });

  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get statistics for a specific office
 * @route   GET /api/admin/tickets/stats/:officeType
 * @access  Private (Admin only)
 */
export const getOfficeStats = async (req, res, next) => {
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

    // Get today's date
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get today's statistics
    const todayTickets = await OfficeTicket.find({
      officeType: officeType,
      createdAt: { $gte: today, $lt: tomorrow }
    });

    const stats = {
      today: {
        total: todayTickets.length,
        waiting: todayTickets.filter(t => t.status === 'waiting').length,
        serving: todayTickets.filter(t => t.status === 'serving').length,
        served: todayTickets.filter(t => t.status === 'served').length,
        cancelled: todayTickets.filter(t => t.status === 'cancelled').length
      }
    };

    // Get this week's statistics (last 7 days)
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const weekTickets = await OfficeTicket.countDocuments({
      officeType: officeType,
      createdAt: { $gte: weekAgo }
    });

    stats.thisWeek = {
      total: weekTickets
    };

    res.status(200).json({
      message: "Office statistics retrieved successfully",
      office: {
        name: office.name,
        type: office.type,
        isOpen: office.isOpen,
        currentServingNumber: office.currentServingNumber,
        lastResetDate: office.lastResetDate
      },
      stats
    });

  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all offices overview
 * @route   GET /api/admin/tickets/offices/overview
 * @access  Private (Admin only)
 */
export const getAllOfficesOverview = async (req, res, next) => {
  try {
    const offices = await Office.find({}).sort({ name: 1 });

    // Get today's date
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const officesOverview = await Promise.all(
      offices.map(async (office) => {
        const todayTickets = await OfficeTicket.find({
          officeType: office.type,
          createdAt: { $gte: today, $lt: tomorrow }
        });

        return {
          name: office.name,
          type: office.type,
          isOpen: office.isOpen,
          currentServingNumber: office.currentServingNumber,
          todayStats: {
            total: todayTickets.length,
            waiting: todayTickets.filter(t => t.status === 'waiting').length,
            serving: todayTickets.filter(t => t.status === 'serving').length,
            served: todayTickets.filter(t => t.status === 'served').length,
            cancelled: todayTickets.filter(t => t.status === 'cancelled').length
          }
        };
      })
    );

    res.status(200).json({
      message: "All offices overview retrieved successfully",
      date: today.toISOString().split('T')[0],
      offices: officesOverview
    });

  } catch (err) {
    next(err);
  }
};