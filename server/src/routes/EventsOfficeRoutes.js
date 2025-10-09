import { Router } from "express";
import {createConference ,getAllConferences ,getConference ,updateConference ,deleteConference} from "../controllers/ConferencesController.js";


const router = Router();

router.delete("/conference/:id",deleteConference);
router.patch("/conference/:id",updateConference);
router.get("/conference",getAllConferences);
router.get("/conference/:id",getConference);
router.post("/conference", createConference);




export default router;