const mongoose = require("mongoose");
const { SCHEDULED_MESSAGES } = require("../constants/collections");

const schema = new mongoose.Schema({
  message: { type: String, required: true, trim: true },
  scheduledAt: { type: Date, required: true },
  timeZone: { type: String, required: true },
  status: {
    type: String,
    enum: ["pending", "processing", "sent", "failed"],
    default: "pending"
  },
  executedAt: { type: Date, default: null },
  error: { type: String, default: "" }
}, { timestamps: true, collection: SCHEDULED_MESSAGES });

schema.index({ status: 1, scheduledAt: 1 });
module.exports = mongoose.model("ScheduledMessage", schema);
