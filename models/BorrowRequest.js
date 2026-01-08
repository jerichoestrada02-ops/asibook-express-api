const mongoose = require("mongoose");

const borrowRequestSchema = new mongoose.Schema(
  {
    bookId: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },

    // ✅ owner of the request (from JWT auth)
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    // who requested (stored from user lookup)
    clientEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    clientName: { type: String, default: "", trim: true },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "returned"],
      default: "pending",
      index: true,
    },

    approvedAt: { type: Date },
    rejectedAt: { type: Date },
    returnedAt: { type: Date },

    adminNote: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

// ✅ Makes "one pending request per user per book" easy to enforce
borrowRequestSchema.index({ bookId: 1, userId: 1, status: 1 });

module.exports = mongoose.model("BorrowRequest", borrowRequestSchema);
