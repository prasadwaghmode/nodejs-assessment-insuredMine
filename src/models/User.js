const mongoose = require("mongoose");
const { USERS } = require("../constants/collections");

const schema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  dob: { type: Date, default: null },
  address: { type: String, default: "" },
  phone: { type: String, default: "" },
  state: { type: String, default: "" },
  zipCode: { type: String, default: "" },
  email: { type: String, lowercase: true, trim: true, default: "" },
  gender: { type: String, default: "" },
  userType: { type: String, required: true, trim: true },
  // Stable import key prevents merging people merely because they share an email.
  sourceKey: { type: String, required: true }
}, { timestamps: true, collection: USERS });

schema.index({ sourceKey: 1 }, { unique: true });
schema.index({ firstName: 1 });
schema.index({ email: 1 });
schema.index({ phone: 1 });
module.exports = mongoose.model("User", schema);
