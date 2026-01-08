const express = require("express");
const router = express.Router();
const Book = require("../models/Book");

const auth = require("../middleware/auth");
const requireAdmin = require("../middleware/requireAdmin");

const asInt = (v, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
};

// ✅ PUBLIC: GET /api/books?search=  (clients can browse)
router.get("/", async (req, res) => {
  try {
    const search = (req.query.search || "").trim();
    const q = {};

    if (search) {
      q.$or = [
        { title: { $regex: search, $options: "i" } },
        { author: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ];
    }

    const books = await Book.find(q).sort({ createdAt: -1 });
    return res.json({ ok: true, books });
  } catch (err) {
    console.error("GET BOOKS ERROR:", err);
    return res.status(500).json({ message: "Server error", error: err?.message });
  }
});

// ✅ ADMIN ONLY: POST /api/books
router.post("/", auth, requireAdmin, async (req, res) => {
  try {
    const body = req.body || {};

    const title = (body.title ?? "").toString().trim();
    const author = (body.author ?? "").toString().trim();
    const category = (body.category ?? "").toString().trim();
    const description = (body.description ?? "").toString().trim();

    const copies = Math.max(0, asInt(body.copies, 1));
    const available = Math.max(0, Math.min(asInt(body.available, copies), copies));

    if (!title) return res.status(400).json({ message: "title is required." });
    if (copies <= 0) return res.status(400).json({ message: "copies must be at least 1." });

    const book = await Book.create({
      title,
      author,
      category,
      description,
      copies,
      available,
    });

    return res.status(201).json({ ok: true, book });
  } catch (err) {
    console.error("CREATE BOOK ERROR:", err);
    return res.status(500).json({ message: "Server error", error: err?.message });
  }
});

// ✅ ADMIN ONLY: PUT /api/books/:id
router.put("/:id", auth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const body = req.body || {};

    const book = await Book.findById(id);
    if (!book) return res.status(404).json({ message: "Book not found." });

    if (body.title != null) book.title = body.title.toString().trim();
    if (body.author != null) book.author = body.author.toString().trim();
    if (body.category != null) book.category = body.category.toString().trim();
    if (body.description != null) book.description = body.description.toString().trim();

    if (body.copies != null) book.copies = Math.max(0, asInt(body.copies, book.copies));
    if (body.available != null) book.available = Math.max(0, asInt(body.available, book.available));

    if (book.available > book.copies) book.available = book.copies;
    if (book.available < 0) book.available = 0;

    await book.save();
    return res.json({ ok: true, book });
  } catch (err) {
    console.error("UPDATE BOOK ERROR:", err);
    return res.status(500).json({ message: "Server error", error: err?.message });
  }
});

// ✅ ADMIN ONLY: DELETE /api/books/:id
router.delete("/:id", auth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await Book.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "Book not found." });

    return res.json({ ok: true, message: "Deleted." });
  } catch (err) {
    console.error("DELETE BOOK ERROR:", err);
    return res.status(500).json({ message: "Server error", error: err?.message });
  }
});

module.exports = router;
