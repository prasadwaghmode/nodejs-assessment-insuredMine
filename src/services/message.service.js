const { DateTime } = require("luxon");
const ScheduledMessage = require("../models/ScheduledMessage");
const Message = require("../models/Message");

function parseSchedule(day, time) {
  const zone = process.env.TIME_ZONE || "Asia/Kolkata";
  const parsed = DateTime.fromFormat(
    `${day} ${time}`,
    "yyyy-MM-dd HH:mm",
    { zone, setZone: true }
  );

  if (!parsed.isValid) {
    const error = new Error("Invalid day/time. Use day=YYYY-MM-DD and time=HH:mm (24-hour format).");
    error.statusCode = 400;
    throw error;
  }

  if (parsed.toMillis() <= Date.now()) {
    const error = new Error("Scheduled day and time must be in the future.");
    error.statusCode = 400;
    throw error;
  }

  return { date: parsed.toJSDate(), zone };
}

async function createScheduledMessage({ message, day, time }) {
  const { date, zone } = parseSchedule(day, time);
  return ScheduledMessage.create({
    message: message.trim(),
    scheduledAt: date,
    timeZone: zone,
    status: "pending"
  });
}

async function listMessages({ status, limit = 100 }) {
  const filter = {};
  if (status) filter.status = status;

  const scheduled = await ScheduledMessage.find(filter)
    .sort({ scheduledAt: 1 })
    .limit(limit)
    .lean();

  const delivered = await Message.find()
    .sort({ insertedAt: -1 })
    .limit(limit)
    .lean();

  return { scheduled, delivered };
}

module.exports = { createScheduledMessage, listMessages };
