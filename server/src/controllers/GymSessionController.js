import mongoose from 'mongoose';
import GymSession from '../models/GymSession.js';
import User from '../models/User.js';
import { sendEmail } from '../utils/sendEmail.js';


export async function createSession(req, res){
    
    try{
        const{date, time, duration, type, maxParticipants}= req.body;
        const session = await GymSession.create({ date, time, duration, type, maxParticipants});
        res.status(201).json(session);

    }catch (error) {
        console.error("Error creating gym session:", error);
        res.status(400).json({ message: 'Gym session can not be created :c', error: error.message });
    }
}


export async function getAllSessions(req, res) {
    try {
        const { status } = req.query;
        let filter = {};
        const userRole = req.user ? req.user.role : 'guest';
        const isEventsOffice = req.user.role === "events_office";

        if (isEventsOffice) {
            if (status) {
                filter.status = status;
            }
        } else {
            filter.status = { $ne: "cancelled" };

            if (status === 'active') {
                filter.status = 'active'; 
            }
            
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const currentTime = now.toTimeString().slice(0, 5);

            filter.$or = [
                { date: { $gt: today } },
                { 
                    date: { $gte: today, $lt: new Date(today.getTime() + 24*60*60*1000) },
                    time: { $gte: currentTime }
                }
            ];
        }

        const sessions = await GymSession.find(filter).sort({ date: 1, time: 1 });
        res.status(200).json(sessions);

    } catch (error) {
        console.error("Error fetching sessions:", error);
        res.status(500).json({ message: 'server error :c', error: error.message });
    }
}

export async function getSessionById(req, res){
    // ... (Your getSessionById function is unchanged)
    try{
        const session=await GymSession.findById(req.params.id).populate('attendees','firstName lastName email');
        if(!session) return res.status(404).json({message:'Session not found :c'});
        
        res.status(200).json(session);
    }
    catch (error){
        res.status(500).json({message:'Server error :c', error: error.message})
    }
}

export async function updateSession(req, res) {
    try {
        const sessionId = req.params.id;
        // 1. Fetch the original session details *before* the update
        const originalSession = await GymSession.findById(sessionId).populate('attendees', 'email'); 

        if (!originalSession) 
            return res.status(404).json({ message: "Session not found :c" });

        if (req.user.role !== "events_office")
            return res.status(403).json({ message: "Forbidden action :p" });

        let updatedSession;
        let emailType = null;
        const attendees = originalSession.attendees.map(user => user.email);

        // --- Cancellation Logic ---
        if (req.body.status === "cancelled") {
            if (originalSession.status === "cancelled") {
                return res.status(400).json({ message: "Session is already cancelled" });
            }

            // Perform the update
            updatedSession = await GymSession.findByIdAndUpdate(
                sessionId,
                { status: "cancelled" },
                { new: true, runValidators: true }
            );

            emailType = 'cancellation'; // Set trigger for cancellation email
            
        } else {
            // --- General Edit Logic ---
            if (originalSession.status === "cancelled") {
                return res.status(400).json({ message: "Cannot update a cancelled session" });
            }

            const allowedFields = ["date", "time", "duration"];
            const updates = {};
            let isEdited = false;

            allowedFields.forEach(field => {
                // Check if the field is provided and if the value is actually changing
                if (req.body[field] !== undefined && String(req.body[field]) !== String(originalSession[field])) {
                    updates[field] = req.body[field];
                    isEdited = true; // Mark as edited if any allowed field changes
                }
            });
            
            // Only proceed with DB update if there are actual changes
            if (Object.keys(updates).length > 0) {
                 updatedSession = await GymSession.findByIdAndUpdate(
                    sessionId,
                    updates,
                    { new: true, runValidators: true }
                );
                emailType = 'edit'; // Set trigger for edit email
            } else {
                // No relevant changes, return the original session
                updatedSession = originalSession;
            }
        }
        
        // --- 2. Email Sending Logic ---
        if (emailType && attendees.length > 0) {
            await sendNotificationEmails(emailType, updatedSession, attendees, originalSession);
        }

        // Return the final session state
        res.status(200).json(updatedSession);

    } catch (error) {
        console.error("Error updating session:", error);
        res.status(500).json({ message: error.message });
    }
}

export async function deleteSession(req, res){
    // ... (Your deleteSession function is unchanged)
    try{
        const sessionId = req.params.id;
        const session = await GymSession.findById(sessionId);

        if (!session) return res.status(404).json({message:'Session not found :C'})

        if (req.user.role !== 'events_office')
             return res.status(403).json({message: 'Forbidden action :p'})

        await GymSession.findByIdAndDelete(req.params.id);
        res.status(200).json({message:'Session deleted successfully :c'})
    }catch(error){
        res.status(500).json({message:error.message})
    }

}

export const registerToAttendSession = async (req, res) => {

    const sessionId = req.params.id;
    const userId = req.user.id;
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {

        return res.status(400).json({message: "Invalid session ID>"})
    }
    try{
        const session = await GymSession.findByIdAndUpdate(sessionId);
        if (!session) {
            return res.status(404).json({ message: "Session not found." });
        }
        

        if (session.status=='cancelled') {
            return res.status(400).json({message: "Cannot register for a cancelled session."})
            
        }
        if (session.attendees.includes(userId)){
            return res.status(409).json({message: "You are already registered for this session."})
        }

        if (session.attendees.length >= session.maxParticipants) {
            return res.status(403).json({message: "Session is fully booked."})
        }
        session.attendees.push(userId);
        await session.save();
        const updatedSession = await GymSession.findById(sessionId).populate('attendees', 'firstName lastName email');
        res.status(200).json({
          message: "Successfully registered to attend the session.", 
          session: updatedSession  
        })
    } catch (error){
        console.error("Registration error:", error);
        res.status(500).json({message: "Failed to register for the session.", error: error.message})
    }
}

export const cancelAttendance=async (req,res)=>{
    const sessionId = req.params.id;
    const userId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
        return res.status(400).json({message: "Invalid session ID."});
    }
    try {
        const session = await GymSession.findByIdAndUpdate(
            sessionId,{ $pull: { attendees: userId } },{ new: true }
        );
        if (!session) {
            return res.status(404).json({ message: "Session not found." });
        }
        res.status(200).json({
            message: "Successfully cancelled attendance for the session.",
            session: session
        });
    }catch (error) {
        console.error("Cancellation error:", error);
        res.status(500).json({ message: "Failed to cancel attendance.", error: error.message });
    }
}


async function sendNotificationEmails(type, updatedSession, attendeeEmails, originalSession = {}) {
    
    const sessionDetails = `${updatedSession.type} on ${new Date(updatedSession.date).toDateString()} at ${updatedSession.time}`;
    let subject;
    let htmlContent;

    if (type === 'cancellation') {
        subject = `🚫 Session Cancelled: ${updatedSession.type}`;
        htmlContent = `
            <h2>Gym Session Cancellation Notice</h2>
            <p>We regret to inform you that the following session has been **CANCELLED**:</p>
            <ul>
                <li>**Session:** ${sessionDetails}</li>
                <li>**Type:** ${updatedSession.type}</li>
                <li>**Time:** ${updatedSession.time}</li>
            </ul>
            <p>We apologize for any inconvenience this may cause.</p>
        `;
    } else if (type === 'edit') {
        subject = `⚠️ Session Time/Date Change: ${updatedSession.type}`;
        
        // Compare original vs. updated fields to detail the changes
        const changes = [];
        if (String(originalSession.date) !== String(updatedSession.date)) {
            changes.push(`<li>**Date:** From ${new Date(originalSession.date).toDateString()} to ${new Date(updatedSession.date).toDateString()}</li>`);
        }
        if (originalSession.time !== updatedSession.time) {
            changes.push(`<li>**Time:** From ${originalSession.time} to ${updatedSession.time}</li>`);
        }
        if (originalSession.duration !== updatedSession.duration) {
            changes.push(`<li>**Duration:** From ${originalSession.duration} mins to ${updatedSession.duration} mins</li>`);
        }

        htmlContent = `
            <h2>Gym Session Update Notice</h2>
            <p>The details for the following session you are registered for have been **EDITED**:</p>
            <ul>
                <li>**Session:** ${updatedSession.type}</li>
                ${changes.join('')}
            </ul>
            <p>Please check the portal for the updated schedule.</p>
        `;
    }
    
    const bccList = attendeeEmails.join(', ');

    // Use your existing sendEmail utility
    try {
        // Send a single email with all attendees in BCC for privacy
        await sendEmail(bccList, subject, htmlContent); 
        console.log(`Sent ${type} notification to ${attendeeEmails.length} user(s).`);
    } catch (error) {
        // Handle email sending failure without breaking the HTTP response
        console.error(`Failed to send notification email for ${type}:`, error);
    }
}