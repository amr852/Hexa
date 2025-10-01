# Hexa

Schemas/Models:

📄 User.js
Requirements covered:
Different roles: student, TA, staff, doctor (professor), admin, events office, vendors.
Users must be verified by admins.
Vendors (external companies) need profiles with documents, tax card, logo, and approval status.
Users should have personal info (name, GUC ID, email, phone).
Authentication (passwordHash).

📄 Document.js
Requirements covered:
Vendors and companies must upload documentation (tax cards, contracts, etc.).
Events may have attached documents (guidelines, brochures).
Need a generic model for uploaded files with ownership reference.

📄 Event.js
Requirements covered:
Supports different event types: bazaars, trips (Cairo/Berlin), competitions, workshops, conferences, gym sessions, court reservations.
Each event has organizer (user or vendor).
Events need approval workflow (events office/admin validation).
Events should include capacity, registration, pricing.
Events may involve vendors (bazaars/career fairs).
Participants list for students and staff.
Support for polls, ratings, documents.
Status tracking: draft, pending, approved, published, cancelled.

📄 Registration.js
Requirements covered:
Students/staff should be able to register for events.
Registration status: registered, waitlisted, attended, cancelled.
Payments (for trips, workshops, conferences with fees).
Uniqueness: one registration per user per event.

📄 Comment.js
Requirements covered:
Students and staff should be able to interact with events (comments/discussions).
Support for threaded comments (parent/child).

📄 Rating.js
Requirements covered:
Participants can rate events (e.g., workshops, conferences).
Each user can rate only once per event.
Ratings should affect event average rating.

📄 Notification.js
Requirements covered:
Users should receive notifications: event approval, registration confirmation, vendor approval, updates, cancellations.
Notifications should track whether they’re read/unread.

📄 Poll.js
Requirements covered:
Events can include polls (e.g., for choosing trip locations, gathering feedback).
Polls need options with votes tied to users.

📄 Court.js
Requirements covered:
System must support court reservations (sports facilities on campus).
Courts should have bookings (connected to Registration).

📄 GymSession.js
Requirements covered:
System must support gym session scheduling (fitness classes, training sessions).
Sessions have instructors (staff/TA), participants, status, timing.


.env file:
PORT=3000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster-host>/?retryWrites=true&w=majority&appName=HexaCluster 



testing Branch 