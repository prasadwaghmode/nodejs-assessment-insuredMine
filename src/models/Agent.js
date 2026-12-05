const mongoose = require("mongoose");
const { AGENTS } = require("../constants/collections");

const schema = new mongoose.Schema({
  agentName: { type: String, required: true, trim: true }
}, { timestamps: true, collection: AGENTS });

schema.index({ agentName: 1 }, { unique: true });
module.exports = mongoose.model("Agent", schema);
