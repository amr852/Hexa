# Hexa — University Event Management System

## Project Title
Hexa — University Event Management System

## Project Theme

The University Event Management Application is a centralized web platform designed to streamline the planning, management, and participation of campus events. It enables the events office to create and oversee various event types — such as bazaars, trips (Cairo or Berlin), competitions, workshops, and conferences — while ensuring proper approval workflows. Students, TAs, and staff can browse, register for, and track events, while professors (doctors) can propose and manage academic workshops and conferences, subject to approval. Admins validate student/staff status and approve external company participation. External companies and vendors can register to join bazaars or career fairs, upload documentation, and interact with students.

---

## Table of Contents
- [Project Theme](#project-theme)
- [Motivation](#motivation)
- [Build status & Known Issues](#build-status--known-issues)
- [Tech / Frameworks used](#tech--frameworks-used)
- [Code style & Repository structure](#code-style--repository-structure)
- [Screenshots](#screenshots)
- [Features](#features)
- [Code Examples](#code-examples)
- [Installation](#installation)
- [API References](#api-references)
- [Tests](#tests)
- [How to Contribute](#how-to-contribute)
- [Credits](#credits)
- [License](#license)

---

## Motivation

Managing campus events across departments and multiple stakeholders is time-consuming and error-prone. Hexa centralizes event creation, approvals, vendor management, registrations, and reporting in a single portal so the Events Office, professors, admins, students, and vendors can operate on a single, consistent platform.

## Build status & Known Issues

- Build status: Development branch is functional locally; no CI pipeline is integrated yet.
- This project is still under development; several modules need enhancement. Known issues are listed below.:
	- Environment variables are required for database access, auth secret, and 3rd-party keys (e.g., Stripe, Cloudinary).
	- Not all feature edge-cases are exhaustively verified (e.g., payments or refunds in Stripe).
	- Some uploaded file storage uses Cloudinary; local dev requires proper setup or mocks.
    - emails are not always sent to the university domain (@guc.edu.eg)

---

## Tech / Frameworks used
- Node.js and Express (Backend API)
- MongoDB + Mongoose (flexible schema support and handling complex event documents
- React (client) with Vite (build tooling)
- Axios for client-server communication
- phosphor-react icons fo UI
- Stripe (for payments)
- Cloudinary for file uploads
- Postman for testing
- Nodemailer (email notifications)

---

## Code style & Repository structure

The repo uses a folder structure modelled by feature:

- `client/` — React application (Vite)
	- `src/` — React components and pages
	- `components/` — Shared UI components (Sidebar, Header, Wallet, etc.)

- `server/` — Backend (Express)
	- `models/` — Mongoose schema files
	- `controllers/` — API endpoints logic
	- `routes/` — Route definitions
	- `middleware/` — Authentication and other middleware

Naming conventions in the codebase:
- React component files use `PascalCase.jsx`.
- Files for Express endpoints use `camelCase.js` within `controllers` and `routes`.

Code Style:
- JS formatting.
- Indent Style.

---

## Screenshots

### Login Page
![Login Page](client/public/screenshots/login.jpg)

### Events Office Dashboard
![Events Office Dashboard](client/public/screenshots/events-office-dashboard.jpg)

### Events Listing
![Events](client/public/screenshots/events.jpg)

### Wallet Modal
![Wallet](client/public/screenshots/wallet.jpg)

### Attendees Report
![Attendees Report](client/public/screenshots/attendees-report.jpg)


---

## Features
- Multiple Role Management: Student, TA, Staff, Professor, Admin, Events Office, Vendor.
- Event Types support: Bazaars, Trips, Competitions, Workshops, Conferences, GymSessions, Booths/Court reservations.
- Approval workflow: Events, vendors, and content go through an approval process.
- Registration and attendance tracking, including capacity and waitlists.
- Vendor applications and document management.
- Wallet and payments (Stripe integration for paid events).
- Notification system (read/unread) for key user actions.
- Email Notifications to be sent into personal mail.
- Polls and voting (used by Events Office for conflict resolution).
- Ratings and comments for events (with one rating per user).
- Export/Reports: Attendees and Sales reports (admin/events office).

---

## Code Examples

### 1) login backend function 

```js

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ message: "❌ Invalid credentials." });

    if (user.isBlocked) {
      return res.status(403).json({ message: "Your account has been blocked" });
    }

    // --- Compare password (Using the 'main' branch's version) ---
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return res.status(400).json({ message: "❌ Invalid credentials." });

    if (!user.verified) {
      if (user.role === 'pending') {
        return res.status(403).json({ message: "Your account is pending admin approval." });
      }
      return res.status(403).json({ code: 'ACCOUNT_NOT_VERIFIED', message: "Your account is not verified." });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "1d" });

    user.passwordHash = undefined;
    res.json({ message: "✅ Login successful.", token, user });

  } catch (error) {
    next(error);
  }
};
```

### 2) Sample basckend function to delete an event by id

```js
// server/src/controller/EventOfficeController.js
export async function deleteEvent(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid event ID format." });
    }

    // Find the event first (don't delete yet)
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    // Check if there are any registrations for this event
    const registrationCount = await Registration.countDocuments({ event: id });

    if (registrationCount > 0) {
      return res.status(400).json({
        message: `Cannot delete this event. There are ${registrationCount} registered user(s).`,
        registeredUsers: registrationCount,
      });
    }

    // If no registrations exist, proceed with deletion
    await Event.findByIdAndDelete(id);

    res
      .status(200)
      .json({ message: `✅ ${event.type || "Event"} deleted successfully.` });
  } catch (err) {
    next(err);
  }
}
```

### 3) React example to handle delete functionality (front-end):

```js
// client/src/components/Eventscard.jsx
const handleDelete = async () => {
    // Local deletion function
    const doDelete = async () => {

    let deleteUrl =
      userRole === "events_office" || userRole === "admin"
        ? `http://localhost:3000/api/events-office/events/${event._id}`
        : getApiUrl(type, event._id);

    if (!deleteUrl) {
      console.error(`Deletion for event type "${type}" is not configured.`);
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await axios.delete(deleteUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success(response.data?.message || "Event deleted successfully.");
      onDelete(event._id);
      setIsModalOpen(false);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete event.");
    }
    };

    // If a parent wants to take responsibility for confirmation show, call them
    if (onRequestDelete) {
      onRequestDelete(event, doDelete);
      return;
    }

    if (!window.confirm("Are you sure you want to delete this event?")) return;
    await doDelete();
  };
```

### 4) Wallet fetch (balance) function

```js
// server/src/controller/walletController.js
export const getWallet = asyncHandler(async (req, res) => {
  if (!ALLOWED_ROLES_FOR_WALLET.includes(req.user.role)) {
    return res.status(403).json({ 
      message: 'Access denied. Your role does not support wallet functionality.' 
    });
  }

  const userId = req.user._id;
  const wallet = await Wallet.findOne({ user: userId });

  if (!wallet) {
    const newWallet = await Wallet.create({ user: userId, balance: 0 });
    return res.status(201).json({
      message: 'Wallet created.',
      balance: newWallet.balance,
      walletId: newWallet._id,
    });
  }

  res.status(200).json({
    balance: wallet.balance,
    walletId: wallet._id,
  });
});
```

### 5) Wallet fetch (balance) frontend

```js
// client/src/components/Header.jsx
const fetchBalance = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await axios.get("http://localhost:3000/api/wallet", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setBalance(data.balance);
    } catch (error) {
      console.error("Failed to fetch wallet balance:", error);
    }
  }, [token]);
```

---

## Installation

1. Clone the repository:

```sh
git clone https://github.com/Advanced-Computer-Lab-2025/Hexa.git
cd Hexa
```

2. Set environment variables in root or `server/.env` and `client/.env`: (Example `.env` entries)

```
PORT=3000
MONGO_URI=<your-mongo-connection-string>
JWT_SECRET=<your-jwt-secret>
STRIPE_SECRET_KEY=<your-stripe-secret>
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

3. Install dependencies and run each app:

Server (from root or `server/`):

```sh
cd server
npm install
npm run dev
```

Client (from `client/`):

```sh
cd client
npm install
npm run dev
```

4. Update the `client` `vite.config` or `api` base URLs to point to your server during development (e.g., `http://localhost:3000`).

---

## API References

Below are example endpoints:

- Authentication
	- POST /api/auth/signup - Register a new user
	- POST /api/auth/login - Login a user and return JWT
- Events
	- GET /api/events - List public events
	- POST /api/events - Create new event (events_office only)
	- GET /api/events/:id - Event detail
- Vendor Applications
	- POST /api/vendor/apply - Vendor application submission
	- GET /api/events-office/vendor-applications - (events_office) list pending/approved vendor apps
- Wallet / Payments
	- GET /api/wallet - Get user wallet balance
- Notifications
	- GET /api/notifications - List notifications (user)
	- PUT /api/notifications/:id/read - Mark as read

---

## Tests

- Postman for Testing the Backend

### Login in as Admin (POST)
![Login Page](client/public/screenshots/login-test.jpg)

### View the Attendees report (GET)
![Events Office Dashboard](client/public/screenshots/attendees-test.jpg)

### View All System Users (GET) 
![Events](client/public/screenshots/all-users-test.jpg)

### View All Vendor Applications (GET)
![Wallet](client/public/screenshots/get-vendor-apps-test.jpg)

### Delete an Event by ID (DELETE)
![Attendees Report](client/public/screenshots/delete-event-test.jpg)

---

## How to Contribute
We welcome contributions of any kind — bug fixes, improvements, documentation updates, and new features.

1. Fork the repo, create a feature branch `feature/<feature-name>`or `fix/<issue-name>`.
2. Run the system locally and ensure existing features still work, and add tests for any new behavior or bug fixes.
3. Commit using clear messages and follow existing code style.
4. Open a pull request against `main`describing:
   - What you changed
   - Why the change is needed
   - Screenshots (for UI changes)
   - Test results (if applicable)

If you find a bug but cannot fix it, feel free to open an issue — contributions are not limited to code.

---

## Credits

- Stripe for payments integration
- Cloudinary for image uploads
- Nodemailer for email delivery
- Phosphor Icons for UI icons
- a youtube video for building a simple MERN Stack Website: https://www.youtube.com/watch?v=F9gB5b4jgOI&t=1s

---

## License

This project is licensed under the Apache License 2.0.  
The full license text is available in the `LICENSE` file.

This license applies only to the source code of this repository.  
Third-party services used in this project — such as Stripe, Cloudinary, MongoDB Atlas, and others — each have their own terms of service and licenses that users must comply with independently.

---

If you want, I can now:
- Insert real screenshots into `client/public/screenshots/` and add to the README.
- Fill-in more detailed API route documentation (request/response payloads) from the `server/routes` folder.
- Add concrete unit tests and Postman examples to `docs/` and a GitHub Actions CI workflow.
