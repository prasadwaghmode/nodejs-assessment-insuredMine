const fs = require("fs/promises");

async function removeFile(filePath) {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") console.warn("Could not remove uploaded file:", error.message);
  }
}

module.exports = { removeFile };
