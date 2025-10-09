import express from "express";
import { authMiddleware, isStudent } from "../middleware/auth.js";
import { viewCourtsAvailability } from "../controllers/studentController.js";

const router = express.Router();

router.get("/courts/availability", authMiddleware,isStudent,viewCourtsAvailability);

export default router;
