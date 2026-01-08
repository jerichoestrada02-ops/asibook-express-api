const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth"); // use your existing auth middleware

const User = require("../models/User");
const Book = require("../models/Book");
const BorrowRequest = require("../models/BorrowRequest");

// GET /api/admin/dashboard/stats
router.get("/dashboard/stats", auth, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({});
    const totalBooks = await Book.countDocuments({});

    // Today range (server local time)
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    // ✅ If your BorrowRequest uses createdAt timestamps, this works.
    // If you use borrowDate instead, tell me and I’ll adjust.
    const borrowedToday = await BorrowRequest.countDocuments({
      createdAt: { $gte: start, $lte: end },
      status: { $in: ["approved", "borrowed", "pending"] }, // adjust to your statuses
    });

    const now = new Date();

    // ✅ Typical overdue rule:
    // dueDate < now AND not returned AND status is approved/borrowed
    const overdue = await BorrowRequest.countDocuments({
      dueDate: { $lt: now },
      returnedAt: { $in: [null, undefined] },
      status: { $in: ["approved", "borrowed"] },
    });

    return res.json({ totalUsers, totalBooks, borrowedToday, overdue });
  } catch (err) {
    console.error("dashboard stats error:", err);
    return res.status(500).json({ message: "Server error." });
  }
});

module.exports = router;
