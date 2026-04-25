const childProcess = require("child_process");
const fs = require("fs");
const path = require("path");

const {
  requiredComponents,
  resolveJavaHome,
  resolveSdkManagerCandidates,
  resolveSdkPath,
} = require("./lib/androidLocalEnv");

const failures = [];

const run = (cmd, args) =>
  childProcess.execFileSync(cmd, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });

const androidDir = path.join(process.cwd(), "android");
const gradlewPath = path.join(androidDir, "gradlew");
const javaHome = resolveJavaHome();
const javaBinaryCandidates = [
  path.join(process.env.JAVA_HOME || "", "bin/java"),
  path.join(javaHome || "", "bin/java"),
];
const explicitSdkPath = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || "";
const sdkPath = resolveSdkPath();
const sdkManagerCandidates = resolveSdkManagerCandidates(sdkPath);

try {
  run("java", ["-version"]);
} catch (error) {
  const fallbackJava = javaBinaryCandidates.find(
    (candidate) => candidate && fs.existsSync(candidate),
  );
  if (!fallbackJava) {
    failures.push("Java Runtime / JDK 不可用：`java -version` 失败，且未发现可回退的 Homebrew JDK");
  }
}

if (!fs.existsSync(androidDir) || !fs.existsSync(gradlewPath)) {
  failures.push("本地 Android 工程不存在：请先执行 `npm run prebuild:android`");
}

if (!fs.existsSync(sdkPath)) {
  failures.push(
    explicitSdkPath
      ? `Android SDK 不存在：${explicitSdkPath}`
      : `Android SDK 不存在：未设置 ANDROID_HOME/ANDROID_SDK_ROOT，且默认路径 ${sdkPath} 不存在`,
  );
}

if (!sdkManagerCandidates.some((candidate) => fs.existsSync(candidate))) {
  failures.push("sdkmanager 不可用：Android command-line tools 未安装完整");
}

requiredComponents.forEach((component) => {
  const componentPath = path.join(sdkPath, component.relativePath);
  if (!fs.existsSync(componentPath)) {
    failures.push(`${component.label} 缺失：${componentPath}`);
  }
});

if (failures.length > 0) {
  console.error("Android local build env check failed.");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log(`Android local build env OK: sdk=${sdkPath}`);
