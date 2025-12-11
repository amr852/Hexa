import Event from '../models/Event.js';
import Transaction from '../models/Transaction.js';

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
    
    console.log('Filter applied:', filter);
    // Debug log
    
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
        attendeesCount 
= Math.max(0, attendeesCount);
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
        spotsRemaining: event.spotsRemaining ||
0,
        attendeesCount
      };
    });
    // Calculate total
    const totalAttendees = report.reduce((sum, event) => sum + event.attendeesCount, 0);
    
    console.log('Total attendees:', totalAttendees);
    // Debug log
    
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
    const types = ['booth', 'bazaar', 'trip', 'workshop', 'conference', 'delivery']; // ADD 'delivery'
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

/**
 * Get sales report containing all revenue from different events
 * Supports filtering by event type and/or date
 * Supports sorting by revenue (ascending/descending)
 */
export const getSalesReport = async (req, res) => {
  try {
    const { eventType, startDate, endDate, sortBy = 'desc' } = req.query;
    const pipeline = [];

    // Step 1: Match only completed payment transactions
    pipeline.push({ 
      $match: {
        type: 'payment',
        status: 'completed'
      }
    });
    // Step 2: Lookup Events directly referenced
    pipeline.push({
      $lookup: {
        from: 'events',
        let: { refId: '$reference', refModel: '$referenceModel' },
        pipeline: [
          {
            $match: {
              $expr: {
             
                $and: [
                  { $eq: ['$$refModel', 'Event'] },
                  { $eq: ['$_id', '$$refId'] }
                ]
              }
            }
          
            }
        ],
        as: 'eventData'
      }
    });
    // Step 3: Lookup VendorApplications
    pipeline.push({
      $lookup: {
        from: 'vendorapplications',
        let: { refId: '$reference', refModel: '$referenceModel' },
        pipeline: [
          {
            $match: {
              $expr: {
               
                $and: [
                  { $eq: ['$$refModel', 'VendorApplication'] },
                  { $eq: ['$_id', '$$refId'] }
                ]
              }
            }
          }
  
          ],
        as: 'vendorData'
      }
    });
    // Step 4: Extract vendor application
    pipeline.push({
      $addFields: {
        vendorApp: { $arrayElemAt: ['$vendorData', 0] }
      }
    });
    // Step 5: Lookup event from vendor application
    // This handles BOTH bazaar (vendorApp.bazaar) and booth (vendorApp.boothEvent)
    pipeline.push({
      $lookup: {
        from: 'events',
        let: { 
          bazaarId: '$vendorApp.bazaar',
          boothEventId: '$vendorApp.boothEvent'
        },
        pipeline: [
          {
  
            $match: {
              $expr: {
                $or: [
                  { $eq: ['$_id', '$$bazaarId'] },
                  { $eq: ['$_id', '$$boothEventId'] }
             
                ]
              }
            }
          }
        ],
        as: 'vendorEventData'
      }
    });
    
    // --- START: New Lookup for FoodDeliveryApplication (Booth Delivery Service) ---
    pipeline.push({
      $lookup: {
        from: 'fooddeliveryapplications', // Assuming your collection name is plural
        let: { refId: '$reference', refModel: '$referenceModel' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$$refModel', 'FoodDeliveryApplication'] },
                  { $eq: ['$_id', '$$refId'] }
                ]
              }
            }
          }
        ],
        as: 'foodDeliveryData'
      }
    });
    // --- END: New Lookup ---

    // Step 6: Extract applications
    pipeline.push({
      $addFields: {
        vendorApp: { $arrayElemAt: ['$vendorData', 0] }, // Re-extract here for clarity
        foodDeliveryApp: { $arrayElemAt: ['$foodDeliveryData', 0] } // Extract food delivery application
      }
    }); 

    // Step 7: Combine all event sources and synthesize event objects
    pipeline.push({
      $addFields: {
        event: {
          $cond: [
            { $gt: [{ $size: '$eventData' }, 0] },
            { $arrayElemAt: ['$eventData', 0] },
            {
              $cond: [
                { $gt: [{ $size: '$vendorEventData' }, 0] },
                { $arrayElemAt: ['$vendorEventData', 0] },
                // Fallback 1: Synthetic event for Vendor Applications (Booth)
                {
                  $cond: [
                    { $gt: [{ $size: '$vendorData' }, 0] }, 
                    {
                      _id: '$vendorApp._id',
                      title: { $ifNull: ['$vendorApp.location', 'Vendor Application'] },
                      type: { $ifNull: ['$vendorApp.applicationType', 'booth'] },
                      startDate: '$vendorApp.appliedAt',
                      endDate: '$vendorApp.appliedAt',
                      location: { room: '$vendorApp.location' },
                      status: '$vendorApp.status'
                    },
                    // Fallback 2: Synthetic event for Food Delivery Service
                    {
                      $cond: [
                        { $gt: [{ $size: '$foodDeliveryData' }, 0] }, // Check for FoodDeliveryApplication payment
                        {
                          _id: '$foodDeliveryApp._id',
                          title: 'Booth Delivery Service',
                          type: 'delivery', // Assign new 'delivery' type
                          startDate: '$foodDeliveryApp.createdAt',
                          endDate: '$foodDeliveryApp.createdAt',
                          location: { room: 'Online/Delivery' },
                          status: '$foodDeliveryApp.status'
                        },
                        // Final fallback for transactions with no associated event
                        null 
                      ]
                    }
                  ]
                }
              ]
            }
          ]
        }
      }
    });

    // Step 8: Filter out transactions without valid events
    pipeline.push({
      $match: {
        event: { $exists: true, $ne: null }
      }
    });

    // Step 9: Apply filters
    const filterStage = {};
    if (eventType) {
      const validEventTypes = ['workshop', 'trip', 'bazaar', 'booth', 'conference', 'delivery']; // ADD 'delivery'
      if (validEventTypes.includes(eventType.toLowerCase())) {
        filterStage['event.type'] = eventType.toLowerCase();
      } else {
        return res.status(400).json({
          success: false,
          message: 'Invalid event type. Valid types: workshop, trip, bazaar, booth, conference, delivery' // UPDATE MESSAGE
        });
      }
    }

    if (startDate || endDate) {
      filterStage['event.startDate'] = {};
      if (startDate) {
        filterStage['event.startDate'].$gte = new Date(startDate);
      }
      if (endDate) {
        filterStage['event.startDate'].$lte = new Date(endDate);
      }
    }

    if (Object.keys(filterStage).length > 0) {
      pipeline.push({ $match: filterStage });
    }

    // Step 10: Group by event
    pipeline.push({
      $group: {
        _id: '$event._id',
        eventTitle: { $first: '$event.title' },
        eventType: { $first: '$event.type' },
        eventStartDate: { $first: '$event.startDate' },
        eventEndDate: { $first: '$event.endDate' },
        eventLocation: { $first: '$event.location' },
        eventStatus: { $first: 
'$event.status' },
        totalRevenue: { $sum: '$amount' },
        transactionCount: { $sum: 1 },
        currency: { $first: '$event.currency' }
      }
    });
    // Step 11: Sort by revenue
    const sortOrder = sortBy.toLowerCase() === 'asc' ? 1 : -1;
    pipeline.push({ $sort: { totalRevenue: sortOrder } });

    // Step 12: Add overall summary
    pipeline.push({
      $group: {
        _id: null,
        events: {
          $push: {
            eventId: '$_id',
            eventTitle: '$eventTitle',
            eventType: '$eventType',
         
            eventStartDate: '$eventStartDate',
            eventEndDate: '$eventEndDate',
            eventLocation: '$eventLocation',
            eventStatus: '$eventStatus',
            totalRevenue: '$totalRevenue',
            transactionCount: '$transactionCount',
            currency: '$currency'
          }
        
          },
        totalRevenue: { $sum: '$totalRevenue' },
        totalTransactions: { $sum: '$transactionCount' },
        totalEvents: { $sum: 1 }
      }
    });
    // Step 13: Project final structure
    pipeline.push({
      $project: {
        _id: 0,
        summary: {
          totalRevenue: '$totalRevenue',
          totalTransactions: '$totalTransactions',
          totalEvents: '$totalEvents',
          currency: 'EGP'
        },
        events: 1
     
        }
    });

    const result = await Transaction.aggregate(pipeline);
    if (!result || result.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          summary: {
            totalRevenue: 0,
            totalTransactions: 0,
            totalEvents: 0,
            currency: 'EGP'
      
          },
          events: []
        },
        filters: { eventType, startDate, endDate },
        sortBy
      });
    }

    return res.status(200).json({
      success: true,
      data: result[0],
      filters: { eventType, startDate, endDate },
      sortBy
    });
    } catch (error) {
    console.error('Error generating sales report:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate sales report',
      error: error.message
    });
    }
};

export const getSalesBreakdownByType = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const pipeline = [];

    pipeline.push({
      $match: {
        type: 'payment',
        status: 'completed'
      }
    });
    // Lookup Events directly
    pipeline.push({
      $lookup: {
        from: 'events',
        let: { refId: '$reference', refModel: '$referenceModel' },
        pipeline: [
          {
            $match: {
              $expr: {
                
                $and: [
                  { $eq: ['$$refModel', 'Event'] },
                  { $eq: ['$_id', '$$refId'] }
                ]
              }
            }
          }
   
          ],
        as: 'eventData'
      }
    });
    // Lookup VendorApplications
    pipeline.push({
      $lookup: {
        from: 'vendorapplications',
        let: { refId: '$reference', refModel: '$referenceModel' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: 
                [
                  { $eq: ['$$refModel', 'VendorApplication'] },
                  { $eq: ['$_id', '$$refId'] }
                ]
              }
            }
          }
    
          ],
        as: 'vendorData'
      }
    });
    
    // --- START: New Lookup for FoodDeliveryApplication (Booth Delivery Service) ---
    pipeline.push({
      $lookup: {
        from: 'fooddeliveryapplications',
        let: { refId: '$reference', refModel: '$referenceModel' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$$refModel', 'FoodDeliveryApplication'] },
                  { $eq: ['$_id', '$$refId'] }
                ]
              }
            }
          }
        ],
        as: 'foodDeliveryData'
      }
    });
    // --- END: New Lookup ---

    pipeline.push({
      $addFields: {
        vendorApp: { $arrayElemAt: ['$vendorData', 0] },
        foodDeliveryApp: { $arrayElemAt: ['$foodDeliveryData', 0] } // ADDED
      }
    });
    // ✅ UPDATED: Handle both bazaar and boothEvent
    pipeline.push({
      $lookup: {
        from: 'events',
        let: { 
          bazaarId: '$vendorApp.bazaar',
          boothEventId: '$vendorApp.boothEvent'
        },
        pipeline: [
          {
            $match: {
 
              $expr: {
                $or: [
                  { $eq: ['$_id', '$$bazaarId'] },
                  { $eq: ['$_id', '$$boothEventId'] }
                ]
         
              }
            }
          }
        ],
        as: 'vendorEventData'
      }
    });
    pipeline.push({
      $addFields: {
        event: {
          $cond: [
            { $gt: [{ $size: '$eventData' }, 0] },
            { $arrayElemAt: ['$eventData', 0] },
            {
              $cond: [
           
                { $gt: [{ $size: '$vendorEventData' }, 0] },
                { $arrayElemAt: ['$vendorEventData', 0] },
                // Fallback 1: Synthetic event for Vendor Applications (Booth)
                {
                  $cond: [
                    { $gt: [{ $size: '$vendorData' }, 0] },
                    {
                      _id: '$vendorApp._id',
          
                      title: { $ifNull: ['$vendorApp.location', 'Vendor Application'] },
                      type: { $ifNull: ['$vendorApp.applicationType', 'booth'] },
                      startDate: '$vendorApp.appliedAt',
                      endDate: '$vendorApp.appliedAt',
                      location: { room: '$vendorApp.location' },
   
                      status: '$vendorApp.status'
                    },
                    // Fallback 2: Synthetic event for Food Delivery Service
                    {
                      $cond: [
                        { $gt: [{ $size: '$foodDeliveryData' }, 0] },
                        {
                          _id: '$foodDeliveryApp._id',
                          title: 'Booth Delivery Service',
                          type: 'delivery',
                          startDate: '$foodDeliveryApp.createdAt',
                          endDate: '$foodDeliveryApp.createdAt',
                          location: { room: 'Online/Delivery' },
                          status: '$foodDeliveryApp.status'
                        },
                        null
                      ]
                    }
                  ]
                }
              ]
            }
          ]
        }
      }
    });
    pipeline.push({
      $match: {
        event: { $exists: true, $ne: null }
      }
    });
    if (startDate || endDate) {
      const dateFilter = {};
      if (startDate) dateFilter.$gte = new Date(startDate);
      if (endDate) dateFilter.$lte = new Date(endDate);
      
      pipeline.push({
        $match: { 'event.startDate': dateFilter }
      });
    }

    pipeline.push({
      $group: {
        _id: '$event.type',
        totalRevenue: { $sum: '$amount' },
        eventCount: { $addToSet: '$event._id' },
        transactionCount: { $sum: 1 }
      }
    });
    pipeline.push({
      $addFields: {
        eventCount: { $size: '$eventCount' }
      }
    });
    pipeline.push({ $sort: { totalRevenue: -1 } });

    pipeline.push({
      $group: {
        _id: null,
        breakdown: {
          $push: {
            eventType: '$_id',
            totalRevenue: '$totalRevenue',
            eventCount: '$eventCount',
            transactionCount: '$transactionCount'
     
          }
        },
        grandTotal: { $sum: '$totalRevenue' }
      }
    });
    const result = await Transaction.aggregate(pipeline);

    if (!result || result.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          breakdown: [],
          grandTotal: 0,
          currency: 'EGP'
        }
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        breakdown: result[0].breakdown,
        grandTotal: result[0].grandTotal,
        currency: 'EGP'
      },
      filters: { startDate, endDate }
    });
    } catch (error) {
    console.error('Error generating sales breakdown:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate sales breakdown',
      error: error.message
    });
    }
};