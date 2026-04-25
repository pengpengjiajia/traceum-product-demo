const fs = require("fs");
const path = require("path");

const FILE_URI_PATTERN = /file:\/\/[^\s)"'<>]+/g;
const BACKUP_FILE_PATTERN = /^backup_item_tracker_.*\.json$/;
const LATEST_SIM_FLAG = "--latest-sim";

const args = process.argv.slice(2);

const readJson = (filePath) => {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    console.error(`Failed to parse JSON: ${error.message}`);
    process.exit(1);
  }
};

const collectFileUrisFromValue = (value, sink) => {
  if (typeof value === "string") {
    const matches = value.match(FILE_URI_PATTERN);
    if (matches) {
      matches.forEach((uri) => sink.add(uri));
    }
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((entry) => collectFileUrisFromValue(entry, sink));
    return;
  }

  if (value && typeof value === "object") {
    Object.values(value).forEach((entry) => collectFileUrisFromValue(entry, sink));
  }
};

const collectBackupFiles = (dirPath, sink) => {
  let entries = [];
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return;
  }

  entries.forEach((entry) => {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectBackupFiles(fullPath, sink);
      return;
    }

    if (entry.isFile() && BACKUP_FILE_PATTERN.test(entry.name)) {
      sink.push(fullPath);
    }
  });
};

const collectNamedFiles = (dirPath, targetNames, sink) => {
  let entries = [];
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return;
  }

  entries.forEach((entry) => {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectNamedFiles(fullPath, targetNames, sink);
      return;
    }

    if (entry.isFile() && targetNames.has(entry.name)) {
      sink.push(fullPath);
    }
  });
};

const findLatestSimulatorBackup = () => {
  const simulatorRoot = path.join(
    process.env.HOME || "",
    "Library",
    "Developer",
    "CoreSimulator",
    "Devices",
  );

  const backupFiles = [];
  collectBackupFiles(simulatorRoot, backupFiles);

  if (backupFiles.length === 0) {
    console.error(`No simulator backup file found under: ${simulatorRoot}`);
    process.exit(1);
  }

  return backupFiles
    .map((filePath) => ({
      filePath,
      mtimeMs: fs.statSync(filePath).mtimeMs,
    }))
    .sort((a, b) => b.mtimeMs - a.mtimeMs)[0].filePath;
};

const findSimulatorDeviceRoot = (filePath) => {
  const match = filePath.match(/(.*\/CoreSimulator\/Devices\/[^/]+)/);
  return match?.[1] || null;
};

const getLatestRuntimeArtifacts = (filePath) => {
  const deviceRoot = findSimulatorDeviceRoot(filePath);
  if (!deviceRoot) {
    return [];
  }

  const runtimeFiles = [];
  collectNamedFiles(
    deviceRoot,
    new Set(["item_tracker.db", "item_tracker.db-wal"]),
    runtimeFiles,
  );

  return runtimeFiles
    .map((runtimePath) => {
      const stat = fs.statSync(runtimePath);
      return {
        path: runtimePath,
        name: path.basename(runtimePath),
        sizeBytes: stat.size,
        mtimeMs: stat.mtimeMs,
        mtimeIso: new Date(stat.mtimeMs).toISOString(),
      };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);
};

const resolveTargetPath = () => {
  if (args.length === 0 || args[0] === LATEST_SIM_FLAG) {
    return {
      path: findLatestSimulatorBackup(),
      source: "latest-simulator-backup",
    };
  }

  const resolvedPath = path.resolve(process.cwd(), args[0]);
  if (!fs.existsSync(resolvedPath)) {
    console.error(`Backup file not found: ${resolvedPath}`);
    process.exit(1);
  }

  return {
    path: resolvedPath,
    source: "explicit-path",
  };
};

const target = resolveTargetPath();
const resolvedPath = target.path;
const payload = readJson(resolvedPath);
const data = payload?.data || {};
const collectionEntries = Object.entries(data).filter(([, value]) =>
  Array.isArray(value),
);
const rowCounts = collectionEntries
  .map(([key, value]) => [key, value.length])
  .sort((a, b) => b[1] - a[1]);

const referencedFileUris = new Set();
collectionEntries.forEach(([, rows]) => {
  rows.forEach((row) => collectFileUrisFromValue(row, referencedFileUris));
});

const imagesBase64 = data.imagesBase64 || {};
const imagesBase64Keys = Object.keys(imagesBase64);
const missingReferencedUris = [...referencedFileUris].filter(
  (uri) => !Object.prototype.hasOwnProperty.call(imagesBase64, uri),
);
const appSettings = data.appSettings || {};
const warnings = [];
const runtimeArtifacts = getLatestRuntimeArtifacts(resolvedPath);
const latestRuntimeArtifact = runtimeArtifacts[0] || null;
const backupStat = fs.statSync(resolvedPath);

if (typeof payload?.version === "number" && payload.version < 8) {
  warnings.push(`Legacy backup schema version detected: ${payload.version}`);
}

if (Object.keys(appSettings).length === 0) {
  warnings.push("Backup has no appSettings payload");
}

if (referencedFileUris.size > 0 && imagesBase64Keys.length === 0) {
  warnings.push("Backup references local files but exports no imagesBase64 payload");
}

if (missingReferencedUris.length > 0) {
  warnings.push(
    `Backup references ${missingReferencedUris.length} local file URIs that are missing from imagesBase64`,
  );
}

if (latestRuntimeArtifact && latestRuntimeArtifact.mtimeMs > backupStat.mtimeMs + 1000) {
  warnings.push(
    `Latest simulator runtime artifact is newer than this backup: ${latestRuntimeArtifact.name} @ ${latestRuntimeArtifact.mtimeIso}`,
  );
}

const status =
  warnings.length === 0
    ? "ok"
    : warnings.some(
          (warning) =>
            warning.includes("Legacy backup schema") ||
            warning.includes("newer than this backup"),
        )
      ? "legacy"
      : "warning";

const report = {
  source: target.source,
  file: resolvedPath,
  sizeBytes: backupStat.size,
  modifiedAtIso: new Date(backupStat.mtimeMs).toISOString(),
  status,
  warnings,
  version: payload?.version ?? null,
  timestamp: payload?.timestamp ?? null,
  timestampIso:
    typeof payload?.timestamp === "number"
      ? new Date(payload.timestamp).toISOString()
      : null,
  tableCounts: Object.fromEntries(rowCounts),
  appSettingsKeyCount: Object.keys(appSettings).length,
  appSettingsKeys: Object.keys(appSettings).sort(),
  referencedFileUriCount: referencedFileUris.size,
  imagesBase64Count: imagesBase64Keys.length,
  missingReferencedUriCount: missingReferencedUris.length,
  missingReferencedUris: missingReferencedUris.slice(0, 50),
  runtimeArtifacts: runtimeArtifacts.slice(0, 10),
};

console.log(JSON.stringify(report, null, 2));
