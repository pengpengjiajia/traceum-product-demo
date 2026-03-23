const fs = require('fs');
const content = fs.readFileSync('/Users/luopengjia/Downloads/APP/src/features/Thought/screens/ThoughtsScreen.js', 'utf8');
console.log("Found ScrollView wrapper:", content.includes('<View>'));
console.log("Line 533-540:", content.substring(content.indexOf('scrollEventThrottle={16}'), content.indexOf('scrollEventThrottle={16}') + 200));
