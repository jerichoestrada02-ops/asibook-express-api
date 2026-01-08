const express = require("express");
const router = express.Router();

const BorrowRequest = require("../models/BorrowRequest");
const Book = require("../models/Book");

// POST /api/client/borrow/:bookId
router.post("/borrow/:bookId", async (req, res) => {
  try {
    const { bookId } = req.params;
    const { email, name } = req.body || {};

    if (!email) return res.status(400).json({ message: "email is required" });

    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ message: "Book not found." });

    if (book.available <= 0) {
      return res.status(400).json({ message: "Book is not available right now." });
    }

    // prevent duplicates: same client + same book + pending
    const existing = await BorrowRequest.findOne({
      bookId,
      clientEmail: email.toLowerCase().trim(),
      status: "pending",
    });

    if (existing) {
      return res.status(409).json({ message: "You already have a pending request for this book." });
    }

    const created = await BorrowRequest.create({
      bookId,
      clientEmail: email.toLowerCase().trim(),
      clientName: (name || "").trim(),
      status: "pending",
    });

    return res.status(201).json({ ok: true, request: created });
  } catch (err) {
    console.error("CLIENT BORROW REQUEST ERROR:", err);
    return res.status(500).json({ message: "Server error", error: err?.message });
  }
});

module.exports = router;
