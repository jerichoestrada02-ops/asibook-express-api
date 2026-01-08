const express = require("express");
const router = express.Router();

const BorrowRequest = require("../models/BorrowRequest");
const Book = require("../models/Book");
const User = require("../models/User");
const auth = require("../middleware/auth");

// POST /api/client/borrow/request
router.post("/borrow/request", auth, async (req, res) => {
  try {
    const { bookId } = req.body;
    if (!bookId) return res.status(400).json({ message: "bookId is required." });

    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ message: "Book not found." });

    // ✅ optional: prevent requesting if none available
    if ((book.available ?? book.copies ?? 0) <= 0) {
      return res.status(409).json({ message: "This book is currently not available." });
    }

    // ✅ prevent duplicates: pending OR already approved (still borrowed)
    const existing = await BorrowRequest.findOne({
      bookId,
      userId: req.user.id,
      status: { $in: ["pending", "approved"] },
    });

    if (existing) {
      return res.status(409).json({ message: "You already have an active request for this book." });
    }

    // ✅ get user email/name from DB (secure)
    const user = await User.findById(req.user.id).select("email name");
    if (!user || !user.email) {
      return res.status(400).json({ message: "User email not found. Please re-login." });
    }

    const br = await BorrowRequest.create({
      bookId,
      userId: req.user.id, // ✅ REQUIRED for filtering "My Requests"
      clientEmail: user.email,
      clientName: user.name || "",
      status: "pending",
    });

    return res.status(201).json({ message: "Borrow request created.", request: br });
  } catch (err) {
    console.error("BORROW REQUEST ERROR:", err);
    return res.status(500).json({ message: "Server error." });
  }
});

// ✅ GET /api/client/borrow/my-requests
router.get("/borrow/my-requests", auth, async (req, res) => {
  try {
    const rows = await BorrowRequest.find({ userId: req.user.id })
      .populate("bookId", "title author category copies available")
      .sort({ createdAt: -1 });

    return res.json(rows);
  } catch (err) {
    console.error("MY REQUESTS ERROR:", err);
    return res.status(500).json({ message: "Server error." });
  }
});
// GET /api/client/borrow/my-requests
router.get("/borrow/my-requests", auth, async (req, res) => {
  try {
    const email = (req.user?.email || "").toLowerCase().trim();
    if (!email) return res.status(400).json({ message: "Missing user email." });

    const rows = await BorrowRequest.find({ clientEmail: email })
      .populate("bookId", "title author category copies available")
      .sort({ createdAt: -1 });

    return res.json(rows);
  } catch (err) {
    console.error("CLIENT MY-REQUESTS ERROR:", err);
    return res.status(500).json({ message: "Server error." });
  }
});

module.exports = router;
