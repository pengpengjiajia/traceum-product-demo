const fs = require("fs");
const path = require("path");

const rootDir = process.cwd();
const srcDir = path.join(rootDir, "src");

const disallowedPatterns = [
  "getGoalBoard(",
  "getAllGoalBoardIds(",
  "getOrCreateGoalBoard(",
  "getOrCreateProjectBoard(",
  "getGoalBoardGoal(",
  "getGoalBoardProjects(",
  "getGoalBoardHabits(",
  "getGoalBoardAutoLinks(",
  "goalBoardQueries",
];

const collectFiles = (dir) => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  entries.forEach((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath));
      return;
    }

    if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  });

  return files;
};

const findings = [];

collectFiles(srcDir).forEach((filePath) => {
  const source = fs.readFileSync(filePath, "utf8");
  disallowedPatterns.forEach((pattern) => {
    if (source.includes(pattern)) {
      findings.push({
        filePath: path.relative(rootDir, filePath),
        pattern,
      });
    }
  });
});

if (findings.length > 0) {
  console.error("Legacy planning API usage audit failed.");
  findings.forEach(({ filePath, pattern }) => {
    console.error(`${filePath}: found disallowed pattern "${pattern}"`);
  });
  process.exit(1);
}

console.log("Legacy planning API usage OK: no deprecated goal-board symbols found in src.");
