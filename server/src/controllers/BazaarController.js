import Event from "../models/Event.js";

export async function createBazaar(req, res) {
  try {
    // ✅ Destructure the full body, including the nested meta object
    const { name, startdate, enddate, location, short_description, meta, allowedRoles} = req.body;
    
    const bazaar = await Event.create({
      title: name,
      startDate: startdate,
      endDate: enddate,
      description: short_description,
      location: typeof location === 'string' ? { campus: location } : location, // Handle simple string location
      type: 'bazaar',
      organizer: req.user.id,
      meta: meta, // ✅ Pass the received meta object directly
      allowedRoles: allowedRoles,
      status: 'published',
    });
    
    res.status(201).json(bazaar);
  } catch (error) {
    res.status(400).json({ message: 'Bazaar can not be created :c', error: error.message });
  }
}



export async function getAllBazaar(req, res) {
  try {
    const bazaars = await Event.find({ type: 'bazaar' });
    res.status(200).json(bazaars);
  } catch (error) {
    res.status(500).json({ message: 'Cannot find Bazaars :c', error: error.message });
  }
}


export async function getBazaarById(req, res) {
  try {
    const bazaar = await Event.findOne({ _id: req.params.id, type: 'bazaar' });
    if (!bazaar) return res.status(404).json({ message: 'Cannot find this bazaar :c' });
    res.status(200).json(bazaar);
  } catch (error) {
    res.status(500).json({ message: 'Server error :P', error: error.message });
  }
}

export async function updateBazaar(req, res) {
  try {
    const bazaar = await Event.findOne({ _id: req.params.id, type: "bazaar" });
    if (!bazaar)
      return res.status(404).json({ message: 'Cannot find this bazaar :c' });

    if (bazaar.organizer.toString() !== req.user.id && !['events_office', 'admin'].includes(req.user.role))
      return res.status(403).json({ message: 'Forbidden action :p' });

    const now = new Date();
    const bazaarStart = new Date(`${bazaar.startDate}T${bazaar.meta?.startTime || "00:00"}`);
    if (now >= bazaarStart)
      return res.status(400).json({ message: "Cannot edit a bazaar that has already started :o" });

    if (typeof req.body.location === "string") {
      try {
        req.body.location = JSON.parse(req.body.location);
      } catch {
        req.body.location = { campus: req.body.location };
      }
    }

    const allowedFields = [
      'title', 'description', 'startDate', 'endDate', 'location',
      'capacity', 'price', 'currency', 'status', 'meta', 'allowedRoles'
    ];

    const updateData = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
    );

    const updated = await Event.findOneAndUpdate(
      { _id: req.params.id, type: "bazaar" },
      updateData,
      { new: true, runValidators: true }
    );

    res.status(200).json(updated);
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).json({ message: 'Server error :c', error: error.message });
  }
}

export async function deleteBazaar(req, res) {
  try {
   const bazaar = await Event.findOne({
    _id: req.params.id,
    type: "bazaar",

   })
   if(!bazaar) return res.status(404).json({ message: 'Can not find bazaar :c' });

    if (bazaar.organizer.toString()!==req.user.id && !['events_office', 'admin'].includes(req.user.role)) return res.status(403).json({message: 'Forbidden action :p'})

      await Event.findOneAndDelete({_id:req.params.id, type:"bazaar"})
    res.status(200).json({ message: 'Bazaar deleted successfully :p' });
  } catch (error) {
    res.status(500).json({ message: 'server error :c', error: error.message });
  }
}
