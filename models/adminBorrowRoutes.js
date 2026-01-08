const express = require("express");
const router = express.Router();
const BorrowRequest = require("../models/BorrowRequest");
const Book = require("../models/Book");

/// GET /api/admin/borrow-requests
router.get("/borrow-requests", async (req, res) => {
  try {
    const status = (req.query.status || "").toString().trim().toLowerCase();

    const q = {};
    if (["pending", "approved", "rejected", "returned"].includes(status)) {
      q.status = status;
    }

    const items = await BorrowRequest.find(q)
      .populate("bookId")
      .sort({ createdAt: -1 });

    return res.json({ ok: true, requests: items });
  } catch (err) {
    console.error("ADMIN BORROW LIST ERROR:", err);
    return res.status(500).json({ message: "Server error", error: err?.message });
  }
});

/// POST /api/admin/borrow-requests/:id/approve
router.post("/borrow-requests/:id/approve", async (req, res) => {
  try {
    const { id } = req.params;

    const request = await BorrowRequest.findById(id);
    if (!request) return res.status(404).json({ message: "Request not found." });
    if (request.status !== "pending") {
      return res.status(400).json({ message: "Only pending requests can be approved." });
    }

    const book = await Book.findById(request.bookId);
    if (!book) return res.status(404).json({ message: "Book not found." });
    if (book.available <= 0) {
      return res.status(400).json({ message: "Book is not available anymore." });
    }

    // decrement inventory
    book.available -= 1;
    await book.save();

    request.status = "approved";
    request.approvedAt = new Date();
    request.adminNote = (req.body?.note || "").toString().trim();
    await request.save();

    return res.json({ ok: true, request });
  } catch (err) {
    console.error("ADMIN APPROVE ERROR:", err);
    return res.status(500).json({ message: "Server error", error: err?.message });
  }
});

/// POST /api/admin/borrow-requests/:id/reject
router.post("/borrow-requests/:id/reject", async (req, res) => {
  try {
    const { id } = req.params;

    const request = await BorrowRequest.findById(id);
    if (!request) return res.status(404).json({ message: "Request not found." });
    if (request.status !== "pending") {
      return res.status(400).json({ message: "Only pending requests can be rejected." });
    }

    request.status = "rejected";
    request.rejectedAt = new Date();
    request.adminNote = (req.body?.note || "").toString().trim();
    await request.save();

    return res.json({ ok: true, request });
  } catch (err) {
    console.error("ADMIN REJECT ERROR:", err);
    return res.status(500).json({ message: "Server error", error: err?.message });
  }
});

module.exports = router;
