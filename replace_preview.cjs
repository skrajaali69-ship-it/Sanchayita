const fs = require('fs');
let code = fs.readFileSync('src/PDFGenerator.tsx', 'utf8');

// Regex for the preview container's style block
const regex = /(position:\s*'absolute',\s*left:\s*`\$\{CONTENT_OFFSET\s*-\s*24\}px`,\s*top:\s*`\$\{PROSE_TOP\}px`,\s*width:\s*`\$\{COLUMN_WIDTH\s*\+\s*24\}px`,)/;

if (regex.test(code)) {
  const replacement = "position: 'absolute', left: `${CONTENT_OFFSET}px`, top: `${PROSE_TOP}px`, width: `${COLUMN_WIDTH}px`,";
  code = code.replace(regex, replacement);
  fs.writeFileSync('src/PDFGenerator.tsx', code, 'utf8');
  console.log("REPLACE_SUCCESS");
} else {
  console.log("REPLACE_TARGET_NOT_FOUND");
}
