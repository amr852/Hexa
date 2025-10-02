import Event from "../models/Event.js";

// Student: View all courts and their availability
export const viewCourtsAvailability = async (req, res, next) => {
  try {
    const courts = await Event.find({ type: "court_reservation" })
      .select("title location startDate endDate status")
      .sort({ startDate: 1 });
    const groupedCourts = {};
    courts.forEach(court => {
      if (!groupedCourts[court.title]) {
        groupedCourts[court.title] = [];
      }
      groupedCourts[court.title].push({
        id: court._id,
        campus: court.location?.campus,
        startDate: court.startDate,
        endDate: court.endDate,
        status: court.status
      });
    });

    res.json({
      message: "Courts retrieved successfully",
      totalCourts: Object.keys(groupedCourts).length,
      courts: groupedCourts
    });
  } catch (err) {
    next(err);
  }
};
