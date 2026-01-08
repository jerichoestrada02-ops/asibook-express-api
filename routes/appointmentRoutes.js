const express = require("express");
const Appointment = require("../models/Appointment");
const Service = require("../models/Service");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

/**
 * POST /api/appointments
 * Client books an appointment (requires login)
 * Body: { serviceId, scheduledAt, notes? }
 *
 * Rule: no two appointments can have the same scheduledAt (exact same time),
 * for any status except "cancelled".
 */
router.post("/", protect, async (req, res) => {
  try {
    const { serviceId, scheduledAt, notes } = req.body;

    if (!serviceId || !scheduledAt) {
      return res
        .status(400)
        .json({ message: "serviceId and scheduledAt are required." });
    }

    // Validate scheduledAt
    const scheduledDate = new Date(scheduledAt);
    if (Number.isNaN(scheduledDate.getTime())) {
      return res.status(400).json({ message: "scheduledAt is invalid." });
    }

    const service = await Service.findById(serviceId);
    if (!service || !service.isActive) {
      return res.status(404).json({ message: "Service not found or inactive." });
    }

    // ✅ Prevent double booking (same exact scheduledAt)
    const conflict = await Appointment.findOne({
      scheduledAt: scheduledDate,
      status: { $ne: "cancelled" },
    });

    if (conflict) {
      return res.status(409).json({
        message: "Time slot already booked. Please choose another schedule.",
      });
    }

    const appt = await Appointment.create({
      client: req.user.id,
      service: serviceId,
      scheduledAt: scheduledDate,
      notes: notes || "",
      status: "pending",
    });

    res.status(201).json(appt);
  } catch (err) {
    // If later you add a unique index, MongoDB duplicate key errors come here too
    if (err?.code === 11000) {
      return res.status(409).json({
        message: "Time slot already booked. Please choose another schedule.",
      });
    }

    console.error("BOOK APPOINTMENT ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * GET /api/appointments/my
 * Client views their own appointments
 */
router.get("/my", protect, async (req, res) => {
  try {
    const list = await Appointment.find({ client: req.user.id })
      .populate("service")
      .sort({ scheduledAt: -1 });

    res.json(list);
  } catch (err) {
    console.error("MY APPOINTMENTS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * GET /api/appointments
 * Admin views all appointments
 */
router.get("/", protect, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access only." });
    }

    const list = await Appointment.find()
      .populate("client", "fullName email role")
      .populate("service")
      .sort({ scheduledAt: -1 });

    res.json(list);
  } catch (err) {
    console.error("ALL APPOINTMENTS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * PATCH /api/appointments/:id/approve
 * Admin approves an appointment
 */
router.patch("/:id/approve", protect, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access only." });
    }

    const appt = await Appointment.findById(req.params.id);
    if (!appt) return res.status(404).json({ message: "Appointment not found." });

    appt.status = "approved";
    await appt.save();

    const updated = await Appointment.findById(appt._id)
      .populate("client", "fullName email role")
      .populate("service");

    res.json({ message: "Appointment approved.", appointment: updated });
  } catch (err) {
    console.error("APPROVE APPOINTMENT ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * PATCH /api/appointments/:id/cancel
 * Client cancels their own appointment
 */
router.patch("/:id/cancel", protect, async (req, res) => {
  try {
    const appt = await Appointment.findById(req.params.id);

    if (!appt) {
      return res.status(404).json({ message: "Appointment not found." });
    }

    if (appt.client.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not allowed." });
    }

    if (appt.status === "cancelled") {
      return res.status(400).json({ message: "Appointment already cancelled." });
    }

    appt.status = "cancelled";
    await appt.save();

    const updated = await Appointment.findById(appt._id).populate("service");

    res.json({ message: "Appointment cancelled.", appointment: updated });
  } catch (err) {
    console.error("CANCEL APPOINTMENT ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
