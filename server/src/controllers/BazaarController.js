import Bazaar from '../models/Bazaar.js';

export async function createBazaar(req,res){
try{
    const {name, startdate, enddate, time, location, short_description, registrationdeadline}=req.body;
    const bazaar = await Bazaar.create({name, startdate, enddate, time, location, short_description, registrationdeadline});
    res.status(201).json(bazaar);

}catch(error){
    res.status(400).json({message: 'Bazaar can not be created :c',error:error.message});
}}



export async function getAllBazaar(req,res){
try{
const bazaars = await Bazaar.find();
res.status(200).json(bazaars);

}catch(error){
res.status(500).json({message: 'Can not find Bazaars :c' ,error:error.message});
}
}


export async function getBazaarById(req,res){
    try{
        const bazaar = await Bazaar.findById(req.params.id);
        if (!bazaar) return res.status(404).json({message: 'Can not find this bazaar :c'});
        res.status(200).json(bazaar);
    }catch(error){
        res.status(500).json({message:'Server error :P',error: error.message});
    }

}

export async function updateBazaar(req,res){
    try{
        const updated = await Bazaar.findByIdAndUpdate(req.params.id,req.body, {new:true, runValidators:true});
        if (!updated) return res.status(404).json({message: 'Can not find this bazaar :c'});
        res.status(200).json(updated);
    }catch(error){
        res.status(500).json({message:'Server error :c', error: error.message})
    }

}

export async function deleteBazaar(req,res){
try{
    const deleted = await Bazaar.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({message: 'Can not find bazaar :c'});
    res.status(200).json({message:'Bazaar deleted successfully :p'});

}catch(error){
    res.status(500).json({message:'server error :c',error: error.message});
}
}