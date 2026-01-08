const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },

    // When the appointment starts (ISO date time)
    scheduledAt: { type: Date, required: true },

    // Simple booking status
    status: {
      type: String,
      enum: ["pending", "approved", "cancelled", "done"],
      default: "pending",
    },

    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Appointment", appointmentSchema);
