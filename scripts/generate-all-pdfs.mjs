import { mdToPdf } from 'md-to-pdf';
import { readFileSync, readdirSync, writeFileSync } from 'fs';
import { dirname, join, basename } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const docsDir = join(root, 'docs');
const cssPath = join(docsDir, 'pdf-style.css');
const css = readFileSync(cssPath, 'utf8');

const pdfOptions = {
  css,
  pdf_options: {
    format: 'A4',
    margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' },
    printBackground: true,
  },
  launch_options: {
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  },
};

const mdFiles = readdirSync(docsDir)
  .filter((f) => f.endsWith('.md'))
  .sort();

let ok = 0;
let fail = 0;

for (const file of mdFiles) {
  const mdPath = join(docsDir, file);
  const pdfName = basename(file, '.md') + '.pdf';
  const outPath = join(docsDir, pdfName);

  try {
    const pdf = await mdToPdf({ path: mdPath }, pdfOptions);
    if (!pdf?.content) {
      throw new Error('empty output');
    }
    writeFileSync(outPath, pdf.content);
    console.log(`OK  ${pdfName}`);
    ok++;
  } catch (err) {
    console.error(`FAIL ${pdfName}: ${err.message}`);
    fail++;
  }
}

console.log(`\nDone: ${ok} succeeded, ${fail} failed.`);
