/* واجهةُ نود إلى `py/pdftool.py` — كلُّ عملِ الـPDF محلّيٌّ بـpymupdf */
const { execFileSync } = require('child_process');
const path = require('path');
const { P, S } = require('./config');

const TOOL = path.join(P.py, 'pdftool.py');
const PY = process.env.MOE_PYTHON || 'python3';

function run(args, { maxBuffer = 256 * 1024 * 1024 } = {}) {
  const out = execFileSync(PY, [TOOL, ...args], { maxBuffer, encoding: 'utf8' });
  const json = JSON.parse(out);
  if (json.error) throw new Error('pdftool: ' + json.error);
  return json;
}

const probe = (pdf, opts = {}) => run(['probe', pdf, '--min-chars', String(opts.minChars || S.textThreshold), '--min-arabic', String(opts.minArabic ?? 0.3)]);
const text = (pdf, pages) => run(['text', pdf, ...(pages ? ['--pages', pages] : [])]);
const render = (pdf, page, out, dpi = S.dpi) => run(['render', pdf, '--page', String(page), '--out', out, '--dpi', String(dpi)]);
const images = (pdf, outDir, opts = {}) => run(['images', pdf, '--out', outDir, ...(opts.pages ? ['--pages', opts.pages] : []), '--min', String(opts.min || 20000)]);
const tables = (pdf, pages) => run(['tables', pdf, ...(pages ? ['--pages', pages] : [])]);

function available() {
  try { execFileSync(PY, ['-c', 'import pymupdf'], { stdio: 'ignore' }); return true; }
  catch { try { execFileSync(PY, ['-c', 'import fitz'], { stdio: 'ignore' }); return true; } catch { return false; } }
}

module.exports = { probe, text, render, images, tables, available, TOOL, PY };
