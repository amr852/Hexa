import Event from "../models/Event.js";


// Student: View all courts and their availability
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
