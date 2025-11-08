import Event from '../models/Event.js';

export async function acceptWorkshop(req,res){
  try {
    const { id } = req.params;
    const { allowedRoles } = req.body; // ✅ Expecting an array of roles
    const approverId = req.user?._id;
    
    const workshop = await Event.findById(id);
    
    if (!workshop || workshop.type !== 'workshop') {
      return res.status(404).json({ message: 'Workshop not found.' });
    }
    
    if (workshop.status !== 'pending') {
      return res.status(400).json({ message: `Cannot accept a workshop with status: ${workshop.status}` });
    }
    
    // Update status and allowedRoles
    workshop.status = 'approved';
    // ✅ Only update roles if a non-empty array is provided by the Events Office.
    // This preserves the professor's original selection if the approver doesn't override it.
    if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
      workshop.allowedRoles = allowedRoles;
    }
    
    // You can also update the approvals array here if you wish
    
    await workshop.save();
    
    res.status(200).json({ message: 'Workshop approved successfully.', data: workshop });
  } catch (error) {
    res.status(500).json({ message: 'Failed to accept workshop', error: error.message });
  }
}

export async function rejectWorkshop(req,res){
    try{
        const {id} = req.params;
        const approverId = req.user?._id;
        const comment = req.body.comment || '';

        const workshop = await Event.findById(id);
        if (!workshop) return res.status(404).json({message: 'workshop not found'})

        if (workshop.type !== 'workshop') return res.status(400).json({message: 'this event is not a workshop'}) 



        if (workshop.organizer.toString() !==  req.user.id && req.user.role !== 'events_office')
                    return res.status(403).json({mesage: 'Unauthorized access :v'})

            
        if (workshop.status !== 'pending') return res.status(400).json({message:`cannot reject a ${workshop.status} workshop`});

        workshop.status = 'rejected';
        workshop.approvals.push({
            step: 'final',
            role: 'admin',
            by: approverId,
            status: 'rejected',
            comment,
            at: new Date()
        });
        await workshop.save();
        res.status(200).json({message: 'workshop rejected successfully', workshop})
    }
    catch(err){
        res.status(500).json({message: 'Failed to reject workshop',error:err.message})
    }
}

export async function requestWorkshopEdits(req,res){
    try{
        const {id}=req.params;
        const {comment}=req.body;
        const approverId=req.user?._id;

        const workshop = await Event.findById(id);

        if (!workshop) return res.status(404).json({message: 'workshop not found'});

        if (workshop.type!== 'workshop')
            return res.status(400).json({message: 'this event is not a workshop'}); 
           
        if (workshop.organizer.toString() !==  req.user.id && req.user.role !== 'events_office') return res.status(403).json({mesage: 'Unauthorized access :v',error: error.mesage})

        workshop.status = 'change-requested';
        workshop.approvals.push({
            step: 'review',
            role: 'admin',
            by: approverId,
            status: 'pending',
            comment: comment || 'Edits requested',
            at: new Date()
        });
        await workshop.save();
        res.status(200).json({message:'Edit request submitted successfully', workshop});
    }
    catch(err){
        res.status(500).json({message: 'Failed to request edits', error: err.message });
    }

}