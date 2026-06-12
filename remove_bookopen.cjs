const fs = require('fs');
let code = fs.readFileSync('src/PDFGenerator.tsx', 'utf8');
code = code.replace(/< BookOpen size=\{40\} \/>/g, '');
fs.writeFileSync('src/PDFGenerator.tsx', code, 'utf8');
console.log("REPLACE_SUCCESS");
