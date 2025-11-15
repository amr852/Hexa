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

    // Process courts data
    const courtsData = courts.map(court => {
      let availableSlots = [];
      let bookedSlots = [];

      if (date) {
        // Filter slots for specific date
        const dateStr = new Date(date).toISOString().split('T')[0];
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
        // Group all slots by date
        const slotsByDate = {};
        court.timeSlots.forEach(slot => {
          const dateStr = slot.date.toISOString().split('T')[0];
          if (!slotsByDate[dateStr]) {
            slotsByDate[dateStr] = { available: [], booked: [] };
          }
          const slotInfo = {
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
        bookedSlots = null; // Not needed when showing all dates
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
    });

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
    
    // Validate user authentication
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized: User not authenticated" });
    }

    const userId = req.user._id;

    // Check if user is a student (fixed: was 'user.role', now 'req.user.role')
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: "Forbidden: Only students can reserve court slots" });
    }

    // Find the court
    const court = await Court.findById(courtId);
    if (!court) {
      return res.status(404).json({ message: "Court not found" });
    } 

    // Debug: Log to check what we're looking for
    console.log('🔍 Looking for slotId:', slotId);
    console.log('🔍 Available slot IDs:', court.timeSlots.map(s => s._id.toString()));

    // Find the specific time slot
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

    // Check if slot is already booked
    if (slot.isBooked) {
      return res.status(400).json({ message: "Time slot is already booked" });
    } 

    // Check if slot date is in the past
    const now = new Date();
    const slotDate = new Date(slot.date);
    if (slotDate < now.setHours(0, 0, 0, 0)) {
      return res.status(400).json({ message: "Cannot reserve slots in the past" });
    }

    // Reserve the slot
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
        date: slot.date,
        startTime: slot.startTime,  
        endTime: slot.endTime
      }
    });
  } catch (err) {
    next(err);
  }
};
