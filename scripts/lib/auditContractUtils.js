const fs = require("fs");
const path = require("path");

const rootDir = process.cwd();

const readSource = (relativePath) =>
  fs.readFileSync(path.join(rootDir, relativePath), "utf8");

const collectSourceFiles = (dir) => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  entries.forEach((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
      return;
    }

    if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  });

  return files;
};

const requireInSource = (failures, source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

const requireNotInSource = (failures, source, snippet, label) => {
  if (source.includes(snippet)) {
    failures.push(label);
  }
};

const requirePattern = (failures, source, pattern, label) => {
  if (!pattern.test(source)) {
    failures.push(label);
  }
};

const exitIfFailures = (auditName, failures, successMessage) => {
  if (failures.length > 0) {
    console.error(`${auditName} failed.`);
    failures.forEach((failure) => console.error(`- ${failure}`));
    process.exit(1);
  }

  console.log(successMessage);
};

module.exports = {
  collectSourceFiles,
  readSource,
  requireInSource,
  requireNotInSource,
  requirePattern,
  exitIfFailures,
  rootDir,
};
