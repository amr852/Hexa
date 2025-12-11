import Notification from '../models/Notification.js';

/**
 * @desc    Get all notifications for the logged-in user
 * @route   GET /api/notifications
 * @access  Private
 */
export const getMyNotifications = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role; // Assuming user role is available in req.user

    // Fetch personal notifications AND broadcast notifications for user's role,
    // excluding broadcasts where userId is in excludeUsers
    const query = {
      $or: [
        { user: userId }, // Personal notifications
        {
          isBroadcast: true,
          targetRoles: { $in: [userRole] },
          $or: [
            { excludeUsers: { $exists: false } }, // No excludeUsers field
            { excludeUsers: { $nin: [userId] } }, // User not excluded
          ],
        },
      ],
    };
    
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(50);
    
    // Filter out loyalty program notifications that shouldn't be visible to admin/events_office
    // These notifications should ONLY go to student, staff, ta, professor
    const filteredNotifications = notifications.filter(notification => {
      if (notification.type === 'loyalty_partner_added' && (userRole === 'admin' || userRole === 'events_office')) {
        return false;
      }
      return true;
    });

    // Process notifications to add isRead status
    const processedNotifications = filteredNotifications.map(notification => {
      const notifObj = notification.toObject();

      if (notification.isBroadcast) {
        // For broadcast notifications, check if user is in readBy array
        notifObj.isRead = notification.readBy?.includes(userId) || false;
      } else {
        // For personal notifications, use the read field
        notifObj.isRead = notification.read;
      }

      return notifObj;
    });

    // Count unread notifications
    const unreadCount = processedNotifications.filter(n => !n.isRead).length;

    res.status(200).json({
      message: "Notifications fetched successfully",
      notifications: processedNotifications,
      unreadCount,
    });
  } catch (error) {
    next(error);
  }
};


/**
 * @desc    Mark a notification as read
 * @route   PUT /api/notifications/:id/read
 * @access  Private
 */
export const markNotificationAsRead = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const notificationId = req.params.id;

    // Find the notification the user is allowed to access
    const notification = await Notification.findOne({
      _id: notificationId,
      $or: [
        { user: userId },
        { isBroadcast: true, targetRoles: { $in: [userRole] } }
      ]
    });

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found or access denied."
      });
    }

    // Update based on notification type
    if (notification.isBroadcast) {
      // Only mark it read for THIS user
      if (!notification.readBy.includes(userId)) {
        notification.readBy.push(userId);
        await notification.save();
      }
    } else {
      // Personal notification: mark as read globally
      if (!notification.read) {
        notification.read = true;
        await notification.save();
      }
    }

    // Return unified structure
    const notifObj = notification.toObject();
    notifObj.isRead = notification.isBroadcast
      ? notification.readBy.includes(userId)
      : notification.read;

    res.status(200).json({
      message: "Notification marked as read.",
      notification: notifObj
    });

  } catch (error) {
    next(error);
  }
};


/**
 * @desc    Mark all notifications as read
 * @route   PUT /api/notifications/read-all
 * @access  Private
 */
export const markAllAsRead = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Mark all personal notifications as read
    await Notification.updateMany(
      { user: userId, read: false }, 
      { read: true }
    );

    // For broadcast notifications, add user to readBy array
    await Notification.updateMany(
      { 
        isBroadcast: true, 
        targetRoles: { $in: [userRole] },
        readBy: { $ne: userId } // Only update if user not already in readBy
      },
      { $addToSet: { readBy: userId } } // $addToSet prevents duplicates
    );

    res.status(200).json({ message: "All notifications marked as read." });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Internal helper to send a notification
 */
export const sendNotification = async (userId, title, message, type, data = {}) => {
  try {
    await Notification.create({
      user: userId,
      title,
      message,
      type,
      data
    });
  } catch (error) {
    console.error('Error sending notification:', error);
  }
};