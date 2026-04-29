const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const navigatorPath = path.join(root, "src/navigation/AppNavigator.js");
const tokensPath = path.join(root, "src/shared/theme/designTokens.js");
const glassAddButtonPath = path.join(
  root,
  "src/shared/components/ui/GlassAddButton.shared.js",
);
const floatingGlassPillPath = path.join(
  root,
  "src/shared/components/ui/FloatingGlassPill.shared.js",
);

const navigator = fs.readFileSync(navigatorPath, "utf8");
const tokens = fs.readFileSync(tokensPath, "utf8");
const glassAddButton = fs.readFileSync(glassAddButtonPath, "utf8");
const floatingGlassPill = fs.readFileSync(floatingGlassPillPath, "utf8");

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

if (/selectedPlate(Size|Radius)/.test(tokens) || /selectedPlate/.test(navigator)) {
  fail("bottom TabBar selected state must not render a rounded selected plate.");
}

if (
  !/activeIndicatorWidth:\s*18/.test(tokens) ||
  !/activeIndicatorHeight:\s*2/.test(tokens) ||
  !/activeIndicatorBottom:\s*4/.test(tokens)
) {
  fail("TAB_BAR must expose the active indicator token used by the bottom TabBar.");
}

if (!/borderRadius:\s*TAB_BAR\.radius/.test(navigator)) {
  fail("FloatingCapsuleTabBar must read its radius from TAB_BAR.radius.");
}

if (!/minHeight:\s*TAB_BAR\.height/.test(navigator)) {
  fail("FloatingCapsuleTabBar must read its height from TAB_BAR.height.");
}

if (!/getFloatingGlassMaterial\(\{[\s\S]*supportsDenseBlur:\s*true/.test(navigator)) {
  fail("FloatingCapsuleTabBar must get its material through getFloatingGlassMaterial().");
}

if (!/<BlurView[\s\S]*intensity=\{glassMaterial\.blurIntensity\}/.test(navigator)) {
  fail("bottom TabBar must keep a real BlurView glass layer.");
}

if (!/backgroundColor:\s*"transparent"/.test(navigator)) {
  fail("bottom TabBar capsule shell must stay transparent so BlurView remains visible.");
}

if (!/backgroundColor:\s*glassMaterial\.surfaceColor/.test(navigator)) {
  fail("bottom TabBar must apply FLOATING_PILL surface as a tint layer above BlurView.");
}

if (/icon(?:Outline)?:\s*"pulse(?:-outline)?"/.test(navigator)) {
  fail("bottom TabBar Schedule icon must not use pulse; it reads as heartbeat instead of time/schedule.");
}

if (/getFlatPillChrome\(\{[\s\S]*state:\s*"selected"/.test(navigator)) {
  fail("bottom TabBar selected state must not use pill chrome behind the active icon.");
}

if (!/activeIndicator/.test(navigator)) {
  fail("bottom TabBar selected state must render the active underline indicator.");
}

if (!/iconSize:\s*24/.test(tokens)) {
  fail("TAB_BAR iconSize must stay at 24 for optical weight inside the 56px capsule.");
}

if (!/export const getFloatingGlassMaterial/.test(tokens)) {
  fail("designTokens must expose getFloatingGlassMaterial() as the shared glass material resolver.");
}

[
  ["GlassAddButton.shared", glassAddButton],
  ["FloatingGlassPill.shared", floatingGlassPill],
].forEach(([label, source]) => {
  if (!/getFloatingGlassMaterial/.test(source)) {
    fail(`${label} must reuse getFloatingGlassMaterial() instead of local glass constants.`);
  }
  if (!/glassMaterial\.surfaceColor/.test(source) || !/glassMaterial\.washColor/.test(source)) {
    fail(`${label} must apply shared surface and wash material values.`);
  }
  if (!/glassMaterial\.bevelTopColor/.test(source) || !/glassMaterial\.bevelBottomColor/.test(source)) {
    fail(`${label} must apply the shared bevel/rim material.`);
  }
});

console.log("Navigation shell contract OK: bottom TabBar keeps the glass capsule and underline active state.");
