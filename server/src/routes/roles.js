/**
 * Middleware to check if the user has one of the specified roles.
 * @param {string[]} allowedRoles - An array of role strings that are allowed access.
 * @returns {function} Express middleware function.
 */
export const hasRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(403).json({ message: 'Forbidden: No role specified.' });
    }

    const userRole = req.user.role;

    if (allowedRoles.includes(userRole)) {
      return next(); // User has one of the allowed roles, proceed.
    }

    return res.status(403).json({ message: 'Forbidden: You do not have permission to perform this action.' });
  };
};

// Specific middleware for convenience, using the generic hasRole checker.
export const isAdmin = hasRole(['admin']);
export const isEventsOffice = hasRole(['events_office']);
export const isProfessor = hasRole(['professor']);
// A new middleware for actions that either an admin or events office can perform.
export const isAdminOrEventsOffice = hasRole(['admin', 'events_office']);
