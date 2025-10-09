import { Router } from "express";
import {createConference} from "../controllers/ConferencesController.js";


const router = Router();

router.post("/conference", createConference);

export default router;

//