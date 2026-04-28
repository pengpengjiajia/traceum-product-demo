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

function ensureTextFile(relativePath, failures, label) {
  const fullPath = path.join(root, relativePath);
  if (!fs.existsSync(fullPath)) {
    failures.push(`${label} missing: ${relativePath}`);
    return "";
  }
  return fs.readFileSync(fullPath, "utf8");
}

function ensureContains(source, snippets, failures, label) {
  snippets.forEach((snippet) => {
    if (!source.includes(snippet)) {
      failures.push(`${label} missing required release snippet: ${snippet}`);
    }
  });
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
const privacyPolicyPath = "privacy-policy.html";
const releaseMaterialsPath = "docs/app_store_release_materials.md";
const reviewNotesPath = "docs/app_store_review_notes.md";
const screenshotsManifestPath = "docs/app_store_screenshots_manifest.json";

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

const privacyPolicySource = ensureTextFile(privacyPolicyPath, failures, "Privacy policy");
ensureContains(
  privacyPolicySource,
  [
    "相机权限",
    "相册权限",
    "日历权限",
    "提醒事项权限",
    "麦克风权限",
    "语音识别权限",
    "不会保存或上传您的录音到自有服务器",
  ],
  failures,
  "privacy-policy.html",
);

const releaseMaterialsSource = ensureTextFile(
  releaseMaterialsPath,
  failures,
  "App Store release materials",
);
ensureContains(
  releaseMaterialsSource,
  [
    "App 名称",
    "副标题",
    "关键词",
    "主分类",
    "截图证据",
    "隐私与权限",
    "生产构建命令",
    "TestFlight",
  ],
  failures,
  "App Store release materials",
);

const reviewNotesSource = ensureTextFile(reviewNotesPath, failures, "App Store review notes");
ensureContains(
  reviewNotesSource,
  ["无需注册", "无需登录", "SQLite", "导出", "恢复", "权限说明"],
  failures,
  "App Store review notes",
);

if (!fs.existsSync(path.join(root, screenshotsManifestPath))) {
  failures.push(`App Store screenshot manifest missing: ${screenshotsManifestPath}`);
} else {
  try {
    const screenshotsManifest = readJson(screenshotsManifestPath);
    const iosScreenshots = Array.isArray(screenshotsManifest.iosScreenshots)
      ? screenshotsManifest.iosScreenshots
      : [];

    if (iosScreenshots.length === 0) {
      failures.push(`${screenshotsManifestPath} must include at least one iOS screenshot entry.`);
    }

    iosScreenshots.forEach((entry, index) => {
      if (!entry?.path) {
        failures.push(`${screenshotsManifestPath} iosScreenshots[${index}].path is required.`);
        return;
      }
      ensureFile(entry.path, failures, `iOS screenshot evidence ${index + 1}`);
    });
  } catch (error) {
    failures.push(`${screenshotsManifestPath} is not valid JSON: ${error.message}`);
  }
}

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
      infoPlist.NSCalendarsUsageDescription,
      infoPlist.NSRemindersUsageDescription,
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

console.log(
  "iOS release readiness OK: app config, EAS profiles, assets, privacy policy, release materials, screenshot evidence, and submission ids are present.",
);
if (warnings.length > 0) {
  console.log("");
  console.log("Warnings:");
  warnings.forEach((warning) => console.log(`- ${warning}`));
}
