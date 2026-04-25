const fs = require("fs");
const os = require("os");
const path = require("path");

const brewJavaHome = "/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home";
const brewSdkPath = "/opt/homebrew/share/android-commandlinetools";
const defaultMacSdkPath = path.join(os.homedir(), "Library/Android/sdk");

const requiredComponents = [
  {
    key: "platforms",
    label: "Android Platform 36",
    relativePath: "platforms/android-36/android.jar",
  },
  {
    key: "buildTools36",
    label: "Android Build-Tools 36.0.0",
    relativePath: "build-tools/36.0.0",
  },
  {
    key: "buildTools35",
    label: "Android Build-Tools 35.0.0",
    relativePath: "build-tools/35.0.0",
  },
  {
    key: "ndk",
    label: "Android NDK 27.1.12297006",
    relativePath: "ndk/27.1.12297006",
  },
  {
    key: "cmake",
    label: "Android CMake 3.22.1",
    relativePath: "cmake/3.22.1/bin/cmake",
  },
  {
    key: "platformTools",
    label: "Android platform-tools / adb",
    relativePath: "platform-tools/adb",
  },
];

const resolveJavaHome = () => {
  if (process.env.JAVA_HOME && fs.existsSync(process.env.JAVA_HOME)) {
    return process.env.JAVA_HOME;
  }
  if (fs.existsSync(brewJavaHome)) {
    return brewJavaHome;
  }
  return "";
};

const resolveSdkPath = () => {
  const explicitSdkPath = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || "";
  if (explicitSdkPath && fs.existsSync(explicitSdkPath)) {
    return explicitSdkPath;
  }
  if (fs.existsSync(brewSdkPath)) {
    return brewSdkPath;
  }
  if (fs.existsSync(defaultMacSdkPath)) {
    return defaultMacSdkPath;
  }
  return explicitSdkPath || brewSdkPath || defaultMacSdkPath;
};

const resolveSdkManagerCandidates = (sdkPath) => [
  "/opt/homebrew/bin/sdkmanager",
  path.join(sdkPath, "cmdline-tools/latest/bin/sdkmanager"),
];

const resolveGradleEnv = () => {
  const javaHome = resolveJavaHome();
  const sdkPath = resolveSdkPath();
  const pathEntries = process.env.PATH ? process.env.PATH.split(":") : [];

  if (javaHome) {
    pathEntries.unshift(path.join(javaHome, "bin"));
  }

  return {
    ...process.env,
    JAVA_HOME: javaHome || process.env.JAVA_HOME || "",
    ANDROID_HOME: sdkPath,
    ANDROID_SDK_ROOT: sdkPath,
    PATH: Array.from(new Set(pathEntries.filter(Boolean))).join(":"),
  };
};

module.exports = {
  brewJavaHome,
  brewSdkPath,
  defaultMacSdkPath,
  requiredComponents,
  resolveGradleEnv,
  resolveJavaHome,
  resolveSdkManagerCandidates,
  resolveSdkPath,
};
