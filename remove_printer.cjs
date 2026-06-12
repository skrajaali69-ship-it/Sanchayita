const fs = require('fs');
let code = fs.readFileSync('src/PDFGenerator.tsx', 'utf8');

code = code.replace(/import { Download, Loader2, BookOpen, Printer } from 'lucide-react';/, "import { Download, Loader2, BookOpen } from 'lucide-react';");

fs.writeFileSync('src/PDFGenerator.tsx', code, 'utf8');
console.log("REPLACE_SUCCESS");
