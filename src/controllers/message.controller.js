const asyncHandler = require("../utils/async-handler");
const service = require("../services/message.service");

const scheduleMessage = asyncHandler(async (req, res) => {
  const { message, day, time } = req.body || {};

  if (typeof message !== "string" || !message.trim() || !day || !time) {
    return res.status(400).json({
      success: false,
      message: "Required body fields: message (string), day (YYYY-MM-DD), time (HH:mm)."
    });
  }

  const scheduled = await service.createScheduledMessage({ message, day, time });

  res.status(201).json({
    success: true,
    message: "Message scheduled successfully. It will be inserted into the messages collection at the requested time.",
    data: scheduled
  });
});

const getMessages = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
  const data = await service.listMessages({
    status: req.query.status,
    limit
  });

  res.json({ success: true, data });
});

module.exports = { scheduleMessage, getMessages };
