import Bazaar from '../models/Bazaar.js';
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

export async function getAllSessions(req,res){
    try{
        const sessions = await GymSession.find();
        res.status(200).json(sessions);

    }
    catch(error){
        res.status(500).json({message:'server error :c', error: error.message})
    }
}

export async function getSessionById(req,res){
    try{
    const session=await GymSession.findById(req.params.id);
    if(!session) return res.status(404).json({message:'Session not found :c'});
    res.status(200).json(session);}
    catch (error){
        res.status(500).json({message:'Server error :c', error: error.message})
    }

}

export async function updateSession(req, res){
    try{
        const Session = await GymSession.findById(req.params.id);
        if (!Session) return res.status(404).json({message:'Session not found :c'})

        if (req.user.role !== 'events_office')
            return res.status(403).json({message: 'Forbidden action :p'})

        const updated = await GymSession.findOneAndUpdate({
           _id: req.params.id,
        },req.body,{new: true, runValidators:true})
        res.status(200).json(updated)
    }
    catch(error){
        res.status(500).json({message:error.message})
    }
}

export async function deleteSession(req, res){
    try{
        const deleted= await GymSession.findById(req.params.id);

        if (!deleted) return res.status(404).json({message:'Session not found :C'})

        if (req.user.role !== 'events_office')
             return res.status(403).json({message: 'Forbidden action :p'})

        await GymSession.findOneAndDelete({_id: req.params.id})
        res.status(200).json({message:'Session deleted successfully :c'})
    }catch(error){
        res.status(500).json({message:error.message})
    }
}

