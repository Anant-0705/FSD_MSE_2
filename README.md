# 🔍 Lost & Found Item Management System
### MERN Stack | AI308B — MSE-2 Project

A full-stack web application that allows college students to report, search, and manage lost and found items on campus.

---

## 📁 Project Structure

```
lost-and-found/
├── backend/
│   ├── models/
│   │   ├── User.js
│   │   └── Item.js
│   ├── routes/
│   │   ├── auth.js
│   │   └── items.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── .env
│   ├── server.js
│   └── package.json
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── Register.jsx
    │   │   ├── Login.jsx
    │   │   └── Dashboard.jsx
    │   ├── App.jsx
    │   └── main.jsx
    ├── index.html
    └── package.json
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Axios, Bootstrap |
| Backend | Node.js, Express.js |
| Database | MongoDB (Mongoose) |
| Auth | JWT (jsonwebtoken), bcrypt |
| Deployment | GitHub + Render |

---

## ⚙️ Prerequisites

Make sure you have these installed before starting:

- [Node.js](https://nodejs.org/) (v18 or above)
- [MongoDB](https://www.mongodb.com/) (local) OR a [MongoDB Atlas](https://cloud.mongodb.com/) account
- [Git](https://git-scm.com/)
- [Postman](https://www.postman.com/) or Thunder Client (VS Code extension) for API testing

---

## 🚀 Step 1 — Backend Setup

### 1.1 Initialize the project

```bash
mkdir lost-and-found && cd lost-and-found
mkdir backend && cd backend
npm init -y
npm install express mongoose bcrypt jsonwebtoken dotenv cors
```

### 1.2 Create `.env` file

```
PORT=5000
MONGO_URI=mongodb://localhost:27017/lostandfound
JWT_SECRET=your_super_secret_key_here
```

> ⚠️ Never push `.env` to GitHub. Add it to `.gitignore`.

---

## 🗄️ Step 2 — MongoDB Models

### 2.1 User Model — `backend/models/User.js`

```js
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
```

### 2.2 Item Model — `backend/models/Item.js`

```js
const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema({
  itemName: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ["Lost", "Found"],
    required: true,
  },
  location: {
    type: String,
    required: true,
  },
  date: {
    type: Date,
    required: true,
  },
  contactInfo: {
    type: String,
    required: true,
  },
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
}, { timestamps: true });

module.exports = mongoose.model("Item", itemSchema);
```

---

## 🔐 Step 3 — Auth Middleware

### `backend/middleware/authMiddleware.js`

```js
const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "No token, authorization denied" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Token is not valid" });
  }
};

module.exports = protect;
```

---

## 🛣️ Step 4 — Backend Routes

### 4.1 Auth Routes — `backend/routes/auth.js`

```js
const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// POST /api/register
router.post("/register", async (req, res) => {
  const { name, email, password } = req.body;

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword });

    res.status(201).json({ message: "User registered successfully", user });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// POST /api/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user._id, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({ message: "Login successful", token });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
```

### 4.2 Item Routes — `backend/routes/items.js`

```js
const express = require("express");
const router = express.Router();
const Item = require("../models/Item");
const protect = require("../middleware/authMiddleware");

// POST /api/items — Add item (protected)
router.post("/", protect, async (req, res) => {
  try {
    const item = await Item.create({ ...req.body, postedBy: req.user.id });
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ message: "Error creating item", error: err.message });
  }
});

// GET /api/items — View all items
router.get("/", async (req, res) => {
  try {
    const items = await Item.find().populate("postedBy", "name email");
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: "Error fetching items" });
  }
});

// GET /api/items/search?name=xyz — Search items
router.get("/search", async (req, res) => {
  const { name } = req.query;
  try {
    const items = await Item.find({
      itemName: { $regex: name, $options: "i" },
    });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: "Search failed" });
  }
});

// GET /api/items/:id — View item by ID
router.get("/:id", async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: "Error fetching item" });
  }
});

// PUT /api/items/:id — Update item (protected)
router.put("/:id", protect, async (req, res) => {
  try {
    const item = await Item.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!item) return res.status(404).json({ message: "Item not found" });
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: "Error updating item" });
  }
});

// DELETE /api/items/:id — Delete item (protected)
router.delete("/:id", protect, async (req, res) => {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    res.json({ message: "Item deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting item" });
  }
});

module.exports = router;
```

---

## 🌐 Step 5 — Express Server Entry Point

### `backend/server.js`

```js
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api", require("./routes/auth"));
app.use("/api/items", require("./routes/items"));

// Protected dashboard route (just a test endpoint)
app.get("/dashboard", require("./middleware/authMiddleware"), (req, res) => {
  res.json({ message: `Welcome, ${req.user.name}!` });
});

// Connect to MongoDB and start server
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(process.env.PORT, () =>
      console.log(`Server running on port ${process.env.PORT}`)
    );
  })
  .catch((err) => console.error("DB connection error:", err));
```

### Run the backend

```bash
node server.js
# or for auto-reload:
npx nodemon server.js
```

You should see:
```
MongoDB connected
Server running on port 5000
```

---

## 🧪 Step 6 — Test APIs with Postman / Thunder Client

Test each endpoint before building the frontend:

| Method | Endpoint | Auth Required | Body |
|---|---|---|---|
| POST | `/api/register` | No | `{ name, email, password }` |
| POST | `/api/login` | No | `{ email, password }` |
| POST | `/api/items` | Yes (Bearer Token) | Item fields |
| GET | `/api/items` | No | — |
| GET | `/api/items/:id` | No | — |
| PUT | `/api/items/:id` | Yes | Updated fields |
| DELETE | `/api/items/:id` | Yes | — |
| GET | `/api/items/search?name=xyz` | No | — |

> For protected routes, add this header in Postman:
> `Authorization: Bearer <your_jwt_token>`

---

## ⚛️ Step 7 — Frontend Setup

```bash
# Go back to project root
cd ..
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm install axios react-router-dom bootstrap
```

### 7.1 `src/main.jsx`

```jsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "bootstrap/dist/css/bootstrap.min.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

### 7.2 `src/App.jsx`

```jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";

function App() {
  const token = localStorage.getItem("token");

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/dashboard"
          element={token ? <Dashboard /> : <Navigate to="/login" />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
```

### 7.3 `src/pages/Register.jsx`

```jsx
import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post("http://localhost:5000/api/register", form);
      alert("Registered successfully! Please login.");
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div className="container mt-5" style={{ maxWidth: 400 }}>
      <h3 className="mb-4">Register</h3>
      {error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSubmit}>
        <input className="form-control mb-3" name="name" placeholder="Name"
          value={form.name} onChange={handleChange} required />
        <input className="form-control mb-3" name="email" type="email" placeholder="Email"
          value={form.email} onChange={handleChange} required />
        <input className="form-control mb-3" name="password" type="password" placeholder="Password"
          value={form.password} onChange={handleChange} required />
        <button className="btn btn-primary w-100" type="submit">Register</button>
      </form>
      <p className="mt-3 text-center">
        Already have an account? <a href="/login">Login</a>
      </p>
    </div>
  );
}
```

### 7.4 `src/pages/Login.jsx`

```jsx
import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("http://localhost:5000/api/login", form);
      localStorage.setItem("token", res.data.token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    }
  };

  return (
    <div className="container mt-5" style={{ maxWidth: 400 }}>
      <h3 className="mb-4">Login</h3>
      {error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSubmit}>
        <input className="form-control mb-3" name="email" type="email" placeholder="Email"
          value={form.email} onChange={handleChange} required />
        <input className="form-control mb-3" name="password" type="password" placeholder="Password"
          value={form.password} onChange={handleChange} required />
        <button className="btn btn-success w-100" type="submit">Login</button>
      </form>
      <p className="mt-3 text-center">
        No account? <a href="/register">Register</a>
      </p>
    </div>
  );
}
```

### 7.5 `src/pages/Dashboard.jsx`

```jsx
import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api/items";

export default function Dashboard() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({
    itemName: "", description: "", type: "Lost",
    location: "", date: "", contactInfo: "",
  });
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };

  const fetchItems = async () => {
    const res = await axios.get(API);
    setItems(res.data);
  };

  useEffect(() => { fetchItems(); }, []);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await axios.put(`${API}/${editId}`, form, { headers });
        setEditId(null);
      } else {
        await axios.post(API, form, { headers });
      }
      setForm({ itemName: "", description: "", type: "Lost", location: "", date: "", contactInfo: "" });
      fetchItems();
    } catch (err) {
      alert(err.response?.data?.message || "Error saving item");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this item?")) return;
    await axios.delete(`${API}/${id}`, { headers });
    fetchItems();
  };

  const handleEdit = (item) => {
    setEditId(item._id);
    setForm({
      itemName: item.itemName, description: item.description,
      type: item.type, location: item.location,
      date: item.date?.slice(0, 10), contactInfo: item.contactInfo,
    });
  };

  const handleSearch = async () => {
    if (!search.trim()) return fetchItems();
    const res = await axios.get(`${API}/search?name=${search}`);
    setItems(res.data);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3>Lost & Found Dashboard</h3>
        <button className="btn btn-danger" onClick={handleLogout}>Logout</button>
      </div>

      {/* Add / Edit Form */}
      <div className="card p-4 mb-4">
        <h5>{editId ? "Edit Item" : "Report Item"}</h5>
        <form onSubmit={handleSubmit} className="row g-2">
          <div className="col-md-4">
            <input className="form-control" name="itemName" placeholder="Item Name"
              value={form.itemName} onChange={handleChange} required />
          </div>
          <div className="col-md-4">
            <input className="form-control" name="location" placeholder="Location"
              value={form.location} onChange={handleChange} required />
          </div>
          <div className="col-md-4">
            <select className="form-control" name="type" value={form.type} onChange={handleChange}>
              <option>Lost</option>
              <option>Found</option>
            </select>
          </div>
          <div className="col-md-6">
            <input className="form-control" name="description" placeholder="Description"
              value={form.description} onChange={handleChange} required />
          </div>
          <div className="col-md-3">
            <input className="form-control" name="date" type="date"
              value={form.date} onChange={handleChange} required />
          </div>
          <div className="col-md-3">
            <input className="form-control" name="contactInfo" placeholder="Contact Info"
              value={form.contactInfo} onChange={handleChange} required />
          </div>
          <div className="col-12">
            <button className="btn btn-primary me-2" type="submit">
              {editId ? "Update Item" : "Add Item"}
            </button>
            {editId && (
              <button className="btn btn-secondary" type="button" onClick={() => setEditId(null)}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Search Bar */}
      <div className="input-group mb-4">
        <input className="form-control" placeholder="Search by item name..."
          value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="btn btn-outline-secondary" onClick={handleSearch}>Search</button>
        <button className="btn btn-outline-danger" onClick={() => { setSearch(""); fetchItems(); }}>
          Clear
        </button>
      </div>

      {/* Items Table */}
      <table className="table table-bordered table-hover">
        <thead className="table-dark">
          <tr>
            <th>Item</th><th>Type</th><th>Location</th>
            <th>Date</th><th>Contact</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr><td colSpan="6" className="text-center">No items found.</td></tr>
          ) : (
            items.map((item) => (
              <tr key={item._id}>
                <td>{item.itemName}<br /><small>{item.description}</small></td>
                <td>
                  <span className={`badge ${item.type === "Lost" ? "bg-danger" : "bg-success"}`}>
                    {item.type}
                  </span>
                </td>
                <td>{item.location}</td>
                <td>{item.date?.slice(0, 10)}</td>
                <td>{item.contactInfo}</td>
                <td>
                  <button className="btn btn-sm btn-warning me-2" onClick={() => handleEdit(item)}>
                    Edit
                  </button>
                  <button className="btn btn-sm btn-danger" onClick={() => handleDelete(item._id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
```

### Run the frontend

```bash
npm run dev
```

App will run at: `http://localhost:5173`

---

## 🔗 Step 8 — Deploy on GitHub

```bash
# In project root
git init
echo "node_modules/" >> .gitignore
echo ".env" >> .gitignore
git add .
git commit -m "Initial commit: Lost & Found MERN App"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/lost-and-found.git
git push -u origin main
```

---

## ☁️ Step 9 — Deploy Backend on Render

1. Go to [https://render.com](https://render.com) and sign in with GitHub
2. Click **New → Web Service**
3. Connect your GitHub repository
4. Configure:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
5. Add **Environment Variables** (same as `.env`):
   - `MONGO_URI` → your MongoDB Atlas connection string
   - `JWT_SECRET` → your secret key
   - `PORT` → `5000`
6. Click **Deploy**

> ⚠️ Use **MongoDB Atlas** (cloud MongoDB) for Render deployment — local MongoDB won't work.

Once deployed, your backend URL will look like:
`https://lost-and-found-api.onrender.com`

**Update your frontend** — replace `http://localhost:5000` with the Render URL in all Axios calls before deploying the frontend.

---

## 📋 Step 10 — What to Include in Your PDF Submission

Your submission PDF must contain the following screenshots:

| # | Section | What to Screenshot |
|---|---|---|
| 1 | Code | All files: `server.js`, models, routes, middleware, React pages |
| 2 | API Testing | All 8 endpoints tested in Postman/Thunder Client |
| 3 | MongoDB | Items collection in MongoDB Compass or Atlas |
| 4 | Render Deploy | Successful deployment page on Render dashboard |
| 5 | Live URLs | Each endpoint tested on the live Render URL |

---

## ✅ Feature Checklist

- [x] User Registration with hashed password (bcrypt)
- [x] User Login with JWT token
- [x] Add Lost/Found item
- [x] View all items
- [x] View item by ID
- [x] Update item (protected)
- [x] Delete item (protected)
- [x] Search items by name
- [x] Protected dashboard route (JWT middleware)
- [x] React frontend with Register, Login, Dashboard
- [x] Axios integration with backend
- [x] JWT stored in localStorage on login
- [x] Logout clears token and redirects
- [x] Error handling (duplicate email, invalid login, unauthorized access)
- [x] Bootstrap UI styling
- [x] GitHub deployment
- [x] Render deployment

---

## 🆘 Common Errors & Fixes

| Error | Fix |
|---|---|
| `Cannot connect to MongoDB` | Check MONGO_URI in `.env`, ensure MongoDB is running |
| `jwt malformed` | Make sure the token is sent as `Bearer <token>` in headers |
| `CORS error` in browser | Make sure `cors()` middleware is added in `server.js` |
| `Email already registered` | That email is already in DB; use a different one |
| Render says `Application error` | Check Render logs; usually a missing env variable |
| Frontend not showing data | Make sure backend is running and CORS is enabled |

---

*Made for AI308B — AI Driven Full Stack Development | Even Sem 2025-26*
