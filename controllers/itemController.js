const Item = require("../models/Item");

// إنشاء عنصر جديد
exports.createItem = async (req, res) => {
  try {
    const newItem = new Item({
      ...req.body,
      mainImage: req.file ? req.file.filename : "",
      owner: req.user.id
    });
    const savedItem = await newItem.save();
    res.status(201).json(savedItem);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// رفع الصورة الرئيسية
exports.uploadMainImage = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    if (item.owner.toString() !== req.user.id) return res.status(403).json({ message: "Forbidden" });

    if (req.file) {
      item.mainImage = req.file.filename;
      await item.save();
      res.status(200).json({ message: "Image uploaded successfully", item });
    } else {
      res.status(400).json({ message: "No image file provided" });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// رفع gallery
exports.uploadGallery = async (req, res) => {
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
};

// جلب كل العناصر الخاصة باليوزر
exports.getUserItems = async (req, res) => {
  try {
    const items = await Item.find({ owner: req.user.id });
    res.status(200).json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// جلب عنصر بالـ ID
exports.getItemById = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    if (item.owner.toString() !== req.user.id) return res.status(403).json({ message: "Forbidden" });
    res.status(200).json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// تعديل عنصر
exports.updateItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    if (item.owner.toString() !== req.user.id) return res.status(403).json({ message: "Forbidden" });

    const updatedData = { ...req.body };
    if (req.file) updatedData.mainImage = req.file.filename;

    Object.assign(item, updatedData);
    await item.save();
    res.status(200).json(item);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// حذف عنصر
exports.deleteItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    if (item.owner.toString() !== req.user.id) return res.status(403).json({ message: "Forbidden" });

    await item.deleteOne();
    res.status(200).json({ message: "Item deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
