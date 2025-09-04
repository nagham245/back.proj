const express = require("express");
const router = express.Router();
const Item = require("../models/Item");
const upload = require("../middleware/upload");
const authMiddleware = require("../middleware/auth");

// ------------------- Add Item -------------------
router.post("/", authMiddleware, upload.single("image"), async (req, res) => {
  try {
    const newItem = new Item({
      ...req.body,
      mainImage: req.file ? req.file.filename : "",
      owner: req.user.id // ربط العنصر باليوزر
    });
    const savedItem = await newItem.save();
    res.status(201).json(savedItem);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ------------------- Upload Main Image -------------------
router.post("/upload-image/:id", authMiddleware, upload.single("image"), async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    if (item.owner.toString() !== req.user.id) return res.status(403).json({ message: "Forbidden" });

    if (req.file) {
      item.mainImage = req.file.filename;
      await item.save();
      return res.status(200).json({ message: "Image uploaded successfully", item });
    } else {
      return res.status(400).json({ message: "No image file provided" });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ------------------- Upload Gallery -------------------
router.post("/upload-gallery/:id", authMiddleware, upload.array("images", 5), async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    if (item.owner.toString() !== req.user.id) return res.status(403).json({ message: "Forbidden" });

    const imagePaths = req.files.map(file => file.filename);
    if (!item.images) item.images = [];
    item.images.push(...imagePaths);
    await item.save();

    res.status(200).json({ message: "Images uploaded successfully", item });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ------------------- Get all items of current user -------------------
router.get("/my-items/list", authMiddleware, async (req, res) => {
  try {
    const items = await Item.find({ owner: req.user.id });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ------------------- Get item by ID -------------------
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    if (item.owner.toString() !== req.user.id) return res.status(403).json({ message: "Forbidden" });
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ------------------- Update item -------------------
router.put("/:id", authMiddleware, upload.single("image"), async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    if (item.owner.toString() !== req.user.id) return res.status(403).json({ message: "Forbidden" });

    const updatedData = { ...req.body };
    if (req.file) updatedData.mainImage = req.file.filename;

    const updatedItem = await Item.findByIdAndUpdate(req.params.id, updatedData, { new: true });
    res.json(updatedItem);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ------------------- Delete item -------------------
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    if (item.owner.toString() !== req.user.id) return res.status(403).json({ message: "Forbidden" });

    await Item.findByIdAndDelete(req.params.id);
    res.json({ message: "Item deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
