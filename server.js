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
const SERVER_URL = `http://localhost:${PORT}`;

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

// ------------------- Auth Middleware -------------------
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, email }
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid token" });
  }
};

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
  image: { type: String },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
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
app.get("/items", authMiddleware, async (req, res) => {
  try {
    const items = await Item.find().populate("owner", "name email"); // نجيب الكل ومعاهم بيانات صاحبهم
    const formatted = items.map(item => ({
      id: item._id,
      name: item.name,
      description: item.description,
      price: item.price,
      category: item.category,
      condition: item.condition,
      location: item.location,
      phone: item.phone,
      owner: {
        id: item.owner._id,
        name: item.owner.name,
        email: item.owner.email
      },
      image: item.image ? `${SERVER_URL}/uploads/items/${item.image}` : null
    }));
    res.json(formatted);
  } catch (err) {
    console.error("Get All Items Error:", err);
    res.status(500).json({ message: "Error fetching all items" });
  }
});

// ------------------- Get My Items -------------------
app.get("/items/my", authMiddleware, async (req, res) => {
  try {
    const items = await Item.find({ owner: req.user.id });
    const formatted = items.map(item => ({
      id: item._id,
      name: item.name,
      description: item.description,
      price: item.price,
      category: item.category,
      condition: item.condition,
      location: item.location,
      phone: item.phone,
      owner: item.owner,
      image: item.image ? `${SERVER_URL}/uploads/items/${item.image}` : null
    }));
    res.json(formatted);
  } catch (err) {
    console.error("Get My Items Error:", err);
    res.status(500).json({ message: "Error fetching my items" });
  }
});


// ------------------- Add Item -------------------
app.post("/items", authMiddleware, uploadItem.single("image"), async (req, res) => {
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
      owner: req.user.id,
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
        owner: newItem.owner,
        image: newItem.image ? `${SERVER_URL}/uploads/items/${newItem.image}` : null
      }
    });
  } catch (err) {
    console.error("Add Item Error:", err);
    res.status(500).json({ message: "Error adding item" });
  }
});

// ------------------- Delete Item -------------------
app.delete("/items/:id", authMiddleware, async (req, res) => {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    res.json({ message: "Item deleted successfully" });
  } catch (err) {
    console.error("Delete Item Error:", err);
    res.status(500).json({ message: "Error deleting item" });
  }
});

// ------------------- Update Item -------------------
app.put("/items/:id", authMiddleware, uploadItem.single("image"), async (req, res) => {
  try {
    const { name, description, price, category, condition, location, phone } = req.body;
    const updatedData = { name, description, price, category, condition, location, phone };
    if (req.file) updatedData.image = req.file.filename;

    const item = await Item.findByIdAndUpdate(req.params.id, updatedData, { new: true });
    if (!item) return res.status(404).json({ message: "Item not found" });

    res.json({
      message: "Item updated successfully",
      item: {
        id: item._id,
        name: item.name,
        description: item.description,
        price: item.price,
        category: item.category,
        condition: item.condition,
        location: item.location,
        phone: item.phone,
        owner: item.owner,
        image: item.image ? `${SERVER_URL}/uploads/items/${item.image}` : null
      }
    });
  } catch (err) {
    console.error("Update Item Error:", err);
    res.status(500).json({ message: "Error updating item" });
  }
});// ------------------- Get single item by ID -------------------
app.get("/items/:id", authMiddleware, async (req, res) => {
  try {


const item = await Item.findById(req.params.id).populate('owner', 'name');
if (!item) return res.status(404).json({ message: "Item not found" });


    res.json({
      id: item._id,
      name: item.name,
      description: item.description,
      price: item.price,
      category: item.category,
      condition: item.condition,
      location: item.location,
      phone: item.phone,
      owner: item.owner.name, 
      image: item.image ? `${SERVER_URL}/uploads/items/${item.image}` : null
    });
  } catch (err) {
    console.error("Get Item By ID Error:", err);
    res.status(500).json({ message: "Error fetching item" });
  }
});

// ------------------- Favorites Routes -------------------
app.get("/favorites", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("favorites");
    res.json(user.favorites);
  } catch (err) {
    console.error("Get Favorites Error:", err);
    res.status(500).json({ message: "Error fetching favorites" });
  }
});

app.post("/favorites/:itemId", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const itemId = req.params.itemId;

    if (user.favorites.includes(itemId)) {
      return res.status(400).json({ message: "Item already in favorites" });
    }

    user.favorites.push(itemId);
    await user.save();
    res.json({ message: "Item added to favorites", favorites: user.favorites });
  } catch (err) {
    console.error("Add to Favorites Error:", err);
    res.status(500).json({ message: "Error adding to favorites" });
  }
});

app.delete("/favorites/:itemId", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const itemId = req.params.itemId;

    user.favorites = user.favorites.filter(id => id.toString() !== itemId);
    await user.save();
    res.json({ message: "Item removed from favorites", favorites: user.favorites });
  } catch (err) {
    console.error("Remove from Favorites Error:", err);
    res.status(500).json({ message: "Error removing from favorites" });
  }
});

// ------------------- Test Route -------------------
app.get("/", (req, res) => res.json({ message: "Server running" }));

// ------------------- Start Server -------------------
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
