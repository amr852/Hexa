import Event from '../models/Event.js';

export const getAttendeesReport = async (req, res) => {
  try {
    const { title, type, startDate, endDate } = req.query;
    
    // Build filter object
    const filter = {};
    
    if (title && title !== '') {
      filter.title = title;
    }
    
    if (type && type !== '') {
      filter.type = type;
    }
    
    // Date range filter
    if (startDate || endDate) {
      filter.startDate = {};
      if (startDate) {
        filter.startDate.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.startDate.$lte = new Date(endDate);
      }
    }
    
    console.log('Filter applied:', filter); // Debug log
    
    // Get events with necessary fields
    const events = await Event.find(filter)
      .select('title type startDate capacity spotsRemaining')
      .lean();
    
    console.log(`Found ${events.length} events`); // Debug log
    
    // Format response with attendee counts
    const report = events.map(event => {
      // Calculate attendees: capacity - spotsRemaining
      let attendeesCount = 0;
      
      if (event.capacity != null && event.spotsRemaining != null) {
        attendeesCount = event.capacity - event.spotsRemaining;
        // Ensure it's not negative
        attendeesCount = Math.max(0, attendeesCount);
      } else if (event.capacity != null && event.spotsRemaining == null) {
        // If spotsRemaining is not set, assume all spots are taken
        attendeesCount = event.capacity;
      }
      
      console.log(`Event: ${event.title}, Capacity: ${event.capacity}, Spots: ${event.spotsRemaining}, Attendees: ${attendeesCount}`); // Debug
      
      return {
        eventId: event._id,
        title: event.title,
        type: event.type,
        startDate: event.startDate,
        capacity: event.capacity || 0,
        spotsRemaining: event.spotsRemaining || 0,
        attendeesCount
      };
    });
    
    // Calculate total
    const totalAttendees = report.reduce((sum, event) => sum + event.attendeesCount, 0);
    
    console.log('Total attendees:', totalAttendees); // Debug log
    
    res.json({
      success: true,
      totalAttendees,
      eventsCount: report.length,
      events: report
    });
    
  } catch (error) {
    console.error('Error fetching attendees report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attendees report',
      error: error.message
    });
  }
};

// Additional endpoint for getting available filter options
export const getReportFilterOptions = async (req, res) => {
  try {
    // Get unique titles
    const titles = await Event.distinct('title');
    
    // Event types from your schema
    const types = ['booth', 'bazaar', 'trip', 'workshop', 'conference'];
    
    res.json({
      success: true,
      titles: titles.sort(),
      types
    });
    
  } catch (error) {
    console.error('Error fetching filter options:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch filter options',
      error: error.message
    });
  }
};