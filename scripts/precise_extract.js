const fs = require('fs');

const file = 'screens/AddItemScreen.js';
const lines = fs.readFileSync(file, 'utf8').split('\n');

// Arrays are 0-indexed, so line 1162 is index 1161
const statusStart = 1161; // {/* 3. 实体状态 (Item Status) - Always Visible */}
const statusEnd = 1336;   // </View>

const detailsStart = 1337; // {/* 4. 基本信息 (Details Section) */}
const detailsEnd = 2191;   // </View>

const statusLines = lines.slice(statusStart, statusEnd);
const detailsLines = lines.slice(detailsStart, detailsEnd);

// Format functions
const statusCode = statusLines.join('\n').replace(/\n          /g, '\n      ');
const renderStatusSection = `  // ==========================================
  // RENDER HELPERS
  // ==========================================
  const renderStatusSection = () => {
    return (
      ${statusCode}
    );
  };\n`;

const detailsCode = detailsLines.join('\n').replace(/\n          /g, '\n      ');
const renderDetailsSection = `  const renderDetailsSection = () => {
    return (
      ${detailsCode}
    );
  };\n`;

// Cut them out and insert calls
let newLines = [
  ...lines.slice(0, statusStart),
  '          {/* 3. 实体状态 (Item Status) - Always Visible */}',
  '          {renderStatusSection()}',
  '',
  '          {/* 4. 基本信息 (Details Section) */}',
  '          {renderDetailsSection()}',
  '',
  ...lines.slice(detailsEnd)
];

// Now find where to insert the functions
const returnLineIndex = newLines.findIndex(line => line.includes('return (') && newLines[newLines.indexOf(line) + 1].includes('<SafeAreaView'));
if (returnLineIndex === -1) {
    console.log("Could not find the return block.");
    process.exit(1);
}

newLines.splice(returnLineIndex, 0, renderStatusSection, renderDetailsSection);

fs.writeFileSync(file, newLines.join('\n'), 'utf8');
console.log('Precise extraction completed.');
