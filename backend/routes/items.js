const express = require("express");
const Item = require("../models/Item");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, async (req, res) => {
  try {
    const item = await Item.create({ ...req.body, postedBy: req.user.id });
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ message: "Error creating item", error: err.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const items = await Item.find().populate("postedBy", "name email");
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: "Error fetching items", error: err.message });
  }
});

router.get("/search", async (req, res) => {
  const { name = "" } = req.query;

  try {
    const items = await Item.find({
      itemName: { $regex: name, $options: "i" },
    });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: "Search failed", error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.json(item);
  } catch (err) {
    res.status(500).json({ message: "Error fetching item", error: err.message });
  }
});

router.put("/:id", protect, async (req, res) => {
  try {
    const item = await Item.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.json(item);
  } catch (err) {
    res.status(500).json({ message: "Error updating item", error: err.message });
  }
});

router.delete("/:id", protect, async (req, res) => {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.json({ message: "Item deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting item", error: err.message });
  }
});

module.exports = router;