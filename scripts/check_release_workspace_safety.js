const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const rootDir = process.cwd();
const gitignorePath = path.join(rootDir, ".gitignore");
const gitignore = fs.existsSync(gitignorePath)
  ? fs.readFileSync(gitignorePath, "utf8")
  : "";

const requiredIgnoreRules = [
  "device-backups/",
  "backup_item_tracker_*.json",
  "*.db-shm",
  "*.db-wal",
  "*.sqlite-shm",
  "*.sqlite-wal",
];

const failures = [];

requiredIgnoreRules.forEach((rule) => {
  if (!gitignore.split(/\r?\n/).some((line) => line.trim() === rule)) {
    failures.push(`.gitignore missing release workspace safety rule: ${rule}`);
  }
});

const trackedFiles = execFileSync("git", ["ls-files"], {
  cwd: rootDir,
  encoding: "utf8",
})
  .split(/\r?\n/)
  .filter(Boolean);

const deletedTrackedFiles = new Set(
  execFileSync("git", ["ls-files", "--deleted"], {
    cwd: rootDir,
    encoding: "utf8",
  })
    .split(/\r?\n/)
    .filter(Boolean),
);

const forbiddenTrackedPatterns = [
  {
    label: "device backup directory",
    test: (file) => file.startsWith("device-backups/"),
  },
  {
    label: "local SQLite database",
    test: (file) => /\.(db|sqlite|sqlite3)(-shm|-wal)?$/i.test(file),
  },
  {
    label: "local backup export JSON",
    test: (file) => /(^|\/)backup_item_tracker_.*\.json$/i.test(file),
  },
];

trackedFiles.forEach((file) => {
  if (deletedTrackedFiles.has(file)) {
    return;
  }
  forbiddenTrackedPatterns.forEach(({ label, test }) => {
    if (test(file)) {
      failures.push(`Tracked ${label} must not be committed: ${file}`);
    }
  });
});

if (failures.length > 0) {
  console.error("Release workspace safety FAILED:");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log(
  "Release workspace safety OK: local device backups and raw database artifacts are ignored and untracked.",
);
