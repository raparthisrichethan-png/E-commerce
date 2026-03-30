"""
Groq-First Intelligent E-Commerce Chatbot
FLOW: User → Groq Intent → DB Query → Rules → Groq Fallback → Admin Log
Features: Real database queries, admin ticket creation, proper error handling
"""
import os
import pickle
import re
import json
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from groq import Groq
from typing import Dict, List, Optional, Tuple
import pymongo
from datetime import datetime
from bson import ObjectId


class SupportChatbot:
    def __init__(self):
        self.vectorizer = None
        self.intents = []
        self.responses = {}
        self.intent_patterns = {}
        self.db_client = None
        self.db = None
        self.is_db_connected = False

    def connect_db(self):
        """Connect to MongoDB database with retry logic."""
        try:
            # Try cloud connection first, then local
            mongo_url = os.getenv("MONGO_URI") or os.getenv("MONGODB_URI") or "mongodb://localhost:27017/ecommerce"
            print(f"📡 Connecting to MongoDB...")
            self.db_client = pymongo.MongoClient(mongo_url, serverSelectionTimeoutMS=5000)
            # Test connection
            self.db_client.admin.command('ping')
            self.db = self.db_client["ecommerce"]
            self.is_db_connected = True
            print("✅ Database connected successfully")
        except Exception as e:
            self.is_db_connected = False
            print(f"❌ Database connection failed: {e}")

    def load(self):
        """Load trained chatbot model."""
        model_path = "models/saved/chatbot.pkl"
        if os.path.exists(model_path):
            with open(model_path, "rb") as f:
                state = pickle.load(f)
            self.vectorizer = state["vectorizer"]
            self.intents = state["intents"]
            self.responses = state["responses"]
            self.intent_patterns = state.get("intent_patterns", {})
            print("✅ Chatbot loaded")
        else:
            self._train_enhanced()
            print("✅ Chatbot trained")

        # Connect to database
        self.connect_db()

    def _train_enhanced(self):
        """Train rule-based fallback."""
        training_data = [
            ("order status", "Please provide your order ID to check status."),
            ("return policy", "Returns within 30 days for unused items."),
            ("refund", "Refunds processed in 5-7 business days."),
            ("shipping", "Free shipping over ₹500, 3-5 days delivery."),
            ("payment", "All major cards, UPI, PayPal accepted."),
            ("product search", "What product are you looking for?"),
            ("track order", "Provide order ID for tracking."),
            ("complaint", "Sorry for inconvenience. Contact admin@gmail.com"),
            ("password reset", "Visit profile page to reset password."),
        ]

        self.intents = [text for text, _ in training_data]
        self.responses = {text: response for text, response in training_data}
        self.intent_patterns = {
            "order status": ["order.*status", "where.*order"],
            "return policy": ["return", "refund"],
            "shipping": ["shipping", "delivery"],
            "product search": ["product", "find", "search", "looking"],
            "track order": ["track", "location"],
            "complaint": ["complaint", "problem", "issue"],
        }

        self.vectorizer = TfidfVectorizer(stop_words="english")
        self.vectorizer.fit(self.intents)

        os.makedirs("models/saved", exist_ok=True)
        with open("models/saved/chatbot.pkl", "wb") as f:
            pickle.dump({
                "vectorizer": self.vectorizer,
                "intents": self.intents,
                "responses": self.responses,
                "intent_patterns": self.intent_patterns,
            }, f)

    def _get_groq_intent(self, message: str) -> str:
        """STEP 1: Extract intent from Groq with fallback to pattern matching."""
        try:
            client = Groq(api_key=os.getenv("GROQ_API_KEY"))
            prompt = f"""Classify this e-commerce query into ONE category.
Categories: order status, product search, track order, return policy, refund, shipping, complaint, greeting, unknown

Query: "{message}"

Return ONLY the category name:"""

            response = client.chat.completions.create(
                model="llama-3.1-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=20,
                temperature=0.1
            )
            result = response.choices[0].message.content.strip().lower()
            
            valid_intents = ["order status", "product search", "track order", "return policy", "refund", "shipping", "complaint", "greeting", "unknown"]
            for intent in valid_intents:
                if intent in result:
                    return intent
            return "unknown"
        except Exception as e:
            print(f"⚠️ Groq intent error: {e} - fallback to patterns")
            # Fallback to rule-based patterns
            return self._classify_intent(message)

    def _is_severe_issue(self, intent: str, message: str) -> bool:
        """STEP 2: Detect severe issues that need immediate admin attention."""
        severe_keywords = ["urgent", "emergency", "scam", "fraud", "broken", "dangerous", "defective", "stolen"]
        is_complaint = intent == "complaint"
        has_severe_keyword = any(word in message.lower() for word in severe_keywords)
        
        return is_complaint and has_severe_keyword

    def _groq_db_query(self, intent: str, message: str, user_id: str = None) -> Optional[str]:
        """STEP 3: Query database based on intent. Works with or without user_id."""
        if not self.is_db_connected:
            return None

        try:
            # 🔹 ORDER STATUS - requires user_id
            if intent == "order status":
                if not user_id:
                    return None
                    
                # Try to extract order ID from message
                match = re.search(r'order\s*[#:]\s*([A-Za-z0-9]+)', message, re.IGNORECASE)
                if match:
                    order_id = match.group(1)
                    try:
                        order = self.db.orders.find_one({
                            "_id": ObjectId(order_id) if self._is_valid_objectid(order_id) else order_id,
                            "user": user_id
                        })
                        if order:
                            status = order.get('status', 'N/A')
                            total = order.get('totalPrice', 0)
                            return f"📦 Order #{order_id[:8]}: {status.upper()} | Amount: ₹{total}"
                    except:
                        pass
                
                # Fetch 3 recent orders if no specific order ID
                orders = list(self.db.orders.find({"user": user_id}).sort("createdAt", -1).limit(3))
                if orders:
                    order_list = "\n".join([
                        f"  • Order #{str(o.get('_id'))[:8]}: {o.get('status', 'N/A')} | ₹{o.get('totalPrice', 0)}"
                        for o in orders
                    ])
                    return f"📋 Your recent orders:\n{order_list}"
                else:
                    return "📭 No orders found in your account."

            # 🔹 PRODUCT SEARCH - doesn't require user_id
            elif intent == "product search":
                # Extract search query
                query = re.sub(r'^(?:find|search|looking for|show me|get me)\s+', '', message, flags=re.IGNORECASE).strip()
                if not query or len(query) < 2:
                    return "Please provide a product name to search."

                # Search in database
                products = list(self.db.products.find(
                    {"name": {"$regex": query, "$options": "i"}},
                    {"name": 1, "price": 1, "_id": 1}
                ).limit(5))

                if products:
                    product_list = "\n".join([
                        f"  • {p.get('name', 'Unknown')} - ₹{p.get('price', 0)}"
                        for p in products
                    ])
                    return f"🛍️ Found {len(products)} product(s):\n{product_list}"
                else:
                    return f"❌ No products found for '{query}'."

            # 🔹 TRACK ORDER - requires user_id
            elif intent == "track order":
                if not user_id:
                    return None
                    
                orders = list(self.db.orders.find({"user": user_id, "status": {"$ne": "delivered"}}).sort("createdAt", -1).limit(1))
                if orders:
                    order = orders[0]
                    status = order.get('status', 'N/A')
                    return f"🚚 Latest order status: {status.upper()} | Created: {order.get('createdAt', 'N/A')}"
                else:
                    return "✅ All orders delivered!"

            # 🔹 RETURN POLICY / REFUND - knowledge base
            elif intent in ["return policy", "refund"]:
                if intent == "return policy":
                    return "↩️ Return Policy: We accept returns within 30 days of purchase for unused items in original packaging."
                else:
                    return "💰 Refunds are processed within 5-7 business days after approval."

            # 🔹 SHIPPING INFO - knowledge base
            elif intent == "shipping":
                return "🚚 Shipping Info:\n  • Free: Orders over ₹500\n  • Delivery: 3-5 business days\n  • Tracking: Available in your order"

            return None
            
        except Exception as e:
            print(f"❌ DB Query error ({intent}): {e}")
            return None

    def _is_valid_objectid(self, id_str: str) -> bool:
        """Check if string is valid MongoDB ObjectId."""
        try:
            ObjectId(id_str)
            return True
        except:
            return False

    def _classify_intent(self, message: str) -> str:
        """STEP 4: Rule-based intent classification (fallback)."""
        msg_lower = message.lower().strip()
        
        # Exact phrase matching (highest priority)
        exact_matches = {
            "greeting": ["hello", "hi", "hey", "hi there"],
            "order status": ["order status", "my order", "where is my order"],
            "track order": ["track", "tracking", "where is", "package"],
            "product search": ["find", "search", "looking for", "show me", "get me"],
            "return policy": ["return", "return policy"],
            "refund": ["refund", "money back"],
            "shipping": ["shipping", "delivery", "ship"],
            "complaint": ["complaint", "problem", "issue", "broken", "damaged", "urgent", "emergency"],
        }
        
        for intent, phrases in exact_matches.items():
            for phrase in phrases:
                if phrase in msg_lower:
                    return intent
        
        # Pattern matching (second priority) - use same keys as responses dict
        patterns = {
            "order status": [r"order.*status", r"where.*order", r"status.*order", r"what.*order"],
            "track order": [r"track.*order", r"tracking", r"where.*package"],
            "product search": [r"find", r"search", r"looking", r"show me", r"get me"],
            "return policy": [r"return.*policy", r"how.*return"],
            "refund": [r"refund", r"money.*back"],
            "shipping": [r"shipping", r"delivery", r"ship", r"cost"],
            "complaint": [r"complain", r"problem", r"issue", r"broken", r"damaged", r"urgent", r"emergency"],
            "greeting": [r"^hello", r"^hi", r"^hey"],
        }
        
        for intent, pats in patterns.items():
            for pattern in pats:
                if re.search(pattern, msg_lower):
                    return intent
        
        # TF-IDF similarity fallback
        if self.vectorizer and len(self.intents) > 0:
            try:
                msg_vec = self.vectorizer.transform([msg_lower])
                sims = cosine_similarity(msg_vec, self.vectorizer.transform(self.intents))[0]
                if sims.max() > 0.3:
                    return self.intents[sims.argmax()]
            except:
                pass
        
        return "unknown"

    def _log_to_admin(self, message: str, intent: str, user_id: str = None, reason: str = "unresolved") -> None:
        """Log unresolved queries to admin_tickets collection for review."""
        if not self.is_db_connected:
            print(f"❌ Cannot log to admin (DB not connected): {message}")
            return

        try:
            ticket = {
                "message": message,
                "intent": intent,
                "user_id": user_id,
                "reason": reason,
                "timestamp": datetime.utcnow(),
                "status": "pending",
                "response_given": "Escalated to admin"
            }
            result = self.db.admin_tickets.insert_one(ticket)
            print(f"📋 Ticket created for admin: {result.inserted_id}")
        except Exception as e:
            print(f"❌ Failed to log admin ticket: {e}")

    def respond(self, message: str, user_id: str = None) -> Dict:
        """Main conversation flow with improved error handling."""
        if not message.strip():
            return {
                "response": "👋 Hi! How can I help you today?\n\nI can help with:\n  📦 Order status\n  🛍️ Product search\n  🚚 Shipping info\n  ↩️ Returns & refunds",
                "intent": "greeting",
                "confidence": 1.0,
                "source": "system"
            }

        print(f"\n📨 User Query: {message} (User ID: {user_id})")

        # ═══════════════════════════════════════════════════════════
        # STEP 1: Get intent from Groq
        # ═══════════════════════════════════════════════════════════
        groq_intent = self._get_groq_intent(message)
        print(f"🔍 Intent detected: {groq_intent}")

        # ═══════════════════════════════════════════════════════════
        # STEP 2: Check for severe issues
        # ═══════════════════════════════════════════════════════════
        if self._is_severe_issue(groq_intent, message):
            ticket_msg = f"🚨 URGENT: {message}"
            self._log_to_admin(message, groq_intent, user_id, "severe_issue")
            return {
                "response": "🚨 Urgent issue detected and escalated to our admin team!\n\nAdmin will contact you shortly. Email: admin@gmail.com",
                "intent": "severe_escalation",
                "confidence": 1.0,
                "severity": "high",
                "source": "escalation",
                "ticketCreated": True
            }

        # ═══════════════════════════════════════════════════════════
        # STEP 3: Try database query based on intent
        # ═══════════════════════════════════════════════════════════
        db_result = self._groq_db_query(groq_intent, message, user_id)
        if db_result:
            print(f"✅ Database query successful")
            return {
                "response": db_result,
                "intent": groq_intent,
                "confidence": 0.95,
                "source": "database"
            }

        # ═══════════════════════════════════════════════════════════
        # STEP 4: Try rule-based classification
        # ═══════════════════════════════════════════════════════════
        rule_intent = self._classify_intent(message)
        if rule_intent != "unknown":
            print(f"✅ Rule-based match: {rule_intent}")
            return {
                "response": self.responses.get(rule_intent, "Sorry, I didn't understand that."),
                "intent": rule_intent,
                "confidence": 0.75,
                "source": "rules"
            }

        # ═══════════════════════════════════════════════════════════
        # STEP 5: Try Groq LLM for general response
        # ═══════════════════════════════════════════════════════════
        try:
            print(f"🤖 Attempting Groq LLM response...")
            client = Groq(api_key=os.getenv("GROQ_API_KEY"))
            prompt = f"""You are an e-commerce customer support assistant. 
Be helpful, concise, and professional.
If you cannot help, ask the user to contact support@store.com.

User: {message}
Response:"""

            resp = client.chat.completions.create(
                model="llama-3.1-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=200,
                temperature=0.7
            )
            response = resp.choices[0].message.content.strip()
            print(f"✅ Groq response generated")
            
            return {
                "response": response,
                "intent": "general_inquiry",
                "confidence": 0.6,
                "source": "groq"
            }
        except Exception as e:
            print(f"❌ Groq error: {e}")

        # ═══════════════════════════════════════════════════════════
        # STEP 6: Log to admin as ticket (last resort)
        # ═══════════════════════════════════════════════════════════
        print(f"⚠️ Escalating to admin - no response method worked")
        self._log_to_admin(message, "unknown", user_id, "no_match")
        
        return {
            "response": "❓ I couldn't understand your query. Our admin team has been notified and will review your message.\n\n📧 You can also email us: admin@gmail.com\n\n⏱️ Typical response time: 4-24 hours",
            "intent": "admin_escalation",
            "confidence": 0.3,
            "source": "admin_fallback",
            "ticketCreated": True
        }

