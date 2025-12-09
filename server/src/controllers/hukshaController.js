import asyncHandler from 'express-async-handler';
import Ticket from '../models/Ticket.js'; // Import the Ticket model

// Simple rule-based helper bot (Huksha)
// Returns quick answers for common system-related questions.

const RESPONSES = [
  {
    keywords: ['hello', 'hi', 'hey', 'greetings', 'good morning', 'good afternoon'],
    answer:
      "Hello! I'm Huksha, your virtual assistant. How can I help you today? You can ask me about system features like events, payments, or password resets.",
  },
  {
    keywords: ['password', 'forgot', 'reset', 'change', 'update'],
    answer:
      'If you forgot your password, go to the Reset Password page from the login screen. An email with reset instructions will be sent to your registered email. If you do not receive an email, check your spam or contact support.',
  },
  {
    keywords: ['upload', 'pdf', 'file', 'image', 'attach', 'attachment'],
    answer: 'You can upload images and PDF files (max 10MB) using the attachment button in chat. PDFs download with their original filename. If you have trouble uploading, ensure your file type is supported.',
  },
  {
    keywords: ['payment', 'wallet', 'money', 'send', 'transfer', 'funds', 'balance', 'top-up', 'add'],
    answer: 'You can manage your funds through your wallet. Use the money icon in chat to send money to other users. To add funds, open your wallet from the header and use the top-up feature. Make sure you have sufficient wallet balance for payments. For refunds or disputes, contact finance support.',
  },
  {
    keywords: ['event', 'share', 'events', 'bazaar', 'workshop', 'trip', 'find', 'see'],
    answer: 'You can view all upcoming events from the "All Upcoming Events" link in the sidebar. To share an event, click on it and use the "Share" button. Recipients will see a compact event card with a link to details.',
  },
  {
    keywords: ['help', 'guide', 'assistance', 'what can you do'],
    answer:
      "I can assist with questions about various features. For example, you can ask me about: 'how to reset my password', 'how to send money', 'how to register for an event', or 'what are the user roles?'. How can I help you?",
  },
  {
    keywords: ['verify', 'email', 'verification', 'activate', 'account'],
    answer: 'If your account needs verification, check your email for a verification link. If you didn’t receive one, use the Resend Verification option on your profile or contact support.',
  },
  {
    // This helps users know HOW to use the ticket command if they just ask for "support"
    keywords: ['ticket', 'support', 'help', 'issue', 'problem'],
    answer: "To open a support ticket, please type 'ticket:' followed by your issue. Example: 'ticket: I cannot access my wallet'.",
  },
  {
    keywords: ['dashboard', 'home', 'main', 'menu'],
    answer: 'You can return to your main dashboard at any time by clicking the HEXA logo in the top center of the header or by using the sidebar menu.',
  },
  {
    keywords: ['register', 'registration', 'join', 'attend'],
    answer: 'To register for an event like a trip or workshop, find it on the events page and click the "Register" button. If the button is disabled, it might be because the event is full, the registration deadline has passed, or it is not available for your user role.',
  },
  {
    keywords: ['gym', 'court', 'booking', 'reserve', 'yoga', 'basketball'],
    answer: 'Students can book court time slots or register for gym sessions like Yoga and Pilates through the "Gym Schedule" or "Courts" sections in the sidebar.',
  },
  {
    keywords: ['poll', 'vote', 'voting', 'conflict'],
    answer: 'Polls are used by the Events Office to resolve scheduling conflicts between vendors. GUC members can vote on polls to help decide which vendor gets a spot. You can find active polls in the sidebar.',
  },
  {
    keywords: ['chat', 'message', 'talk', 'find user'],
    answer: 'To start a new chat, go to the "My Conversations" page and use the search bar at the top to find a user by name or email. Clicking on a search result will open a new conversation.',
  },
  {
    keywords: ['loyalty', 'discount', 'promo', 'partner'],
    answer: 'The Loyalty Program allows GUC members to get discounts from approved vendors. You can view all participating vendors and their promo codes from the "Loyalty Partners" link in the sidebar.',
  },
  {
    keywords: ['create workshop', 'propose', 'new workshop'],
    answer: 'Professors can create and propose new workshops through their dashboard. Go to "Manage Workshops" and click "Create New Workshop" to fill out the required details for approval by the Events Office.',
  },
  {
    keywords: ['role', 'permission', 'student', 'professor', 'vendor', 'admin'],
    answer: 'Your role determines what you can do. Students can register for events and book courts. Professors can create workshops. Vendors can apply for bazaars and booths. Events Office and Admins manage the entire system.',
  },
];

export const getHukshaResponse = (question) => {
  // Normalize and split the user's question into words
  const questionWords = question.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/);

  let bestMatch = {
    score: 0,
    answer: null,
  };

  // Iterate through all possible responses and score them
  for (const response of RESPONSES) {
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
      };
    }
  }

  // Default fallback
  if (bestMatch.score === 0 || !bestMatch.answer) {
    return `I couldn't find a specific answer, but here are some suggestions: check the FAQ, try searching for keywords, or contact support. You asked: "${question}"`;
  }

  return bestMatch.answer;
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
  const answer = getHukshaResponse(question);
  
  // Return answer (frontend will insert into chat)
  res.status(200).json({ answer });
});