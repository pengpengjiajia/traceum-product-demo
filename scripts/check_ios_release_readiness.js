const fs = require("fs");
const path = require("path");

const root = process.cwd();

function readJson(relativePath) {
  const fullPath = path.join(root, relativePath);
  return JSON.parse(fs.readFileSync(fullPath, "utf8"));
}

function ensureFile(relativePath, failures, label) {
  const fullPath = path.join(root, relativePath);
  if (!fs.existsSync(fullPath)) {
    failures.push(`${label} missing: ${relativePath}`);
  }
}

function isPlaceholder(value) {
  if (!value || typeof value !== "string") {
    return true;
  }
  const normalized = value.trim();
  if (!normalized) {
    return true;
  }
  return (
    normalized === "YOUR_ASC_APP_ID" ||
    normalized.includes("YOUR_") ||
    normalized.includes("PLACEHOLDER") ||
    normalized.includes("TODO")
  );
}

const failures = [];
const warnings = [];

const appJson = readJson("app.json");
const easJson = readJson("eas.json");

const expo = appJson.expo || {};
const ios = expo.ios || {};
const infoPlist = ios.infoPlist || {};
const build = easJson.build || {};
const submit = easJson.submit || {};
const iosInfoPlistPath = path.join(root, "ios", "Beloria", "Info.plist");
const iosProjectPath = path.join(root, "ios", "Beloria.xcodeproj", "project.pbxproj");

if (!expo.name) {
  failures.push("app.json expo.name is required for iOS release.");
}
if (!expo.slug) {
  failures.push("app.json expo.slug is required for iOS release.");
}
if (!expo.version) {
  failures.push("app.json expo.version is required for iOS release.");
}

if (!ios.bundleIdentifier) {
  failures.push("app.json expo.ios.bundleIdentifier is required.");
}
if (!ios.buildNumber) {
  failures.push("app.json expo.ios.buildNumber is required.");
}

[
  "NSCameraUsageDescription",
  "NSPhotoLibraryUsageDescription",
  "NSPhotoLibraryAddUsageDescription",
  "NSMicrophoneUsageDescription",
  "NSSpeechRecognitionUsageDescription",
  "NSCalendarsUsageDescription",
  "NSRemindersUsageDescription",
].forEach((key) => {
  if (!infoPlist[key]) {
    failures.push(`app.json expo.ios.infoPlist.${key} is required.`);
  }
});

if (!build.preview?.ios) {
  failures.push("eas.json build.preview.ios is required.");
}
if (!build.production?.ios) {
  failures.push("eas.json build.production.ios is required.");
}
if (build.production?.ios?.distribution !== "store") {
  failures.push("eas.json build.production.ios.distribution must be 'store'.");
}

const ascAppId = submit.production?.ios?.ascAppId;
if (isPlaceholder(ascAppId)) {
  failures.push(
    "eas.json submit.production.ios.ascAppId is still placeholder/missing. Fill the real App Store Connect app id before submission.",
  );
}

if (!expo.icon) {
  failures.push("app.json expo.icon is required.");
} else {
  ensureFile(expo.icon.replace(/^\.\//, ""), failures, "App icon");
}

if (!expo.splash?.image) {
  warnings.push("app.json expo.splash.image is missing.");
} else {
  ensureFile(expo.splash.image.replace(/^\.\//, ""), failures, "Splash image");
}

["assets/icon.png", "assets/splash-icon.png"].forEach((assetPath) => {
  ensureFile(assetPath, failures, "Release asset");
});

if (!fs.existsSync(path.join(root, "ios"))) {
  warnings.push("ios/ native project is missing. Local archive path may require prebuild.");
} else {
  if (!fs.existsSync(iosInfoPlistPath)) {
    failures.push("ios/Beloria/Info.plist is missing.");
  } else {
    const nativeInfoPlistSource = fs.readFileSync(iosInfoPlistPath, "utf8");

    if (!nativeInfoPlistSource.includes(`<string>${expo.name}</string>`)) {
      failures.push(
        `ios/Beloria/Info.plist CFBundleDisplayName should align with app.json expo.name (${expo.name}).`,
      );
    }

    if (!nativeInfoPlistSource.includes(`<string>${ios.bundleIdentifier}</string>`)) {
      failures.push(
        `ios/Beloria/Info.plist URL scheme should align with app.json expo.ios.bundleIdentifier (${ios.bundleIdentifier}).`,
      );
    }

    [
      infoPlist.NSCameraUsageDescription,
      infoPlist.NSPhotoLibraryUsageDescription,
      infoPlist.NSPhotoLibraryAddUsageDescription,
      infoPlist.NSMicrophoneUsageDescription,
      infoPlist.NSSpeechRecognitionUsageDescription,
      "「减熵」需要访问您的日历，以同步行动安排到系统日历。",
      "「减熵」需要访问您的提醒事项，以同步行动为系统提醒。",
    ]
      .filter(Boolean)
      .forEach((message) => {
        if (!nativeInfoPlistSource.includes(message)) {
          failures.push(
            `ios/Beloria/Info.plist is out of sync with release permission copy: ${message}`,
          );
        }
      });
  }

  if (!fs.existsSync(iosProjectPath)) {
    failures.push("ios/Beloria.xcodeproj/project.pbxproj is missing.");
  } else {
    const nativeProjectSource = fs.readFileSync(iosProjectPath, "utf8");
    const bundleMatches =
      nativeProjectSource.match(
        /PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g,
      ) || [];

    if (
      bundleMatches.length === 0 ||
      bundleMatches.some(
        (entry) => !entry.includes(`PRODUCT_BUNDLE_IDENTIFIER = ${ios.bundleIdentifier};`),
      )
    ) {
      failures.push(
        `ios native project bundle identifier should align with app.json expo.ios.bundleIdentifier (${ios.bundleIdentifier}).`,
      );
    }
  }
}

if (failures.length > 0) {
  console.error("iOS release readiness FAILED:");
  failures.forEach((failure) => console.error(`- ${failure}`));
  if (warnings.length > 0) {
    console.error("");
    console.error("Warnings:");
    warnings.forEach((warning) => console.error(`- ${warning}`));
  }
  process.exit(1);
}

console.log("iOS release readiness OK: app config, EAS profiles, assets, and submission ids are present.");
if (warnings.length > 0) {
  console.log("");
  console.log("Warnings:");
  warnings.forEach((warning) => console.log(`- ${warning}`));
}
