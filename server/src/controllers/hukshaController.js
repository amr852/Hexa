import asyncHandler from 'express-async-handler';
import Ticket from '../models/Ticket.js'; // Import the Ticket model

const RESPONSES = [
  // --- GENERAL / SYSTEM ---
  {
    keywords: ['hello', 'hi', 'hey', 'greetings', 'good morning', 'good afternoon'],
    answer: "Hello! I'm Huksha. I can help you **navigate the portal**, **answer questions** about events and payments, or **create support tickets** for you. Just ask! For a full list of my abilities, type 'help'.",
    allowedRoles: ['all'] 
  },
  {
    keywords: ['dashboard', 'home', 'main', 'menu', 'start', 'landing', 'front'],
    answer: 'Sure, taking you to your main dashboard now.',
    path: 'DASHBOARD',
    allowedRoles: ['all']
  },
  {
    keywords: ['password', 'forgot', 'reset', 'change', 'update', 'lost', 'credential', 'login issue'],
    answer: 'If you forgot your password, go to the Reset Password page from the login screen. An email with reset instructions will be sent to your registered email.',
    path: '/forgot-password',
    allowedRoles: ['all']
  },
  {
    keywords: ['verify', 'verification', 'activate', 'unverified', 'confirm', 'email link', 'activation'],
    answer: "If your account is not verified, you should have received a verification link in your email. If you can't find it, you can request a new one from the 'Account Not Verified' page after a failed login attempt.",
    path: '/account-not-verified',
    allowedRoles: ['all']
  },
  {
    keywords: ['help', 'guide', 'assistance', 'what can you do', 'commands', 'features', 'abilities'],
    answer: "Here is a list of things I can help you with:\n\n**Navigation**\n• Go to your **'dashboard'**\n• View all **'events'** or your **'my registrations'**\n• See the **'gym schedule'** or **'reserve a court'**\n• Find **'loyalty partners'** or view your **'favorites'**\n\n**Information & How-To**\n• Ask about **'password'** resets or **'email verification'**\n• Learn how to **'pay for an event'** or check your **'wallet balance'**\n• Understand the **'refund policy'** or how to get a **'certificate'**\n\n**Actions**\n• Type **'ticket: [your issue]'** to create a support ticket.",
    allowedRoles: ['all']
  },
  
  // --- VENDOR SPECIFIC (Based on IDs 3, 62, 64, 67, 70) ---
  {
    keywords: ['tax card', 'logo', 'validity', 'verify company', 'upload documents', 'document', 'proof', 'company info'],
    answer: 'To prove company validity, you must upload your Tax Card and Company Logo in your profile settings. Ensure the files are clear.',
    allowedRoles: ['vendor', 'admin', 'events_office']
  },
  {
    keywords: ['visitor', 'id', 'upload id', 'bazaar personnel', 'booth personnel', 'ids', 'personnel', 'worker'],
    answer: 'For accepted bazaars or booths, you must upload the IDs of all individuals who will be attending the stand. This is required for security clearance.',
    allowedRoles: ['vendor']
  },
  {
    keywords: ['pay fees', 'participation fee', 'payment deadline', '3 days', 'fee', 'deadline', 'due date'],
    answer: 'Once your booth or bazaar request is accepted, you have exactly 3 days to pay the participation fees. Failure to pay within this timeframe will cancel your request.',
    allowedRoles: ['vendor']
  },
  {
    keywords: ['cancel request', 'withdraw', 'participation', 'cancellation', 'pull out', 'back out'],
    answer: 'You can cancel your participation request only if you have NOT paid the fees yet. If you have already paid, please contact the Events Office directly.',
    allowedRoles: ['vendor']
  },
  {
    keywords: ['join loyalty', 'loyalty program application', 'discount rate', 'apply', 'loyalty application'],
    answer: 'Vendors can apply to the GUC Loyalty Program. You will need to provide a discount rate, promo code, and agree to terms and conditions.',
    allowedRoles: ['vendor']
  },

  // --- STUDENT / STAFF / PROFESSOR (Based on IDs 22, 28, 30, 79) ---
  {
    keywords: ['refund', 'cancel registration', 'money back', 'cancellation policy', 'reimbursement', 'policy'],
    answer: 'You can cancel your registration and receive a full refund to your wallet ONLY if the event is more than 2 weeks away. Cancellations within 2 weeks of the event are non-refundable.',
    allowedRoles: ['student', 'staff', 'ta', 'professor']
  },
  {
    keywords: ['certificate', 'attendance', 'proof', 'completion', 'workshop certificate'],
    answer: 'Upon successfully finishing a workshop, a certificate of attendance will be automatically sent to your registered email.',
    allowedRoles: ['student', 'staff', 'ta', 'professor']
  },
  {
    keywords: ['favorite', 'favorites', 'wishlist', 'save event', 'bookmark', 'saved'],
    answer: 'You can add events to your favorites list to track them easily. Would you like to view your favorites now?',
    path: '/favorites',
    allowedRoles: ['student', 'staff', 'ta', 'professor']
  },
  {
    keywords: ['rate', 'rating', 'review', 'comment'],
    answer: "After an event has passed, you can rate it or leave a comment from the 'My Registrations' page. This helps organizers and other users.",
    path: '/my-registrations',
    allowedRoles: ['student', 'staff', 'ta', 'professor']
  },
  {
    keywords: ['reserve court', 'football', 'tennis', 'basketball', 'book court', 'booking', 'court', 'sports', 'play'],
    answer: 'Students can reserve sports courts by selecting free dates and times. Your reservation will automatically link to your GUC ID.',
    allowedRoles: ['student']
  },

  // --- PROFESSOR SPECIFIC (Based on IDs 38, 43, 44) ---
  {
    keywords: ['my workshop', 'participants', 'spots left', 'remaining spots'],
    answer: 'You can view the list of registered participants and the number of remaining spots for your workshops in your dashboard under "My Workshops".',
    path: '/professor/workshops',
    allowedRoles: ['professor']
  },
  {
    keywords: ['workshop status', 'accepted', 'rejected', 'edits', 'approval', 'status', 'proposal'],
    answer: 'Check your dashboard to see if your workshop proposal was accepted, rejected, or if the Events Office requested specific edits.',
    allowedRoles: ['professor']
  },

  // --- EVENTS OFFICE / ADMIN (Based on IDs 47, 49, 52, 54) ---
  {
    keywords: ['archive', 'old events', 'past events'],
    answer: 'Events that have already passed are automatically archived. You can view them in the Archive section.',
    allowedRoles: ['events_office', 'admin']
  },
  {
    keywords: ['export', 'excel', 'sheet', 'attendee list', 'download', 'spreadsheet', 'list'],
    answer: 'You can export the names of registered attendees for any event (excluding conferences) into an .xlsx sheet from the event details page.',
    allowedRoles: ['events_office']
  },
  {
    keywords: ['report', 'analytics', 'attendees count', 'total numbers'],
    answer: 'You can generate reports showing total attendee numbers, filtered by event type, date, or name.',
    path: '/reports/attendees',
    allowedRoles: ['events_office', 'admin']
  },
  {
    keywords: ['sales', 'revenue', 'income', 'money made', 'profit', 'earnings', 'financials'],
    answer: 'Sales reports are available showing revenue from different events. You can sort these by revenue (highest/lowest) and filter by date.',
    path: '/reports/sales',
    allowedRoles: ['events_office', 'admin']
  },
  {
    keywords: ['restrict', 'restriction', 'limit users', 'limit', 'allow', 'permissions', 'access'],
    answer: 'When creating or editing an event, you can restrict it to specific user roles (e.g., Students only, or Staff only).',
    allowedRoles: ['events_office']
  },

  // --- GENERAL FEATURES (Existing + Updated) ---
  {
    keywords: ['upload', 'pdf', 'file', 'image', 'attach', 'attachment'],
    answer: 'You can upload images and PDF files (max 10MB) using the attachment button in chat.',
    allowedRoles: ['all']
  },
  {
    keywords: ['balance', 'check balance', 'my wallet', 'wallet balance', 'how much money', 'credit'],
    answer: 'You can check your current wallet balance and transaction history by clicking on the wallet display in the header. From there you can also top-up your balance.',
    allowedRoles: ['student', 'staff', 'ta', 'professor', 'vendor']
  },
  {
    keywords: ['gym', 'yoga', 'pilates', 'zumba', 'kick-boxing', 'aerobics', 'gym session', 'fitness', 'class'],
    answer: 'You can view the schedule for all gym sessions like Yoga, Zumba, and Kick-boxing and register for them from the Gym Schedule page.',
    path: '/gymsessions',
    allowedRoles: ['student', 'staff', 'ta', 'professor']
  },
  {
    keywords: ['payment', 'wallet', 'money', 'send', 'transfer'],
    answer: 'You can pay for workshops/trips using Credit Card (Stripe) or your Wallet balance. You can also transfer money to other users via chat.',
    allowedRoles: ['student', 'staff', 'ta', 'professor', 'vendor']
  },
  {
    keywords: ['event', 'events', 'bazaar', 'workshop', 'trip', 'find', 'upcoming'],
    answer: 'You can view all upcoming events. You can filter them by name, location, type, or date, and sort them by date.',
    path: '/events',
    allowedRoles: ['all']
  },
  {
    keywords: ['ticket', 'support', 'issue', 'problem', 'contact support', 'help me'],
    answer: "To open a support ticket, please type 'ticket:' followed by your issue.",
    path: '/conversations/tickets',
    allowedRoles: ['all']
  },
  {
    keywords: ['register', 'registration', 'join'],
    answer: 'To register for an event, click the "Register" button on the event card. If you cancel 2 weeks prior, the amount is refunded to your wallet.',
    allowedRoles: ['student', 'staff', 'ta', 'professor']
  },
  {
    keywords: ['poll', 'vote', 'voting', 'conflict'],
    answer: 'Polls are used to resolve scheduling conflicts between vendors. You can vote for which vendor you want to see on campus.',
    allowedRoles: ['student', 'staff', 'ta', 'professor']
  },
  {
    keywords: ['loyalty', 'discount', 'promo', 'partner', 'partners'],
    answer: 'You can view a list of all Loyalty Program partners, their discount rates, and promo codes in the Loyalty section.',
    path: '/loyalty-program/partners',
    allowedRoles: ['student', 'staff', 'ta', 'professor', 'events_office', 'admin']
  },
  {
    keywords: ['bye', 'goodbye', 'thanks', 'thank you'],
    answer: "You're welcome! Feel free to ask me anything else.",
    allowedRoles: ['all']
  },
];

export const getHukshaResponse = (question, userRole) => {
  // Normalize and split the user's question into words
  const questionWords = question.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/);

  let bestMatch = {
    score: 0,
    answer: null,
    path: null,
  };

  // Iterate through all possible responses and score them
  for (const response of RESPONSES) {
    // ✅ NEW: Role check. Skip this response if the user's role is not in the allowedRoles array.
    const isRoleAllowed = response.allowedRoles.includes('all') || response.allowedRoles.includes(userRole);
    if (!isRoleAllowed) {
      continue; // Skip to the next response
    }

    let currentScore = 0;
    for (const keyword of response.keywords) {
      if (questionWords.includes(keyword)) {
        currentScore++;
      }
    }

    // If this response has a higher score, it becomes the new best match
    if (currentScore > bestMatch.score) {
      bestMatch = {
        score: currentScore,
        answer: response.answer,
        path: response.path || null,
      };
    }
  }

  // Default fallback
  if (bestMatch.score === 0 || !bestMatch.answer) {
    return { answer: `I couldn't find a specific answer for that. You can try asking about events, payments, or password resets. For direct help, type 'ticket:' followed by your issue.` };
  }

  return { answer: bestMatch.answer, path: bestMatch.path };
};

export const hukshaRespond = asyncHandler(async (req, res) => {
  const { question } = req.body;
  const userId = req.user.id; // Get user ID from the authenticated request

  if (!question || typeof question !== 'string') {
    return res.status(400).json({ message: 'Question is required.' });
  }

  const lowerQuestion = question.trim().toLowerCase();

  // --- TICKET CREATION LOGIC ---
  // 



  // Detects if the user is trying to open a ticket using the command format
  if (lowerQuestion.startsWith('ticket:') || lowerQuestion.startsWith('open ticket:')) {
    
    // Extract everything after the first colon as the description
    const description = question.split(':').slice(1).join(':').trim();

    if (!description) {
      return res.status(200).json({ 
        answer: "It looks like you want to open a ticket, but you didn't provide any details. Please try again like this: 'ticket: I cannot find the event page'." 
      });
    }

    try {
      // Create and save the ticket to the database
      const newTicket = await Ticket.create({
        user: userId,
        description: description,
        subject: `Bot Ticket: ${description.substring(0, 30)}${description.length > 30 ? '...' : ''}`, // Create a short subject from description
        priority: 'medium',
        status: 'open'
      });

      return res.status(200).json({ 
        answer: `✅ Support Ticket Created Successfully! (Ticket ID: ${newTicket._id.toString().slice(-6)}). Our support team has received your issue: "${description}". We will get back to you shortly.` 
      });

    } catch (error) {
      console.error("Ticket creation failed:", error);
      return res.status(200).json({ 
        answer: "I tried to open a ticket for you, but I encountered a system error. Please try again later or contact support via email." 
      });
    }
  }

  // --- STANDARD RESPONSE LOGIC ---
  // If not a ticket command, proceed with standard keyword matching
  let { answer, path } = getHukshaResponse(question, req.user.role);

  // Handle dynamic paths
  if (path === 'DASHBOARD') {
    const userRole = req.user.role;
    switch (userRole) {
      case 'admin': path = '/admin'; break;
      case 'professor': path = '/professor/dashboard'; break;
      case 'vendor': path = '/vendor-dashboard'; break;
      case 'events_office': path = '/eventsofficedashboard'; break;
      case 'student': path = '/student-dashboard'; break;
      case 'ta': path = '/ta-dashboard'; break;
      case 'staff': path = '/staff-dashboard'; break;
      default: path = '/';
    }
  }
  
  // Return answer (frontend will insert into chat)
  res.status(200).json({ answer, path });
});