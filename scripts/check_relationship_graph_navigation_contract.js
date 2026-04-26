#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const searchRoots = ["src"];

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const walk = (dir, files = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, files);
    } else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
};

const files = searchRoots.flatMap((root) => walk(path.join(rootDir, root)));
const failures = [];

for (const file of files) {
  const source = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  if (!source.includes("GraphView")) continue;

  const graphViewTags = source.match(/<GraphView\b[\s\S]*?\/>/g) || [];
  graphViewTags.forEach((tag) => {
    if (!/\bonNodePress\s*=/.test(tag)) {
      failures.push(`${path.relative(rootDir, file)}: GraphView missing onNodePress`);
    }
  });
}

assert(
  failures.length === 0,
  `Every relationship GraphView must provide node navigation.\n${failures.join("\n")}`,
);

console.log("Relationship graph navigation contract passed.");
