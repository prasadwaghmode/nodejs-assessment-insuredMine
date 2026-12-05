const express = require("express");
const controller = require("../controllers/policy.controller");

const router = express.Router();

router.get("/search", controller.searchPolicies);
router.get("/aggregate", controller.aggregateByUser);
router.get("/user/:userId", controller.getUserPolicies);

module.exports = router;
