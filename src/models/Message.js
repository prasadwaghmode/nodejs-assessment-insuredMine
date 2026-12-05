const mongoose = require("mongoose");
const { MESSAGES } = require("../constants/collections");

const schema = new mongoose.Schema({
  scheduledMessageId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ScheduledMessage",
    required: true,
    unique: true
  },
  message: { type: String, required: true },
  insertedAt: { type: Date, default: Date.now }
}, { timestamps: true, collection: MESSAGES });

module.exports = mongoose.model("Message", schema);
