const fs = require('fs');
const path = './screens/AddItemScreen.js';
let code = fs.readFileSync(path, 'utf8');

// The exact string where the status section starts
const start1 = "          {/* 3. 实体状态 (Status) */}\n          <View style={[{ marginBottom: 20";
const end1 = "          {/* 4. 基本信息 (Details Section) */}\n          <View";

const id1 = code.indexOf(start1);
const id2 = code.indexOf(end1);

if(id1 === -1 || id2 === -1) {
   console.error("Could not find block 1"); process.exit(1);
}

// Slice the status block and wrap in function
const block1JSX = code.substring(id1, id2).trim();
const statusFunc = `  const renderStatusSection = () => {\n    return (\n      ${block1JSX}\n    );\n  };\n\n`;

const start2 = "          {/* 4. 基本信息 (Details Section) */}\n          <View\n            style={{ paddingHorizontal: 20";
const end2 = "          {/* 5. 图片附件 (Images) */}\n";

const id3 = code.indexOf(start2);
const id4 = code.indexOf(end2);

if(id3 === -1 || id4 === -1) {
   console.error("Could not find block 2"); process.exit(1);
}

// Slice the details block and wrap in function
const block2JSX = code.substring(id3, id4).trim();
const detailsFunc = `  const renderDetailsSection = () => {\n    return (\n      ${block2JSX}\n    );\n  };\n\n`;

// Cut out the blocks and replace with function calls
const newReturnPart1 = "          {/* 3. 实体状态 (Status) */}\n          {renderStatusSection()}\n\n          {/* 4. 基本信息 (Details Section) */}\n          {renderDetailsSection()}\n\n          {/* 5. 图片附件 (Images) */}\n";

code = code.substring(0, id1) + newReturnPart1 + code.substring(id4 + end2.length);

// Inject functions
const returnTarget = "  return (\n    <SafeAreaView";
const returnIdx = code.indexOf(returnTarget);

if(returnIdx === -1) {
   console.error("Could not find main return"); process.exit(1);
}

code = code.substring(0, returnIdx) + 
  "  // ==========================================\n  // RENDER HELPERS\n  // ==========================================\n\n" + 
  statusFunc + detailsFunc + code.substring(returnIdx);

fs.writeFileSync(path, code);
console.log("Safe extraction successful.");
