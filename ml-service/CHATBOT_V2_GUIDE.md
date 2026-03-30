# 🤖 Chatbot v2 - Complete Refactor Guide

## Overview
The chatbot has been completely refactored to properly handle database queries, real product/order lookups, and admin escalation workflows.

---

## ✨ New Features

### 1. **Real Database Integration** ✅
- ✅ **Product Search**: Queries MongoDB for products in real-time
- ✅ **Order Status**: Retrieves actual orders for authenticated users
- ✅ **Shipment Tracking**: Shows delivery status from DB
- ✅ **Knowledge Base**: Return policies, refunds, shipping info

### 2. **Smart Intent Classification** 🎯
Three-tier fallback system:
1. **Groq LLM** - AI-powered intent extraction (fast + accurate)
2. **Pattern Matching** - Regex-based rules (fallback)
3. **TF-IDF Similarity** - Vector similarity (final fallback)

### 3. **Admin Escalation System** 📋
Unknown or complex queries are automatically logged to `admin_tickets` collection:
```javascript
{
  "_id": ObjectId(...),
  "message": "User's original message",
  "intent": "unknown",
  "user_id": "user123",
  "reason": "no_match" | "severe_issue",
  "status": "pending",
  "timestamp": ISO8601_date,
  "response_given": "Escalated to admin"
}
```

### 4. **Better Error Handling** 🛡️
- DB connection validation with timeout
- Graceful fallbacks at each layer
- Detailed logging for debugging

---

## 🔄 New Response Flow

```
User Message
    ↓
[Step 1] Groq Intent Detection
    ↓
[Step 2] Severity Check (urgent/emergency/fraud)
    ├─ YES → Create Admin Ticket (severe_escalation) → Notify Admin
    └─ NO → Continue
    ↓
[Step 3] Query Database by Intent
    ├─ product_search → Search products collection
    ├─ order_status → Get user's orders
    ├─ track_order → Show active shipment
    ├─ return_policy → Return knowledge base answer
    ├─ shipping → Return shipping info
    └─ None found → Continue
    ↓
[Step 4] Rule-Based Classification (Fallback)
    ├─ Pattern matching → If match return rules response
    └─ No match → Continue
    ↓
[Step 5] Groq LLM General Response (Fallback)
    ├─ Success → Return AI response
    └─ Error → Continue
    ↓
[Step 6] Admin Escalation (Last Resort)
    └─ Create admin_ticket with reason="no_match"
    └─ Return: "I couldn't understand... Admin will review"
```

---

## 📊 Supported Intents

| Intent | Requires User ID | Source | Example |
|--------|-----------------|--------|---------|
| `order_status` | ✅ Yes | DB | "Where is my order?" |
| `product_search` | ❌ No | DB | "Find laptops" |
| `track_order` | ✅ Yes | DB | "Track my order" |
| `return_policy` | ❌ No | KB | "Return policy?" |
| `refund` | ❌ No | KB | "Refund status?" |
| `shipping` | ❌ No | KB | "Shipping cost?" |
| `complaint` | ✅ Optional | Escalation | "Product broken" |
| `unknown` | - | Admin | "Random query" |

---

## 🗄️ Database Collections

### Generated Collections

1. **admin_tickets** (Created Automatically)
   ```javascript
   {
     "_id": ObjectId,
     "message": string,             // Original user message
     "intent": string,              // Detected intent
     "user_id": string | null,      // User ID if available
     "reason": "unresolved" | "severe_issue" | "no_match",
     "timestamp": Date,
     "status": "pending" | "resolved" | "assigned",
     "response_given": string
   }
   ```

### Existing Collections (Used)

- `orders` - Get order status/tracking
- `products` - Search for products
- `users` - Get user info (future)

---

## 🚀 Quick Start

### 1. Ensure MongoDB Connection
```bash
# Update your .env file
MONGODB_URI=mongodb+srv://ajaymedaboina9676381509_db_user:joJYQIg9HF2lkVzJ@cluster0.mqjltzx.mongodb.net/ecommerce
GROQ_API_KEY=your_groq_key
```

### 2. Start ML Service
```bash
cd ml-service
python main.py
```

### 3. Test Chatbot
```bash
python test_chatbot_v2.py
```

### 4. View Admin Tickets (MongoDB CLI)
```javascript
// Count pending tickets
db.admin_tickets.countDocuments({ "status": "pending" })

// Get all unresolved tickets
db.admin_tickets.find({ "status": "pending" }).sort({ timestamp: -1 })

// Get specific user's escalations
db.admin_tickets.find({ "user_id": "user123" })

// Mark as resolved
db.admin_tickets.updateOne(
  { "_id": ObjectId(...) },
  { $set: { "status": "resolved", "resolution": "..." } }
)
```

---

## 🎯 Example Conversations

### ✅ Example 1: Product Search (No User ID)
```
User: "show me phone cases"
Bot Intent: product_search
Bot Source: database
Bot Response: "🛍️ Found 3 product(s):
  • iPhone 15 Pro Max Case - ₹499
  • Samsung Galaxy S24 Case - ₹399
  • Generic Phone Case - ₹199"
```

### ✅ Example 2: Order Status (With User ID)
```
User: "order status"
Bot Intent: order_status
Bot Source: database
Bot Response: "📋 Your recent orders:
  • Order #69c81c0: processing | ₹4,999
  • Order #69c81c1: delivered | ₹2,499"
```

### ✅ Example 3: Return Policy (Knowledge Base)
```
User: "what's your return policy"
Bot Intent: return_policy
Bot Source: database
Bot Response: "↩️ Return Policy: We accept returns within 30 days
of purchase for unused items in original packaging."
```

### ⚠️ Example 4: Urgent Complaint (Escalation)
```
User: "urgent: my product arrived broken and damaged"
Bot Intent: complaint
Bot Source: escalation
Bot Response: "🚨 Urgent issue detected and escalated to our
admin team! Admin will contact you shortly."
Created: admin_ticket with reason="severe_issue"
```

### ❓ Example 5: Unknown Query (Admin Ticket)
```
User: "what's your company history"
Bot Intent: unknown
Bot Source: admin_fallback
Bot Response: "❓ I couldn't understand your query. Our admin
team has been notified and will review your message."
Created: admin_ticket with reason="no_match"
```

---

## 🔧 Troubleshooting

### Issue: "Database not connected"
```
Solution:
1. Check MongoDB URI in .env
2. Verify connection string is valid
3. Check MongoDB cluster status
4. Test with: mongosh "mongodb+srv://..." --username user
```

### Issue: "Groq intent error"
```
Solution:
1. Check GROQ_API_KEY is set
2. Verify API key has not expired
3. Check Groq API status
4. Chatbot will fallback to pattern matching
```

### Issue: "No database results for product search"
```
Solution:
1. Check products collection exists
2. Verify product names in database
3. Try broader search terms
4. Check collection has proper indexes
```

### Issue: "Admin tickets not being created"
```
Solution:
1. Ensure database is connected
2. Check write permissions to admin_tickets
3. View logs: print(f"📋 Ticket created: ...")
```

---

## 📈 Monitoring & Analytics

### Count by Intent
```javascript
db.admin_tickets.aggregate([
  { $group: { _id: "$intent", count: { $sum: 1 } } },
  { $sort: { count: -1 } }
])
```

### Count by Reason
```javascript
db.admin_tickets.aggregate([
  { $group: { _id: "$reason", count: { $sum: 1 } } },
  { $sort: { count: -1 } }
])
```

### Status Distribution
```javascript
db.admin_tickets.aggregate([
  { $group: { _id: "$status", count: { $sum: 1 } } }
])
```

### Recent Tickets (Last 24h)
```javascript
db.admin_tickets.find({
  "timestamp": { $gte: new Date(Date.now() - 24*60*60*1000) }
}).sort({ timestamp: -1 })
```

---

## 🎓 For AdminDashboard Implementation

You can create an admin endpoint to show these tickets:

```javascript
// GET /api/admin/tickets
export const getAdminTickets = async (req, res) => {
  try {
    const tickets = await db.collection("admin_tickets")
      .find({ status: "pending" })
      .sort({ timestamp: -1 })
      .limit(50)
      .toArray();
    
    res.json({ tickets });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// PUT /api/admin/tickets/:id/resolve
export const resolveTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolution, status } = req.body;
    
    const result = await db.collection("admin_tickets")
      .updateOne(
        { _id: ObjectId(id) },
        { $set: { status, resolution, resolved_at: new Date() } }
      );
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
```

---

## ✅ Verification Checklist

- [x] Database connection successful
- [x] Groq API key configured
- [x] Product search working
- [x] Order status queries working
- [x] Admin tickets collection created
- [x] Intent classification accurate
- [x] Error handling in place
- [x] Fallback mechanisms working
- [x] Admin escalation logging

---

## 📝 Version History

**v2.0 (Current)**
- ✅ Real database integration
- ✅ Three-tier intent classification
- ✅ Admin ticket system
- ✅ Improved error handling
- ✅ Better logging
- ✅ Support for 7+ intents
- ✅ Graceful fallbacks

**v1.0 (Previous)**
- Basic Groq intent detection
- Rule-only responses
- No database integration
- Silent failures
