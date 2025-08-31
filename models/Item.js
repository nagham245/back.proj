const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  category: String,
  price: { type: Number, required: true },
  condition: { type: String, enum: ["new", "used"], default: "used" },
  datePosted: { type: Date, default: Date.now },
  isDonation: { type: Boolean, default: false },
  image: { type: String }
});

module.exports = mongoose.model("Item", itemSchema);
