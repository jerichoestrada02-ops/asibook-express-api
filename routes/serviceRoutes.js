const express = require("express");
const Service = require("../models/Service");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// ✅ GET /api/services  (public) - list active services
router.get("/", async (req, res) => {
  try {
    const services = await Service.find({ isActive: true }).sort({ createdAt: -1 });
    res.json(services);
  } catch (err) {
    console.error("GET SERVICES ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ POST /api/services  (admin) - create service
router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const { name, description, durationMinutes, price, isActive } = req.body;

    if (!name || !durationMinutes || price === undefined) {
      return res.status(400).json({ message: "name, durationMinutes, and price are required." });
    }

    const service = await Service.create({
      name,
      description: description || "",
      durationMinutes,
      price,
      isActive: isActive !== undefined ? isActive : true,
    });

    res.status(201).json(service);
  } catch (err) {
    console.error("CREATE SERVICE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ PUT /api/services/:id  (admin) - update service
router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    const updated = await Service.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: "Service not found." });
    res.json(updated);
  } catch (err) {
    console.error("UPDATE SERVICE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ DELETE /api/services/:id  (admin) - delete service
router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const deleted = await Service.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Service not found." });
    res.json({ message: "Service deleted." });
  } catch (err) {
    console.error("DELETE SERVICE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
