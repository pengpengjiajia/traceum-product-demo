const childProcess = require("child_process");
const fs = require("fs");
const path = require("path");

const {
  resolveGradleEnv,
  resolveJavaHome,
  resolveSdkPath,
} = require("./lib/androidLocalEnv");

const rootDir = process.cwd();
const androidDir = path.join(rootDir, "android");
const gradlewPath = path.join(androidDir, "gradlew");

if (!fs.existsSync(androidDir) || !fs.existsSync(gradlewPath)) {
  console.error("Android 原生工程不存在：请先执行 `npm run prebuild:android`");
  process.exit(1);
}

if (!resolveJavaHome()) {
  console.error("Java / JDK 不可用：请先执行 `npm run doctor:android-local` 并补齐 JDK 17");
  process.exit(1);
}

const sdkPath = resolveSdkPath();
if (!fs.existsSync(sdkPath)) {
  console.error(`Android SDK 不可用：${sdkPath}`);
  process.exit(1);
}

const result = childProcess.spawnSync("./gradlew", ["assembleRelease"], {
  cwd: androidDir,
  env: resolveGradleEnv(),
  stdio: "inherit",
});

if (result.status !== 0) {
  process.exit(result.status || 1);
}

const apkPath = path.join(androidDir, "app/build/outputs/apk/release/app-release.apk");
if (!fs.existsSync(apkPath)) {
  console.error("构建完成但未找到 APK 产物：android/app/build/outputs/apk/release/app-release.apk");
  process.exit(1);
}

console.log(`Android release APK ready: ${apkPath}`);
