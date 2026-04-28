const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const navigatorPath = path.join(root, "src/navigation/AppNavigator.js");
const tokensPath = path.join(root, "src/shared/theme/designTokens.js");

const navigator = fs.readFileSync(navigatorPath, "utf8");
const tokens = fs.readFileSync(tokensPath, "utf8");

function fail(message) {
  console.error(`Navigation shell contract failed: ${message}`);
  process.exit(1);
}

if (/activeGlow|textShadow(Color|Offset|Radius)/.test(navigator)) {
  fail("bottom TabBar selected state must not use glow or textShadow decoration.");
}

if (/activeGlow/.test(tokens)) {
  fail("TAB_BAR token must not expose active glow values.");
}

if (!/height:\s*56/.test(tokens) || !/radius:\s*28/.test(tokens)) {
  fail("TAB_BAR must keep the 56x28 full capsule proportion.");
}

if (!/borderRadius:\s*TAB_BAR\.radius/.test(navigator)) {
  fail("FloatingCapsuleTabBar must read its radius from TAB_BAR.radius.");
}

if (!/minHeight:\s*TAB_BAR\.height/.test(navigator)) {
  fail("FloatingCapsuleTabBar must read its height from TAB_BAR.height.");
}

if (!/<BlurView[\s\S]*intensity=\{blurIntensity\}/.test(navigator)) {
  fail("bottom TabBar must keep a real BlurView glass layer.");
}

if (!/backgroundColor:\s*"transparent"/.test(navigator)) {
  fail("bottom TabBar capsule shell must stay transparent so BlurView remains visible.");
}

if (!/backgroundColor:\s*surfaceColor/.test(navigator)) {
  fail("bottom TabBar must apply FLOATING_PILL surface as a tint layer above BlurView.");
}

if (/icon(?:Outline)?:\s*"pulse(?:-outline)?"/.test(navigator)) {
  fail("bottom TabBar Schedule icon must not use pulse; it reads as heartbeat instead of time/schedule.");
}

if (!/iconSize:\s*24/.test(tokens)) {
  fail("TAB_BAR iconSize must stay at 24 for optical weight inside the 56px capsule.");
}

console.log("Navigation shell contract OK: bottom TabBar is a capsule with icon-only selection.");
