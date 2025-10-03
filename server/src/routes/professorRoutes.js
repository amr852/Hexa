import express from "express";
import { createWorkshop , viewMyWorkshops,editWorkshop } from "../controllers/professorController.js";
import { authMiddleware, isProfessor} from "../middleware/auth.js";
const router = express.Router();
router.post("/workshops", authMiddleware, isProfessor, createWorkshop);
router.put("/workshops/:workshopId", authMiddleware, isProfessor, editWorkshop);
router.get("/workshops/my", authMiddleware, isProfessor, viewMyWorkshops);
export default router;