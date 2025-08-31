// server.js
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;
const SERVER_URL = `http://localhost:${PORT}`; // رابط السيرفر الكامل للصور

// ------------------- CORS -------------------
app.use(cors({ origin: "http://localhost:4200", credentials: true }));

// ------------------- Middleware -------------------
app.use(express.json());

// ------------------- Static Folders -------------------
app.use("/uploads/users", express.static(path.join(__dirname, "uploads_users")));
app.use("/uploads/items", express.static(path.join(__dirname, "uploads_items")));

// ------------------- MongoDB -------------------
mongoose.connect(process.env.MONGO_URL, { dbName: "furnitureDB" })
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.error("❌ MongoDB connection error:", err));

// ==========================================================
//                      User Model
// ==========================================================
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  image: { type: String }
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

// ------------------- Multer for Users -------------------
const storageUsers = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, "uploads_users")),
  filename: (req, file, cb) =>
    cb(null, Date.now() + "-" + Math.round(Math.random() * 1e9) + path.extname(file.originalname))
});
const uploadUser = multer({ storage: storageUsers });

// ------------------- Signup -------------------
app.post("/auth/signup", uploadUser.single("photo"), async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;
    if (!name || !email || !password || !confirmPassword)
      return res.status(400).json({ message: "All fields are required" });

    if (password !== confirmPassword)
      return res.status(400).json({ message: "Passwords do not match" });

    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({ message: "Email already registered" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      image: req.file ? `${SERVER_URL}/uploads/users/${req.file.filename}` : null
    });

    const token = jwt.sign({ id: newUser._id, email: newUser.email }, process.env.JWT_SECRET, { expiresIn: "100y" });

    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        image: newUser.image
      },
      token
    });
  } catch (err) {
    console.error("Signup Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ------------------- Login -------------------
app.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "Email and password required" });

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: "Invalid email or password" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: "Invalid email or password" });

    const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: "100y" });

    res.json({
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        image: user.image
      },
      token
    });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ==========================================================
//                      Item Model
// ==========================================================
const itemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  price: { type: Number, required: true },
  category: { type: String },
  condition: { type: String },
  location: { type: String },
  phone: { type: String },
  image: { type: String }
}, { timestamps: true });

const Item = mongoose.model("Item", itemSchema);

// ------------------- Multer for Items -------------------
const storageItems = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, "uploads_items")),
  filename: (req, file, cb) =>
    cb(null, Date.now() + "-" + Math.round(Math.random() * 1e9) + path.extname(file.originalname))
});
const uploadItem = multer({ storage: storageItems });

// ------------------- Get All Items -------------------
app.get("/items", async (req, res) => {
  try {
    const items = await Item.find();
    const formatted = items.map(item => ({
      id: item._id,
      name: item.name,
      description: item.description,
      price: item.price,
      category: item.category,
      condition: item.condition,
      location: item.location,
      phone: item.phone,
      image: item.image ? `${SERVER_URL}/uploads/items/${item.image}` : null
    }));
    res.json(formatted);
  } catch (err) {
    console.error("Get Items Error:", err);
    res.status(500).json({ message: "Error fetching items" });
  }
});

// ------------------- Add Item -------------------
app.post("/items", uploadItem.single("image"), async (req, res) => {
  try {
    const { name, description, price, category, condition, location, phone } = req.body;
    if (!name || !price)
      return res.status(400).json({ message: "Name and price required" });

    const newItem = await Item.create({
      name,
      description,
      price,
      category,
      condition,
      location,
      phone,
      image: req.file ? req.file.filename : null
    });

    res.status(201).json({
      message: "Item added successfully",
      item: {
        id: newItem._id,
        name: newItem.name,
        description: newItem.description,
        price: newItem.price,
        category: newItem.category,
        condition: newItem.condition,
        location: newItem.location,
        phone: newItem.phone,
        image: newItem.image ? `${SERVER_URL}/uploads/items/${newItem.image}` : null
      }
    });
  } catch (err) {
    console.error("Add Item Error:", err);
    res.status(500).json({ message: "Error adding item" });
  }
});

// ------------------- Test Route -------------------
app.get("/", (req, res) => res.json({ message: "Server running" }));

// ------------------- Start Server -------------------
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
