const cron = require("node-cron");
const ScheduledMessage = require("../models/ScheduledMessage");
const Message = require("../models/Message");

let task;

async function processDueMessages() {
  const now = new Date();

  // Claim each due item atomically so concurrent scheduler ticks cannot both process it.
  const dueItems = await ScheduledMessage.find({
    status: "pending",
    scheduledAt: { $lte: now }
  }).sort({ scheduledAt: 1 }).limit(100).lean();

  for (const item of dueItems) {
    const claimed = await ScheduledMessage.findOneAndUpdate(
      { _id: item._id, status: "pending" },
      { $set: { status: "processing" } },
      { new: true }
    );

    if (!claimed) continue;

    try {
      // Upsert plus unique scheduledMessageId makes delivery idempotent.
      await Message.updateOne(
        { scheduledMessageId: claimed._id },
        {
          $setOnInsert: {
            scheduledMessageId: claimed._id,
            message: claimed.message,
            insertedAt: new Date()
          }
        },
        { upsert: true }
      );

      await ScheduledMessage.updateOne(
        { _id: claimed._id },
        { $set: { status: "sent", executedAt: new Date(), error: "" } }
      );

      console.log(`[Scheduler] Inserted scheduled message ${claimed._id}`);
    } catch (error) {
      await ScheduledMessage.updateOne(
        { _id: claimed._id },
        { $set: { status: "failed", error: error.message } }
      );
      console.error(`[Scheduler] Failed message ${claimed._id}:`, error.message);
    }
  }
}

function startMessageScheduler() {
  if (task) return;

  const zone = process.env.TIME_ZONE || "Asia/Kolkata";
  task = cron.schedule("* * * * *", () => {
    processDueMessages().catch((error) =>
      console.error("[Scheduler] Tick failed:", error)
    );
  }, { timezone: zone });

  console.log(`[Scheduler] Enabled. Checking due messages every minute (${zone}).`);
  // Also run once at startup for any pending messages that became due while offline.
  processDueMessages().catch((error) =>
    console.error("[Scheduler] Startup processing failed:", error)
  );
}

module.exports = { startMessageScheduler, processDueMessages };
