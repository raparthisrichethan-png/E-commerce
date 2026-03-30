## Chatbot Redesign Plan
**User Flow**: Prompt → Groq → DB Query → Rule Fallback → Admin Log (severe)

### Phase 1: ML-Service Changes [⏳]
1. **chatbot.py**: 
   - Groq ALWAYS first (parse intent/query)
   - Execute DB query from Groq output  
   - Fallback rule-based
   - Severe → return admin msg + log
2. **main.py**: New `/chat/advanced` endpoint (returns confidence)

### Phase 2: Server Changes [⏳]
1. **models/ChatLog.js**: New model (`userId`, `message`, `response`, `intent`, `severity`, `timestamp`)
2. **controllers/chatbotController.js**: Log severe issues to ChatLog
3. **routes/chatbotRoutes.js**: POST `/chat` → ML + log if severe
4. **controllers/analyticsController.js**: Admin query for severe chats

### Phase 3: Client Changes [⏳] 
1. **Chatbot.jsx**: Always send `userId`, show confidence/intent
2. **AdminDashboard.jsx**: New "Severe Chat Logs" section

### Phase 4: Test
- "Where's order #123?" → DB results
- "Broken product" → Rule fallback  
- "URGENT fraud!" → Admin logged

**Approve to start?**

