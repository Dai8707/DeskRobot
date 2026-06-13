import { mdToPdf } from 'md-to-pdf';
import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const mdPath = join(root, 'docs', '产品方案书.md');
const cssPath = join(root, 'docs', 'pdf-style.css');
const outPath = join(process.env.USERPROFILE || '', 'Desktop', 'DeskRobot产品方案书.pdf');

const css = readFileSync(cssPath, 'utf8');

const pdf = await mdToPdf(
  { path: mdPath },
  {
    css,
    pdf_options: {
      format: 'A4',
      margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' },
      printBackground: true,
    },
    launch_options: {
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    },
  }
);

if (!pdf?.content) {
  throw new Error('PDF generation failed: empty output');
}

writeFileSync(outPath, pdf.content);
console.log(`PDF saved to: ${outPath}`);
