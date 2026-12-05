const express = require("express");
const rateLimit = require("express-rate-limit");
const upload = require("../middlewares/upload.middleware");
const { uploadFile } = require("../controllers/upload.controller");

const router = express.Router();
const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false
});

router.post("/", uploadLimiter, upload.single("file"), uploadFile);

module.exports = router;
