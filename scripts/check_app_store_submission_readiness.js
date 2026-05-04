const fs = require("fs");
const path = require("path");

const root = process.cwd();
const manifestPath = "docs/release/app_store_screenshots_manifest.json";
const manifestFullPath = path.join(root, manifestPath);

const failures = [];

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
}

if (!fs.existsSync(manifestFullPath)) {
  failures.push(`${manifestPath} is missing.`);
} else {
  const manifest = readJson(manifestPath);
  const evidence = manifest.submissionEvidence || {};
  const requiredEvidence = [
    ["appStoreConnectScreenshotsUploaded", "App Store Connect screenshots have not been marked uploaded."],
    ["testFlightBuildUploaded", "TestFlight build upload has not been marked complete."],
    ["reviewNotesEntered", "App Store Connect review notes have not been marked entered."],
    ["appPrivacyAnswersConfirmed", "App Store Connect app privacy answers have not been marked confirmed."],
  ];

  requiredEvidence.forEach(([key, message]) => {
    if (evidence[key] !== true) {
      failures.push(`${message} Set ${manifestPath} submissionEvidence.${key}=true only after verifying it in App Store Connect.`);
    }
  });
}

if (failures.length > 0) {
  console.error("App Store submission readiness FAILED:");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log("App Store submission readiness OK: App Store Connect screenshots, TestFlight build, review notes, and privacy answers are confirmed.");
