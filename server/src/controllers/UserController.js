
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import User from "../models/User.js";



export const registerForTripOrWorkshop = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
 const {EventId,email,firstName, lastName,gucId} = req.body;
    if(!EventId){
      return res.status(400).json({ message : "choose an event to register" });
    }
   if(!email|| !firstName || !lastName ){
      return res.status(400).json({ message : "fill the info" });
    }
    const EventFound = await Event.findById(EventId);
    if(!EventFound){
      return res.status(404).json({ message : "Event not found" });
    }
    if(EventFound.type !== "trip" && EventFound.type !== "workshop"){
      return res.status(400).json({ message : "You can only register for trips or workshops" });
    }
     const existingRegistration = await Registration.findOne({ event: EventId, user: userId });
    if (existingRegistration) {
      return res.status(400).json({ message: "You have already registered for this event." });
    }
    if(EventFound.availableSeats <= 0){ 
      return res.status(400).json({ message : "No available seats" });
    }
    EventFound.availableSeats -= 1; 
    await EventFound.save();
   const registration = new Registration({
    event : EventId,
    user : userId,
    status : "registered",
    registeredAt : new Date(),
    payment : { paid : false }
   });
   await registration.save();
   return res.status(201).json({ message : "Registration successful", 
    email, 
    firstName, 
    lastName,
    gucId,
    registration
    });
}
 catch (error) {
    next(error);
  }
}
