const asyncHandler = require("../utils/async-handler");
const service = require("../services/policy.service");

const searchPolicies = asyncHandler(async (req, res) => {
  const username = String(req.query.username || "").trim();
  if (!username) {
    return res.status(400).json({
      success: false,
      message: "username query parameter is required. The supplied sheet has no username column; search matches first name, email or phone."
    });
  }

  const policies = await service.searchPoliciesByUsername(username);
  res.json({ success: true, count: policies.length, searchTerm: username, data: policies });
});

const aggregateByUser = asyncHandler(async (req, res) => {
  const data = await service.aggregatePoliciesByUser();
  res.json({ success: true, count: data.length, data });
});

const getUserPolicies = asyncHandler(async (req, res) => {
  const data = await service.getPoliciesForUser(req.params.userId);
  res.json({ success: true, count: data.length, data });
});

module.exports = { searchPolicies, aggregateByUser, getUserPolicies };
