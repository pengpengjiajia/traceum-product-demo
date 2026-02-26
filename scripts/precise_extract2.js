const fs = require('fs');

const file = 'screens/AddItemScreen.js';
const lines = fs.readFileSync(file, 'utf8').split('\n');

const statusStart = 1161; 
const statusEnd = 1336;   
const detailsStart = 1337;
const detailsEnd = 2191;  

const statusLines = lines.slice(statusStart, statusEnd);
const detailsLines = lines.slice(detailsStart, detailsEnd);

const statusStr = statusLines.join('\n');
const detailsStr = detailsLines.join('\n');

const renderStatusSection = `  const renderStatusSection = () => {
    return (
${statusStr}
    );
  };

`;

const renderDetailsSection = `  const renderDetailsSection = () => {
    return (
${detailsStr}
    );
  };

`;

const returnIdx = lines.findIndex((line, idx) => line.includes('return (') && lines[idx + 1] && lines[idx + 1].includes('<SafeAreaView'));

if (returnIdx === -1) {
    console.error("Could not find return index");
    process.exit(1);
}

// Build new lines
let finalLines = [];
for (let i = 0; i < lines.length; i++) {
    if (i === returnIdx) {
        finalLines.push("  // ==========================================");
        finalLines.push("  // RENDER HELPERS");
        finalLines.push("  // ==========================================");
        finalLines.push(...renderStatusSection.split('\n'));
        finalLines.push(...renderDetailsSection.split('\n'));
        finalLines.push(lines[i]);
    } else if (i === statusStart) {
        finalLines.push('          {/* 3. 实体状态 (Item Status) - Always Visible */}');
        finalLines.push('          {renderStatusSection()}');
    } else if (i > statusStart && i < statusEnd) {
        // skip
    } else if (i === detailsStart) {
        finalLines.push('          {/* 4. 基本信息 (Details Section) */}');
        finalLines.push('          {renderDetailsSection()}');
    } else if (i > detailsStart && i < detailsEnd) {
        // skip
    } else {
        finalLines.push(lines[i]);
    }
}

fs.writeFileSync(file, finalLines.join('\n'), 'utf8');
console.log('Precise extraction completed.');
