import GymSession from '../models/GymSession.js';
// ... other imports

export async function createSession(req, res){
    // ... (Your createSession function is unchanged)
    try{
        const{date, time, duration, type, maxParticipants}= req.body;
        const session = await GymSession.create({ date, time, duration, type, maxParticipants});
        res.status(201).json(session);

    }catch (error) {
        console.error("Error creating gym session:", error);
        res.status(400).json({ message: 'Gym session can not be created :c', error: error.message });
    }
}

// 🎯 FIX APPLIED HERE: Correctly handles user role and status query
export async function getAllSessions(req, res) {
    try {
        const { status } = req.query;
        let filter = {};
        const isEventsOffice = req.user.role === "events_office";

        if (isEventsOffice) {
            // Events Officer: Can see all sessions OR filter by status if provided.
            if (status) {
                filter.status = status;
            }
        } else {
            // Standard User: Cannot see cancelled sessions, regardless of query.
            // Enforce non-cancelled status for safety.
            filter.status = { $ne: "cancelled" };

            // If the user specifically queries for 'active', use the exact 'active' string.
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
        const session=await GymSession.findById(req.params.id);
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
        const session = await GymSession.findById(req.params.id);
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
                req.params.id,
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
            req.params.id,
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
        const deleted= await GymSession.findById(req.params.id);

        if (!deleted) return res.status(404).json({message:'Session not found :C'})

        if (req.user.role !== 'events_office')
             return res.status(403).json({message: 'Forbidden action :p'})

        await GymSession.findByIdAndDelete(req.params.id);
        res.status(200).json({message:'Session deleted successfully :c'})
    }catch(error){
        res.status(500).json({message:error.message})
    }
}