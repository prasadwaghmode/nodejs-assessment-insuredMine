const mongoose = require("mongoose");
const { POLICIES } = require("../constants/collections");

const schema = new mongoose.Schema({
  policyNumber: { type: String, required: true, trim: true },
  policyStartDate: { type: Date, required: true },
  policyEndDate: { type: Date, required: true },
  agentId: { type: mongoose.Schema.Types.ObjectId, ref: "Agent", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: "UserAccount", default: null },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "LOB", required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Carrier", required: true },
  // Preserve additional columns supplied in the assessment CSV.
  policyMode: mongoose.Schema.Types.Mixed,
  producer: { type: String, default: "" },
  premiumAmountWritten: mongoose.Schema.Types.Mixed,
  premiumAmount: mongoose.Schema.Types.Mixed,
  policyType: { type: String, default: "" },
  csr: { type: String, default: "" },
  city: { type: String, default: "" },
  accountType: { type: String, default: "" },
  primary: mongoose.Schema.Types.Mixed,
  applicantId: mongoose.Schema.Types.Mixed,
  agencyId: mongoose.Schema.Types.Mixed,
  hasActiveClientPolicy: mongoose.Schema.Types.Mixed
}, { timestamps: true, collection: POLICIES });

schema.index({ policyNumber: 1 }, { unique: true });
schema.index({ userId: 1 });
schema.index({ companyId: 1 });
schema.index({ categoryId: 1 });
module.exports = mongoose.model("Policy", schema);
