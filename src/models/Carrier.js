const mongoose = require("mongoose");
const { CARRIERS } = require("../constants/collections");

const schema = new mongoose.Schema({
  companyName: { type: String, required: true, trim: true }
}, { timestamps: true, collection: CARRIERS });

schema.index({ companyName: 1 }, { unique: true });
module.exports = mongoose.model("Carrier", schema);
