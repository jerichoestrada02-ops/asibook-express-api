const express = require("express");
const router = express.Router();

const BorrowRequest = require("../models/BorrowRequest");
const Book = require("../models/Book");
const auth = require("../middleware/auth");

// ✅ simple admin guard (change to your real role check if different)
function adminOnly(req, res, next) {
  // your auth must set req.user.role
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin only." });
  }
  next();
}

// GET /api/admin/borrow/requests?status=pending|approved|rejected|returned|all
router.get("/borrow/requests", auth, adminOnly, async (req, res) => {
  try {
    const status = (req.query.status || "all").toLowerCase();

    const filter = (status === "all")
        ? {}
        : { status };

    const rows = await BorrowRequest.find(filter)
      .populate("bookId", "title author category copies available")
      .sort({ createdAt: -1 });

    return res.json(rows);
  } catch (err) {
    console.error("ADMIN LIST BORROW ERROR:", err);
    return res.status(500).json({ message: "Server error." });
  }
});

// PATCH /api/admin/borrow/requests/:id/approve
router.patch("/borrow/requests/:id/approve", auth, adminOnly, async (req, res) => {
  try {
    const br = await BorrowRequest.findById(req.params.id);
    if (!br) return res.status(404).json({ message: "Request not found." });

    if (br.status !== "pending") {
      return res.status(409).json({ message: `Request already ${br.status}.` });
    }

    const book = await Book.findById(br.bookId);
    if (!book) return res.status(404).json({ message: "Book not found." });

    if ((book.available ?? book.copies ?? 0) <= 0) {
      return res.status(409).json({ message: "Book is not available." });
    }

    book.available = Math.max(0, (book.available ?? book.copies ?? 0) - 1);
    await book.save();

    br.status = "approved";
    br.approvedAt = new Date();
    br.adminNote = (req.body.adminNote || "").toString().trim();
    await br.save();

    return res.json({ message: "Approved.", request: br });
  } catch (err) {
    console.error("ADMIN APPROVE ERROR:", err);
    return res.status(500).json({ message: "Server error." });
  }
});

// PATCH /api/admin/borrow/requests/:id/reject
router.patch("/borrow/requests/:id/reject", auth, adminOnly, async (req, res) => {
  try {
    const br = await BorrowRequest.findById(req.params.id);
    if (!br) return res.status(404).json({ message: "Request not found." });

    if (br.status !== "pending") {
      return res.status(409).json({ message: `Request already ${br.status}.` });
    }

    br.status = "rejected";
    br.rejectedAt = new Date();
    br.adminNote = (req.body.adminNote || "").toString().trim();
    await br.save();

    return res.json({ message: "Rejected.", request: br });
  } catch (err) {
    console.error("ADMIN REJECT ERROR:", err);
    return res.status(500).json({ message: "Server error." });
  }
});

// PATCH /api/admin/borrow/requests/:id/return
router.patch("/borrow/requests/:id/return", auth, adminOnly, async (req, res) => {
  try {
    const br = await BorrowRequest.findById(req.params.id);
    if (!br) return res.status(404).json({ message: "Request not found." });

    if (br.status !== "approved") {
      return res.status(409).json({ message: "Only approved requests can be returned." });
    }

    const book = await Book.findById(br.bookId);
    if (!book) return res.status(404).json({ message: "Book not found." });

    // increment available but never exceed copies
    const copies = book.copies ?? 0;
    const available = book.available ?? copies;
    book.available = Math.min(copies, available + 1);
    await book.save();

    br.status = "returned";
    br.returnedAt = new Date();
    br.adminNote = (req.body.adminNote || "").toString().trim();
    await br.save();

    return res.json({ message: "Returned.", request: br });
  } catch (err) {
    console.error("ADMIN RETURN ERROR:", err);
    return res.status(500).json({ message: "Server error." });
  }
});


module.exports = router;
