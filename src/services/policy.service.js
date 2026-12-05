const mongoose = require("mongoose");
const Policy = require("../models/Policy");

async function searchPoliciesByUsername(username) {
  const escaped = username.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const userMatch = {
    $or: [
      { firstName: { $regex: escaped, $options: "i" } },
      { email: { $regex: escaped, $options: "i" } },
      { phone: { $regex: escaped, $options: "i" } }
    ]
  };

  return Policy.aggregate([
    { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "user" } },
    { $unwind: "$user" },
    { $match: { $or: [
      { "user.firstName": { $regex: escaped, $options: "i" } },
      { "user.email": { $regex: escaped, $options: "i" } },
      { "user.phone": { $regex: escaped, $options: "i" } }
    ] } },
    { $lookup: { from: "agents", localField: "agentId", foreignField: "_id", as: "agent" } },
    { $unwind: { path: "$agent", preserveNullAndEmptyArrays: true } },
    { $lookup: { from: "user_accounts", localField: "accountId", foreignField: "_id", as: "account" } },
    { $unwind: { path: "$account", preserveNullAndEmptyArrays: true } },
    { $lookup: { from: "lobs", localField: "categoryId", foreignField: "_id", as: "category" } },
    { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
    { $lookup: { from: "carriers", localField: "companyId", foreignField: "_id", as: "carrier" } },
    { $unwind: { path: "$carrier", preserveNullAndEmptyArrays: true } },
    { $project: {
      _id: 1,
      policyNumber: 1,
      policyStartDate: 1,
      policyEndDate: 1,
      user: { _id: "$user._id", firstName: "$user.firstName", email: "$user.email" },
      agent: "$agent.agentName",
      account: "$account.accountName",
      category: "$category.categoryName",
      carrier: "$carrier.companyName"
    } },
    { $sort: { policyStartDate: -1 } }
  ]);
}

async function aggregatePoliciesByUser() {
  return Policy.aggregate([
    { $group: {
      _id: "$userId",
      totalPolicies: { $sum: 1 },
      policyNumbers: { $push: "$policyNumber" },
      latestPolicyStartDate: { $max: "$policyStartDate" },
      totalPremiumAmount: { $sum: { $convert: {
        input: "$premiumAmount",
        to: "double",
        onError: 0,
        onNull: 0
      } } }
    } },
    { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
    { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
    { $project: {
      _id: 0,
      userId: "$_id",
      firstName: "$user.firstName",
      email: "$user.email",
      phone: "$user.phone",
      totalPolicies: 1,
      policyNumbers: 1,
      latestPolicyStartDate: 1,
      totalPremiumAmount: 1
    } },
    { $sort: { totalPolicies: -1, firstName: 1 } }
  ]);
}

async function getPoliciesForUser(userId) {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    const error = new Error("Invalid userId.");
    error.statusCode = 400;
    throw error;
  }

  return Policy.find({ userId })
    .populate("agentId", "agentName")
    .populate("accountId", "accountName")
    .populate("categoryId", "categoryName")
    .populate("companyId", "companyName")
    .sort({ policyStartDate: -1 })
    .lean();
}

module.exports = { searchPoliciesByUsername, aggregatePoliciesByUser, getPoliciesForUser };
