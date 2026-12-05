const path = require("path");
const { Worker } = require("worker_threads");

function runImportWorker(filePath) {
  return new Promise((resolve, reject) => {
    const workerPath = path.resolve(__dirname, "../workers/import.worker.js");
    const worker = new Worker(workerPath, {
      workerData: {
        filePath,
        mongoUri: process.env.MONGO_URI
      }
    });

    worker.once("message", (message) => {
      if (message.success) resolve(message.result);
      else reject(new Error(message.error || "Import worker failed."));
    });

    worker.once("error", reject);
    worker.once("exit", (code) => {
      if (code !== 0) reject(new Error(`Import worker stopped with exit code ${code}.`));
    });
  });
}

module.exports = { runImportWorker };
