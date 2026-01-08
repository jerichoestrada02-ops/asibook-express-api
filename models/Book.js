const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    author: { type: String, default: "", trim: true },
    category: { type: String, default: "", trim: true },

    // Inventory fields
    copies: { type: Number, default: 1, min: 0 },
    available: { type: Number, default: 1, min: 0 },

    description: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

// ✅ Keep availability valid (no next() to avoid "next is not a function")
bookSchema.pre("save", function () {
  if (this.available > this.copies) this.available = this.copies;
  if (this.available < 0) this.available = 0;
  if (this.copies < 0) this.copies = 0;
});

module.exports = mongoose.model("Book", bookSchema);
