const mongoose = require("mongoose");
const { USER_ACCOUNTS } = require("../constants/collections");

const schema = new mongoose.Schema({
  accountName: { type: String, required: true, trim: true }
}, { timestamps: true, collection: USER_ACCOUNTS });

schema.index({ accountName: 1 }, { unique: true });
module.exports = mongoose.model("UserAccount", schema);
