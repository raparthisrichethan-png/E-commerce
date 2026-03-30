# 📦 E-Commerce Backend — Complete API Reference

> Base URL: `http://localhost:5000/api`  
> ML Service: `http://localhost:8000`  
> Auth: `Authorization: Bearer <JWT_TOKEN>`

---

## 🔐 AUTH  `/api/auth`

| Method | Endpoint            | Auth | Description              |
|--------|---------------------|------|--------------------------|
| POST   | `/register`         | ❌   | Register new user        |
| POST   | `/login`            | ❌   | Login, returns JWT token |
| GET    | `/profile`          | ✅   | Get logged-in user info  |
| PUT    | `/profile`          | ✅   | Update profile           |
| PUT    | `/change-password`  | ✅   | Change password          |

**Register body:**
```json
{ "name": "Arjun", "email": "arjun@gmail.com", "password": "pass123", "age": 25, "gender": "male", "location": "Hyderabad" }
```

---

## 🛍  PRODUCTS  `/api/products`

| Method | Endpoint              | Auth       | Description                       |
|--------|-----------------------|------------|-----------------------------------|
| GET    | `/`                   | ❌         | Get all products (filter/search)  |
| GET    | `/categories`         | ❌         | Get all categories                |
| GET    | `/:id`                | Optional   | Get product + track browse history|
| POST   | `/`                   | Admin      | Create product                    |
| PUT    | `/:id`                | Admin      | Update product                    |
| DELETE | `/:id`                | Admin      | Soft-delete product               |
| POST   | `/:id/reviews`        | ✅ User    | Add review                        |

**Query params for GET /:**
`?keyword=phone&category=Electronics&brand=Apple&minPrice=1000&maxPrice=50000&sort=-rating&page=1&limit=12`

---

## 🛒 CART  `/api/cart`  *(all require auth)*

| Method | Endpoint            | Description                    |
|--------|---------------------|--------------------------------|
| GET    | `/`                 | Get my cart                    |
| POST   | `/`                 | Add item / update quantity     |
| DELETE | `/:productId`       | Remove item from cart          |
| POST   | `/apply-coupon`     | Apply coupon code              |
| DELETE | `/`                 | Clear entire cart              |

**Add to cart body:** `{ "productId": "...", "quantity": 2 }`

---

## 📦 ORDERS  `/api/orders`

| Method | Endpoint              | Auth    | Description                          |
|--------|-----------------------|---------|--------------------------------------|
| POST   | `/`                   | ✅ User | Place order from cart                |
| POST   | `/buy-now`            | ✅ User | Buy single product directly          |
| GET    | `/my-orders`          | ✅ User | Get my order history                 |
| GET    | `/:id`                | ✅ User | Get single order details             |
| POST   | `/verify-payment`     | ✅ User | Verify Razorpay payment              |
| GET    | `/admin/all`          | Admin   | Get all orders (filterable by status)|
| PUT    | `/admin/:id`          | Admin   | Update order status                  |

**Place order body:**
```json
{
  "shippingAddress": { "fullName": "Arjun", "phone": "9999999999", "street": "123 Main St", "city": "Hyderabad", "state": "Telangana", "pincode": "500001" },
  "paymentMethod": "razorpay",
  "couponCode": "WELCOME10"
}
```

**Update order status body:**
```json
{ "status": "shipped", "trackingNumber": "IND123456789", "deliveryNotes": "Out for delivery" }
```

Order statuses: `placed → confirmed → processing → shipped → delivered`

---

## 💰 PAYMENT  `/api/payment`

| Method | Endpoint        | Auth | Description              |
|--------|-----------------|------|--------------------------|
| POST   | `/create-order` | ✅   | Create Razorpay order ID |

---

## 🎟  COUPONS  `/api/coupons`

| Method | Endpoint            | Auth  | Description          |
|--------|---------------------|-------|----------------------|
| POST   | `/`                 | Admin | Create coupon        |
| GET    | `/`                 | Admin | List all coupons     |
| DELETE | `/:id`              | Admin | Delete coupon        |
| GET    | `/validate/:code`   | ❌    | Check coupon validity|

---

## 📊 ANALYTICS  `/api/analytics`

| Method | Endpoint              | Auth  | Description                       |
|--------|-----------------------|-------|-----------------------------------|
| GET    | `/dashboard`          | Admin | Total users, products, orders, revenue |
| GET    | `/monthly-sales`      | Admin | Revenue + orders by month (Chart.js)|
| GET    | `/user-growth`        | Admin | New user registrations by month   |
| GET    | `/top-products`       | Admin | Top 10 products by sales          |
| GET    | `/categories`         | Admin | Product count per category        |
| GET    | `/my-analytics`       | ✅    | User's own spending + category interest|

---

## 🤖 RECOMMENDATIONS  `/api/recommend`

| Method | Endpoint                | Auth     | Description                          |
|--------|-------------------------|----------|--------------------------------------|
| GET    | `/`                     | ✅ User  | Personalized recommendations for user|
| GET    | `/similar/:productId`   | ❌       | Similar products (content-based)     |
| POST   | `/sync`                 | ✅ User  | Push user behaviour to ML service    |

---

## 💬 SUPPORT  `/api/support`

| Method | Endpoint                  | Auth  | Description              |
|--------|---------------------------|-------|--------------------------|
| POST   | `/`                       | ✅    | Create support ticket    |
| GET    | `/my-tickets`             | ✅    | Get my tickets           |
| POST   | `/:ticketId/message`      | ✅    | Send message (bot replies automatically) |
| GET    | `/admin/all`              | Admin | View all tickets         |

---

## 👤 ADMIN  `/api/admin`  *(all require admin role)*

| Method | Endpoint                  | Description                |
|--------|---------------------------|----------------------------|
| GET    | `/users`                  | List all users (paginated) |
| PATCH  | `/users/:id/toggle`       | Activate/deactivate user   |

---

## 🐍 ML SERVICE  `http://localhost:8000`

| Method | Endpoint            | Description                                  |
|--------|---------------------|----------------------------------------------|
| GET    | `/recommend/:userId`| Personalized recs (collab → content → popular)|
| GET    | `/similar/:productId`| Content-based similar products              |
| GET    | `/popular`          | Top products by sold count                   |
| POST   | `/sync/user`        | Receive user behaviour from Node backend     |
| POST   | `/chatbot`          | Get chatbot reply for support message        |
| POST   | `/admin/retrain`    | Trigger full model retraining                |

---

## 🚀 How to Run

### 1. Start MongoDB
```bash
mongod --dbpath /data/db
```

### 2. Seed the Database (first time only)
```bash
cd ml-service
pip install -r requirements.txt
python seed_db.py
```

### 3. Start Node Backend
```bash
cd server
cp .env.example .env   # fill in your values
npm install
npm run dev            # runs on http://localhost:5000
```

### 4. Start ML Service
```bash
cd ml-service
uvicorn main:app --reload --port 8000
```

---

## 📁 Project Structure

```
ecommerce-backend/
├── server/                        ← Node.js + Express + MongoDB
│   ├── config/db.js               ← MongoDB connection
│   ├── controllers/
│   │   ├── authController.js      ← Register, Login, Profile
│   │   ├── productController.js   ← CRUD + search + reviews + browse tracking
│   │   ├── cartController.js      ← Cart + coupon
│   │   ├── orderController.js     ← Place order, buy now, payment verify, tracking
│   │   ├── analyticsController.js ← Dashboard stats, monthly charts
│   │   └── miscControllers.js     ← Recommendations, Support, Admin, Coupon
│   ├── middleware/index.js        ← JWT protect, adminOnly, errorHandler
│   ├── models/index.js            ← User, Product, Order, Cart, Coupon, SupportTicket
│   ├── routes/allRoutes.js        ← All Express routers
│   ├── utils/index.js             ← generateToken, calcPricing
│   └── server.js                  ← App entry point
│
└── ml-service/                    ← Python FastAPI
    ├── main.py                    ← FastAPI app + all endpoints
    ├── models/
    │   ├── recommender.py         ← Hybrid: Collaborative (KNN) + Content-Based (TF-IDF)
    │   └── chatbot.py             ← TF-IDF intent matching chatbot
    ├── utils/data_sync.py         ← User behaviour cache
    ├── seed_db.py                 ← Populate DB with 20 products + users + coupons
    └── requirements.txt
```

---

## 🧠 ML Recommendation Strategy

```
User requests recommendations
        │
        ▼
Has interaction history in user-item matrix?
  YES → Collaborative Filtering (KNN cosine similarity)
        Find K similar users → recommend their top products
        │
  NO  → Has purchase history?
          YES → Content-Based (TF-IDF + cosine similarity on product features)
          NO  → Popular Products fallback (sort by soldCount)
```

**User-Item matrix score:**
- Purchase = 3.0 points
- Browse   = 1.0 point
- Aggregate scores across sessions for each user-product pair
