const { spawnSync } = require("child_process");
const path = require("path");

const rootDir = process.cwd();
const checks = [
  "scripts/check_planning_panorama_contract.js",
  "scripts/check_planning_detail_route_contract.js",
  "scripts/check_planning_projection_contract.js",
];

const failures = [];

checks.forEach((relativeScript) => {
  const result = spawnSync(process.execPath, [path.join(rootDir, relativeScript)], {
    cwd: rootDir,
    encoding: "utf8",
  });

  if (result.stdout) {
    process.stdout.write(result.stdout);
  }
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }
  if (result.status !== 0) {
    failures.push(relativeScript);
  }
});

if (failures.length > 0) {
  console.error("Planning surface contract audit failed.");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log("Planning surface contract OK.");
