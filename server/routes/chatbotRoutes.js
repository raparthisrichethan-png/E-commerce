import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { handleChatMessage } from "../controllers/chatbotController.js";

const router = express.Router();

// Chat endpoint - allow both authenticated and unauthenticated users
router.post("/", handleChatMessage);

export default router;