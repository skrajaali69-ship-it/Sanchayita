const fs = require('fs');
let code = fs.readFileSync('src/PDFGenerator.tsx', 'utf8');

// Regex for the inline style of the second .pdf-html-content instance
const regex = /columnWidth:\s*`\$\{COLUMN_WIDTH\}px`,\s*columnGap:\s*`\$\{COLUMN_GAP\}px`,\s*width:\s*`\$\{pageCount\s*\*\s*STRIDE\}px`,\s*height:\s*`\$\{TEXT_AREA_HEIGHT\}px`,\s*fontSize:\s*`\$\{textSize\}px`,\s*lineHeight:\s*lineSpacing,\s*'--line-spacing':\s*lineSpacing\s*\}\s*as\s*any\}>/;

if (regex.test(code)) {
  const replacement = "columnWidth: `${COLUMN_WIDTH}px`, columnGap: `${COLUMN_GAP}px`, width: `${pageCount * STRIDE}px`, height: `${TEXT_AREA_HEIGHT}px`, fontSize: `${textSize}px`, lineHeight: lineSpacing, '--line-spacing': lineSpacing, boxSizing: 'border-box' } as any}>";
  code = code.replace(regex, replacement);
  fs.writeFileSync('src/PDFGenerator.tsx', code, 'utf8');
  console.log("REPLACE_SUCCESS");
} else {
  console.log("REPLACE_TARGET_NOT_FOUND");
}
