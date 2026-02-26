const fs = require('fs');
const path = './screens/AddItemScreen.js';
let code = fs.readFileSync(path, 'utf8');

// The main return statement is right before <SafeAreaView style={{ flex: 1, backgroundColor: "#F4F5F9" }}>
const returnMarker = 'return (\n    <SafeAreaView';
const returnIdx = code.indexOf(returnMarker);

// Section 1: Extract Status Section
// We look for "{/* 3. 实体状态 (Status) */}"
const statusStartMarker = "{/* 3. 实体状态 (Status) */}\n          <View style={[{ marginBottom: 20";
const statusStartIdx = code.indexOf(statusStartMarker);

// The end of the status section is "已购买\" && \"点击归入分类，正式启用\"}\n            </Text>\n          </View>";
const statusEndMarker = '点击归入分类，正式启用"}\n            </Text>\n          </View>';
const statusEndIdx = code.indexOf(statusEndMarker, statusStartIdx) + statusEndMarker.length;

const statusSectionJSX = code.substring(statusStartIdx, statusEndIdx);
const renderStatusSectionFunc = `  const renderStatusSection = () => {\n    return (\n      ${statusSectionJSX.replace(/\n          /g, '\n      ')}\n    );\n  };\n\n`;

// Section 2: Extract Details Section
const detailsStartMarker = "{/* 4. 基本信息 (Details Section) */}\n          <View";
const detailsStartIdx = code.indexOf(detailsStartMarker);

// The end of the details section is before "          {/* 5. 图片附件 (Images) */}"
const imagesStartMarker = "{/* 5. 图片附件 (Images) */}";
const imagesStartIdx = code.indexOf(imagesStartMarker, detailsStartIdx);
// Find the closing </View> right before imagesStartIdx
const detailsEndMarker = "</View>";
const detailsEndIdx = code.lastIndexOf(detailsEndMarker, imagesStartIdx) + detailsEndMarker.length;

const detailsSectionJSX = code.substring(detailsStartIdx, detailsEndIdx);
const renderDetailsSectionFunc = `  const renderDetailsSection = () => {\n    return (\n      ${detailsSectionJSX.replace(/\n          /g, '\n      ')}\n    );\n  };\n\n`;

// 3. Replace the original inline sections with function calls
code = code.substring(0, statusStartIdx) + 
       "{renderStatusSection()}\n          " + 
       code.substring(statusEndIdx, detailsStartIdx) + 
       "{renderDetailsSection()}\n" + 
       code.substring(detailsEndIdx);

// 4. Inject the new helper functions right above the return statement
const newReturnIdx = code.indexOf(returnMarker);
code = code.substring(0, newReturnIdx) + 
       renderStatusSectionFunc + 
       renderDetailsSectionFunc + 
       code.substring(newReturnIdx);

fs.writeFileSync(path, code);
console.log("Extraction V2 complete.");
