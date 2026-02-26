const fs = require('fs');

const file = 'screens/AddItemScreen.js';
let code = fs.readFileSync(file, 'utf8');

const constants = `
const STATUS_OPTIONS_WISHLIST = [
  {
    key: "待购买",
    icon: "🛒",
    label: "未购买",
    color: "#F9F9F9",
    activeColor: "#FFFDF5",
    borderColor: "#FFE082",
    activeTextColor: "#D69F3A",
  },
  {
    key: "已购买",
    icon: "✅",
    label: "已购买",
    color: "#F9F9F9",
    activeColor: "#F0F8F1",
    borderColor: "#81C784",
    activeTextColor: "#28A745",
  },
];

const STATUS_OPTIONS_STANDARD = [
  {
    key: "正在使用",
    icon: "✨",
    label: "使用中",
    color: "#F9F9F9",
    activeColor: "#FFF",
    borderColor: "#E8D2B4",
    activeTextColor: "#B58E52",
  },
  {
    key: "冷落期",
    icon: "🍂",
    label: "落灰期",
    color: "#F9F9F9",
    activeColor: "#F9F9F9",
    borderColor: "transparent",
    activeTextColor: "#8E8E93",
  },
  {
    key: "告别",
    icon: "👋",
    label: "告别",
    color: "#F9F9F9",
    activeColor: "#F9F9F9",
    borderColor: "transparent",
    activeTextColor: "#8E8E93",
  },
];
`;

// Insert after COLORS
const colorsEnd = code.indexOf('};\n\nconst ImageCropModal');
code = code.substring(0, colorsEnd + 3) + constants + code.substring(colorsEnd + 3);

// Replace the inline arrays manually
// 1. Wishlist replacing literal
// Find the exact block
const wishlistTargetStart = `              [\n                {\n                  key: "待购买",`;
const wishlistTargetEnd = `                },\n              ].map((option) => (`;

const wlStartIdx = code.indexOf(wishlistTargetStart);
const wlEndIdx = code.indexOf(wishlistTargetEnd, wlStartIdx) + wishlistTargetEnd.length;

if(wlStartIdx !== -1 && wlEndIdx !== -1) {
    code = code.substring(0, wlStartIdx) + `              STATUS_OPTIONS_WISHLIST.map((option) => (` + code.substring(wlEndIdx);
} else {
    console.error("Failed to find WISHLIST target block");
}

// 2. Standard replacing literal
const stdTargetStart = `              [\n                {\n                  key: "正在使用",`;
const stdTargetEnd = `                },\n              ].map((option) => (`;

const stdStartIdx = code.indexOf(stdTargetStart);
const stdEndIdx = code.indexOf(stdTargetEnd, stdStartIdx) + stdTargetEnd.length;

if(stdStartIdx !== -1 && stdEndIdx !== -1) {
    code = code.substring(0, stdStartIdx) + `              STATUS_OPTIONS_STANDARD.map((option) => (` + code.substring(stdEndIdx);
} else {
    console.error("Failed to find STANDARD target block");
}

fs.writeFileSync(file, code, 'utf8');
console.log('Constants extracted successfully.');
