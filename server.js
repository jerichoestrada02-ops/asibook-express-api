const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");

// Routes
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const bookRoutes = require("./routes/bookRoutes");

// Borrow routes (client + admin)
const clientBorrowRoutes = require("./routes/clientBorrowRoutes");
const adminBorrowRoutes = require("./routes/adminBorrowRoutes");

// ✅ Dashboard stats route
const adminDashboardRoutes = require("./routes/adminDashboardRoutes");

// Optional existing modules
const serviceRoutes = require("./routes/serviceRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");

const app = express();

// Middleware FIRST
app.use(cors());
app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.send("AsiBook API is running ✅");
});

// =====================
// API ROUTES
// =====================

// Auth
app.use("/api/auth", authRoutes);

// Admin
app.use("/api/admin", adminRoutes);
app.use("/api/admin", adminBorrowRoutes);
app.use("/api/admin", adminDashboardRoutes); // ✅ /api/admin/dashboard/stats

// Books
app.use("/api/books", bookRoutes);

// Client Borrowing
app.use("/api/client", clientBorrowRoutes);

// Optional existing modules
app.use("/api/services", serviceRoutes);
app.use("/api/appointments", appointmentRoutes);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ Failed to connect to DB:", err);
    process.exit(1);
  });
