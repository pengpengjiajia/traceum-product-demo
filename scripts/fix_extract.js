const fs = require("fs");
const path = "./screens/AddItemScreen.js";

let code = fs.readFileSync(path, "utf8");

// We know the functions start around line 1211 and end around line 1636.
// But first, let's identify the boundaries accurately.
// We'll search for "const renderStatusSection = () => {"
// and the end of renderDetailsSection.

// Wait, actually, let's just find the exact block and replace it.
const startMarker = "  // ==========================================\n  // RENDER HELPERS\n  // ==========================================\n\n  const renderStatusSection = () => {";
const endMarker = "      </View>\n    );\n  };"; // End of renderDetailsSection
const renderStartIndex = code.indexOf(startMarker);

if (renderStartIndex === -1) {
    console.log("Could not find start block");
    process.exit(1);
}

// Find the end by looking for "};" after renderDetailsSection
const renderDetailsIndex = code.indexOf("const renderDetailsSection = () => {", renderStartIndex);
if (renderDetailsIndex === -1) {
    console.log("Could not find renderDetailsSection");
    process.exit(1);
}

// Keep searching for "  };\n" after renderDetailsIndex until it matches the function closure.
// Since it's nested or heavily indented, let's just look for the first "    );\n  };\n" after `renderDetailsSection`
let renderEndIndex = code.indexOf("    );\n  };\n", renderDetailsIndex);
if (renderEndIndex === -1) {
   renderEndIndex = code.indexOf("  };\n", renderDetailsIndex + 500); // rough guess if formatting is different
}

// Extract the entire text.
const extractedCode = code.substring(renderStartIndex, renderEndIndex + 7);

// Remove the extracted block from the original code.
let newCode = code.replace(extractedCode, "");

// Now we need to insert the `extractedCode` right before the main return statement.
// The main return is `return (\n    <SafeAreaView`
const returnIndex = newCode.indexOf("return (\n    <SafeAreaView");

if (returnIndex === -1) {
    console.log("Could not find main return block");
    process.exit(1);
}

newCode = newCode.substring(0, returnIndex) + extractedCode + "\n\n  " + newCode.substring(returnIndex);

// Let's also make sure we didn't accidentally chop off tags in the removal area.
// Remember we extracted it from inside a `<View>`. So deleting it might leave `<View></View>` or similar.
// We'll trust the formatter to clean up empty spaces.

fs.writeFileSync(path, newCode, "utf8");
console.log("Extraction successful.");
