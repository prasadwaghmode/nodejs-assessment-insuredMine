const { parentPort, workerData } = require("worker_threads");
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");
const XLSX = require("xlsx");

const Agent = require("../models/Agent");
const User = require("../models/User");
const UserAccount = require("../models/UserAccount");
const LOB = require("../models/LOB");
const Carrier = require("../models/Carrier");
const Policy = require("../models/Policy");

const clean = (value) => {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value.trim();
  return value;
};

const key = (value) => String(clean(value)).trim().toLowerCase();

function parseDate(value) {
  if (value === undefined || value === null || value === "") return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;

  // Excel serial date support.
  if (typeof value === "number" && value > 20000 && value < 80000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) return new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d));
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function parseNumber(value) {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : value;
}

function normalizeRow(raw) {
  const row = {};
  for (const [k, v] of Object.entries(raw)) row[String(k).trim()] = clean(v);

  const firstName = String(row.firstname || "").trim();
  const dob = parseDate(row.dob);
  const phone = String(row.phone || "").replace(/\s+/g, "");
  const address = String(row.address || "").trim();
  const email = String(row.email || "").trim().toLowerCase();
  const userType = String(row.userType || "").trim();

  // Email is not unique in the supplied data. Use a composite identity.
  const sourceKey = [key(firstName), dob ? dob.toISOString().slice(0, 10) : "", phone, key(address)].join("|");

  return {
    raw: row,
    agentName: String(row.agent || "").trim(),
    user: {
      firstName,
      dob,
      address,
      phone,
      state: String(row.state || "").trim(),
      zipCode: String(row.zip || "").trim(),
      email,
      gender: String(row.gender || "").trim(),
      userType,
      sourceKey
    },
    accountName: String(row.account_name || "").trim(),
    categoryName: String(row.category_name || "").trim(),
    companyName: String(row.company_name || "").trim(),
    policyNumber: String(row.policy_number || "").trim(),
    policyStartDate: parseDate(row.policy_start_date),
    policyEndDate: parseDate(row.policy_end_date)
  };
}

async function readRows(filePath) {
  const extension = path.extname(filePath).toLowerCase();

  if (extension === ".csv") {
    return new Promise((resolve, reject) => {
      const rows = [];
      fs.createReadStream(filePath)
        .pipe(csv())
        .on("data", (row) => rows.push(row))
        .on("end", () => resolve(rows))
        .on("error", reject);
    });
  }

  const workbook = XLSX.readFile(filePath, { cellDates: true });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) throw new Error("The workbook does not contain a worksheet.");
  return XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { defval: "" });
}

async function upsertSimple(Model, field, values) {
  const unique = [...new Set(values.map((v) => String(v || "").trim()).filter(Boolean))];
  if (!unique.length) return;
  await Model.bulkWrite(unique.map((value) => ({
    updateOne: {
      filter: { [field]: value },
      update: { $setOnInsert: { [field]: value } },
      upsert: true
    }
  })), { ordered: false });
}

async function importRows(rows) {
  const normalized = rows.map(normalizeRow);
  const valid = normalized.filter((r) =>
    r.agentName && r.user.firstName && r.user.userType &&
    r.accountName && r.categoryName && r.companyName &&
    r.policyNumber && r.policyStartDate && r.policyEndDate
  );

  const skippedRows = normalized.length - valid.length;
  if (!valid.length) {
    return { totalRows: rows.length, importedPolicies: 0, skippedRows, message: "No valid rows found." };
  }

  await upsertSimple(Agent, "agentName", valid.map((r) => r.agentName));
  await upsertSimple(UserAccount, "accountName", valid.map((r) => r.accountName));
  await upsertSimple(LOB, "categoryName", valid.map((r) => r.categoryName));
  await upsertSimple(Carrier, "companyName", valid.map((r) => r.companyName));

  await User.bulkWrite(valid.map((r) => ({
    updateOne: {
      filter: { sourceKey: r.user.sourceKey },
      update: { $set: r.user },
      upsert: true
    }
  })), { ordered: false });

  const [agents, users, accounts, lobs, carriers] = await Promise.all([
    Agent.find().lean(),
    User.find().lean(),
    UserAccount.find().lean(),
    LOB.find().lean(),
    Carrier.find().lean()
  ]);

  const mapBy = (docs, field, transform = key) =>
    new Map(docs.map((doc) => [transform(doc[field]), doc._id]));

  const agentMap = mapBy(agents, "agentName");
  const userMap = new Map(users.map((u) => [u.sourceKey, u._id]));
  const accountMap = mapBy(accounts, "accountName");
  const lobMap = mapBy(lobs, "categoryName");
  const carrierMap = mapBy(carriers, "companyName");

  const operations = valid.map((r) => {
    const raw = r.raw;
    const policy = {
      policyNumber: r.policyNumber,
      policyStartDate: r.policyStartDate,
      policyEndDate: r.policyEndDate,
      agentId: agentMap.get(key(r.agentName)),
      userId: userMap.get(r.user.sourceKey),
      accountId: accountMap.get(key(r.accountName)),
      categoryId: lobMap.get(key(r.categoryName)),
      companyId: carrierMap.get(key(r.companyName)),
      policyMode: parseNumber(raw.policy_mode),
      producer: String(raw.producer || ""),
      premiumAmountWritten: parseNumber(raw.premium_amount_written),
      premiumAmount: parseNumber(raw.premium_amount),
      policyType: String(raw.policy_type || ""),
      csr: String(raw.csr || ""),
      city: String(raw.city || ""),
      accountType: String(raw.account_type || ""),
      primary: raw.primary === "" ? null : raw.primary,
      applicantId: raw["Applicant ID"] === "" ? null : raw["Applicant ID"],
      agencyId: raw.agency_id === "" ? null : raw.agency_id,
      hasActiveClientPolicy: raw["hasActive ClientPolicy"] === "" ? null : raw["hasActive ClientPolicy"]
    };

    return {
      updateOne: {
        filter: { policyNumber: r.policyNumber },
        update: { $set: policy },
        upsert: true
      }
    };
  });

  await Policy.bulkWrite(operations, { ordered: false });

  return {
    totalRows: rows.length,
    validRows: valid.length,
    skippedRows,
    importedPolicies: operations.length,
    collections: {
      agents: await Agent.countDocuments(),
      users: await User.countDocuments(),
      user_accounts: await UserAccount.countDocuments(),
      lobs: await LOB.countDocuments(),
      carriers: await Carrier.countDocuments(),
      policies: await Policy.countDocuments()
    },
    note: "Imports are idempotent: re-uploading the same policy numbers updates existing policy records instead of duplicating them."
  };
}

(async () => {
  try {
    if (!workerData.mongoUri) throw new Error("MONGO_URI was not passed to the import worker.");
    await mongoose.connect(workerData.mongoUri, { serverSelectionTimeoutMS: 15000 });
    const rows = await readRows(workerData.filePath);
    const result = await importRows(rows);
    parentPort.postMessage({ success: true, result });
  } catch (error) {
    parentPort.postMessage({ success: false, error: error.message });
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
