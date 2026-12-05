const mongoose = require("mongoose");
const { LOBS } = require("../constants/collections");

const schema = new mongoose.Schema({
  categoryName: { type: String, required: true, trim: true }
}, { timestamps: true, collection: LOBS });

schema.index({ categoryName: 1 }, { unique: true });
module.exports = mongoose.model("LOB", schema);
