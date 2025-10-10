import { Router } from "express";
import {createConference ,getAllConferences ,getConference ,updateConference ,deleteConference} from "../controllers/ConferencesController.js";
import { authMiddleware, isEventsOffice } from "../middleware/auth.js";


const router = Router();


router.delete("/conference/:id", authMiddleware, isEventsOffice, deleteConference);
router.patch("/conference/:id", authMiddleware, isEventsOffice, updateConference);
router.get("/conference", authMiddleware, getAllConferences);
router.get("/conference/:id", authMiddleware, getConference);
router.post("/conference", authMiddleware, isEventsOffice, createConference);




export default router;