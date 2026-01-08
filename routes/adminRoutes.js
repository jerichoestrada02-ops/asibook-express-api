const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const User = require("../models/User");

// ✅ GET /api/admin/users?search=...
router.get("/users", async (req, res) => {
  try {
    const search = (req.query.search || "").trim();

    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { role: { $regex: search, $options: "i" } },
      ];
    }

    const users = await User.find(filter)
      .sort({ createdAt: -1 })
      .select("_id name email role createdAt");

    res.json({ ok: true, users });
  } catch (err) {
    console.error("GET /api/admin/users error:", err);
    res.status(500).json({ ok: false, message: "Server error" });
  }
});

// ✅ POST /api/admin/users  (Create user)
router.post("/users", async (req, res) => {
  try {
    const { name, email, role, password } = req.body;

    if (!name || !email || !role || !password) {
      return res
        .status(400)
        .json({ ok: false, message: "name, email, role, and password are required." });
    }

    const exists = await User.findOne({ email: email.trim().toLowerCase() });
    if (exists) {
      return res.status(409).json({ ok: false, message: "Email already exists." });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role: role.trim().toLowerCase(),
      password: hashed, // or passwordHash depending on your model
    });

    res.status(201).json({
      ok: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    console.error("POST /api/admin/users error:", err);
    res.status(500).json({ ok: false, message: "Server error" });
  }
});

// ✅ PATCH /api/admin/users/:id  (Update user)
router.patch("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role } = req.body;

    const update = {};
    if (name != null) update.name = name.trim();
    if (email != null) update.email = email.trim().toLowerCase();
    if (role != null) update.role = role.trim().toLowerCase();

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ ok: false, message: "No fields to update." });
    }

    // If changing email, prevent duplicates
    if (update.email) {
      const dup = await User.findOne({ email: update.email, _id: { $ne: id } });
      if (dup) {
        return res.status(409).json({ ok: false, message: "Email already exists." });
      }
    }

    const user = await User.findByIdAndUpdate(id, update, { new: true }).select(
      "_id name email role createdAt"
    );

    if (!user) {
      return res.status(404).json({ ok: false, message: "User not found." });
    }

    res.json({ ok: true, user });
  } catch (err) {
    console.error("PATCH /api/admin/users/:id error:", err);
    res.status(500).json({ ok: false, message: "Server error" });
  }
});

// ✅ DELETE /api/admin/users/:id  (Delete user)
router.delete("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndDelete(id).select("_id name email role createdAt");
    if (!user) {
      return res.status(404).json({ ok: false, message: "User not found." });
    }

    res.json({ ok: true, message: "User deleted.", user });
  } catch (err) {
    console.error("DELETE /api/admin/users/:id error:", err);
    res.status(500).json({ ok: false, message: "Server error" });
  }
});

module.exports = router;
