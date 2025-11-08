import mongoose from 'mongoose';
import GymSession from '../models/GymSession.js';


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
    // ... (Your updateSession function is unchanged)
    try {

        const sessionId = req.params.id;
        const session = await GymSession.findById(sessionId);
        if (!session) 
            return res.status(404).json({ message: "Session not found :c" });

        if (req.user.role !== "events_office")
            return res.status(403).json({ message: "Forbidden action :p" });

        // Handle cancellation
        if (req.body.status === "cancelled") {
            if (session.status === "cancelled") {
                return res.status(400).json({ message: "Session is already cancelled" });
            }

            const cancelledSession = await GymSession.findByIdAndUpdate(
                sessionId,
                { status: "cancelled" },
                { new: true, runValidators: true }
            );

            return res.status(200).json(cancelledSession);
        }

        // Prevent editing cancelled session
        if (session.status === "cancelled") {
            return res.status(400).json({
                message: "Cannot update a cancelled session"
            });
        }

        // ✅ Allow only date, time, duration
        const allowedFields = ["date", "time", "duration"];
        const updates = {};

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        });

        const updated = await GymSession.findByIdAndUpdate(
            sessionId,
            updates,
            { new: true, runValidators: true }
        );

        res.status(200).json(updated);

    } catch (error) {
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