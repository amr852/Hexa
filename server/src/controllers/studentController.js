import Event from "../models/Event.js";
import Court from "../models/Court.js";

// Student: View all courts and their availability
export const viewCourtsAvailability = async (req, res, next) => {
  try {
    const { sport, date, campus } = req.query;

    // Build query
    let query = { isActive: true };
    if (sport) {
      query.sport = sport.toLowerCase();
    }
    if (campus) {
      query['location.campus'] = campus;
    }

    // Get all active courts
    const courts = await Court.find(query)
      .select('name sport location operatingHours timeSlots')
      .sort({ sport: 1, name: 1 });

    // Get today's date at midnight for comparison (show today and future dates only)
    // Use UTC to avoid timezone issues
    const now = new Date();
    const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0));

    // Process courts data
    const courtsData = courts.map(court => {
      let availableSlots = [];
      let bookedSlots = [];

      if (date) {
        // Filter slots for specific date
        const requestedDate = new Date(date);
        const requestedDateUTC = new Date(Date.UTC(
          requestedDate.getFullYear(), 
          requestedDate.getMonth(), 
          requestedDate.getDate(), 
          0, 0, 0, 0
        ));
        
        // Skip if requested date is in the past
        if (requestedDateUTC < today) {
          return null;
        }

        const dateStr = requestedDateUTC.toISOString().split('T')[0];

        court.timeSlots.forEach(slot => {
          const slotDateStr = slot.date.toISOString().split('T')[0];
          if (slotDateStr === dateStr) {
            const slotInfo = {
              date: slotDateStr,
              startTime: slot.startTime,
              endTime: slot.endTime,
              slotId: slot._id
            };
            if (slot.isBooked) {
              bookedSlots.push(slotInfo);
            } else {
              availableSlots.push(slotInfo);
            }
          }
        });
      } else {
        // Group all slots by date (only today and future dates)
        const slotsByDate = {};
        court.timeSlots.forEach(slot => {
          const slotDate = new Date(slot.date);
          const slotDateUTC = new Date(Date.UTC(
            slotDate.getUTCFullYear(), 
            slotDate.getUTCMonth(), 
            slotDate.getUTCDate(), 
            0, 0, 0, 0
          ));
          
          // Skip if slot date is in the past
          if (slotDateUTC < today) {
            return;
          }

          const dateStr = slot.date.toISOString().split('T')[0];
          if (!slotsByDate[dateStr]) {
            slotsByDate[dateStr] = { available: [], booked: [] };
          }
          const slotInfo = {
            date: dateStr, // Include date in the slot info
            startTime: slot.startTime,
            endTime: slot.endTime,
            slotId: slot._id
          };
          if (slot.isBooked) {
            slotsByDate[dateStr].booked.push(slotInfo);
          } else {
            slotsByDate[dateStr].available.push(slotInfo);
          }
        });
        availableSlots = slotsByDate;
        bookedSlots = null;
      }

      return {
        courtId: court._id,
        courtName: court.name,
        sport: court.sport,
        campus: court.location.campus,
        building: court.location.building,
        operatingHours: court.operatingHours,
        availableSlots: availableSlots,
        ...(date && { bookedSlots: bookedSlots })
      };
    }).filter(court => court !== null); // Remove null entries (past dates)

    // Group by sport
    const groupedBySport = {
      basketball: courtsData.filter(c => c.sport === 'basketball'),
      tennis: courtsData.filter(c => c.sport === 'tennis'),
      football: courtsData.filter(c => c.sport === 'football')
    };

    res.json({
      message: "Courts and their availability retrieved successfully",
      totalCourts: courtsData.length,
      summary: {
        basketball: groupedBySport.basketball.length,
        tennis: groupedBySport.tennis.length,
        football: groupedBySport.football.length
      },
      courts: courtsData,
      groupedBySport: groupedBySport
    });
  } catch (err) {
    next(err);
  }
};

// Student: Reserve a court slot
export const reserveCourtSlot = async (req, res, next) => {
  try {
    const { courtId, slotId } = req.params;
    
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized: User not authenticated" });
    }

    const userId = req.user._id;

    if (req.user.role !== 'student') {
      return res.status(403).json({ message: "Forbidden: Only students can reserve court slots" });
    }

    const court = await Court.findById(courtId);
    if (!court) {
      return res.status(404).json({ message: "Court not found" });
    }

    const slot = court.timeSlots.id(slotId);
    if (!slot) {
      return res.status(404).json({ 
        message: "Time slot not found",
        debug: {
          slotIdReceived: slotId,
          availableSlots: court.timeSlots.map(s => s._id.toString())
        }
      });
    }

    if (slot.isBooked) {
      return res.status(400).json({ message: "Time slot is already booked" });
    }

    // Compare dates properly without time components - use UTC
    const now = new Date();
    const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0));
    
    const slotDate = new Date(slot.date);
    const slotDateUTC = new Date(Date.UTC(
      slotDate.getUTCFullYear(), 
      slotDate.getUTCMonth(), 
      slotDate.getUTCDate(), 
      0, 0, 0, 0
    ));
    
    if (slotDateUTC < today) {
      return res.status(400).json({ message: "Cannot reserve slots in the past" });
    }

    slot.isBooked = true;
    slot.bookedBy = userId;
    await court.save();

    res.status(200).json({
      message: "Court slot reserved successfully",
      student: `${req.user.firstName} ${req.user.lastName}`,
      gucID: req.user.gucId,
      courtId: court._id,
      courtName: court.name,
      sport: court.sport,
      slot: {
        date: slot.date.toISOString().split('T')[0], // Return date in consistent format
        startTime: slot.startTime,
        endTime: slot.endTime
      }
    });
  } catch (err) {
    next(err);
  }
};

// Student: View their own reservations
export const viewMyReservations = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized: User not authenticated" });
    }

    if (req.user.role !== 'student') {
      return res.status(403).json({ message: "Forbidden: Only students can view their reservations" });
    }

    const userId = req.user._id;

    // Find all courts that have slots booked by this user
    const courts = await Court.find({
      'timeSlots.bookedBy': userId,
      isActive: true
    })
    .select('name sport location timeSlots')
    .lean(); // Use lean() for better performance

    // Get today's date for filtering - use UTC
    const now = new Date();
    const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0));

    // Extract only the user's reservations
    const reservations = [];
    
    courts.forEach(court => {
      court.timeSlots.forEach(slot => {
        // Check if slot is booked by this user
        if (slot.bookedBy && slot.bookedBy.toString() === userId.toString()) {
          const slotDate = new Date(slot.date);
          const slotDateUTC = new Date(Date.UTC(
            slotDate.getUTCFullYear(), 
            slotDate.getUTCMonth(), 
            slotDate.getUTCDate(), 
            0, 0, 0, 0
          ));
          
          reservations.push({
            reservationId: slot._id,
            courtId: court._id,
            courtName: court.name,
            sport: court.sport,
            campus: court.location.campus,
            building: court.location.building || 'N/A',
            date: slot.date.toISOString().split('T')[0],
            startTime: slot.startTime,
            endTime: slot.endTime,
            isPast: slotDateUTC < today
          });
        }
      });
    });

    // Sort by date (upcoming first, then most recent)
    reservations.sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      
      // If both are upcoming or both are past, sort by date
      if ((dateA >= today && dateB >= today) || (dateA < today && dateB < today)) {
        return dateA - dateB; // Ascending for upcoming, oldest first for past
      }
      
      // Upcoming dates come before past dates
      return dateA >= today ? -1 : 1;
    });

    // Separate into upcoming and past reservations
    const upcomingReservations = reservations.filter(r => !r.isPast);
    const pastReservations = reservations.filter(r => r.isPast);

    res.json({
      message: "Your reservations retrieved successfully",
      student: `${req.user.firstName} ${req.user.lastName}`,
      gucID: req.user.gucId,
      totalReservations: reservations.length,
      upcomingCount: upcomingReservations.length,
      pastCount: pastReservations.length,
      upcomingReservations,
      pastReservations
    });
  } catch (err) {
    console.error('Error in viewMyReservations:', err);
    next(err);
  }
};