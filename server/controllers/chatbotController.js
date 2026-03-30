import { sendChatMessage } from "../services/chatbotService.js";

export const handleChatMessage = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        response: "Please provide a message to chat with our support bot.",
        intent: "empty",
        confidence: 0.0
      });
    }

    // Get user ID if authenticated
    const userId = req.user ? req.user.id : null;

    const result = await sendChatMessage(message.trim(), userId);

    res.json(result);
  } catch (error) {
    console.error("Chat controller error:", error);
    res.status(500).json({
      response: "I'm sorry, our chat service is temporarily unavailable. Please contact admin@gmail.com for assistance.",
      intent: "error",
      confidence: 0.0
    });
  }
};