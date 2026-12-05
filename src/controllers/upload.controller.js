const asyncHandler = require("../utils/async-handler");
const { runImportWorker } = require("../services/upload.service");
const { removeFile } = require("../utils/file-cleanup");

const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Upload a CSV or Excel file using form-data field name 'file'."
    });
  }

  try {
    const result = await runImportWorker(req.file.path);
    return res.status(200).json({
      success: true,
      message: "File processed successfully using a Worker Thread.",
      workerThreadUsed: true,
      result
    });
  } finally {
    await removeFile(req.file.path);
  }
});

module.exports = { uploadFile };
