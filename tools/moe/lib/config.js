/* ============================================================
   moe — إعداداتُ الوحدة ومساراتُها
   ============================================================
   الكتبُ **لا تخرج من الجهاز**: كلُّ ما تنزّله الأداةُ وتعالجه يقع
   تحت `knowledge/moe/` (مُستثنًى في `.gitignore`)، ولا يُرفَع إلى
   خدمةٍ خارجيّةٍ ألبتّة (الشرط الثاني من أمر المالك).
   ويُبدَّل الجذرُ بمتغيّر البيئة `MOE_HOME` (تستعمله الاختبارات).
   ============================================================ */
const fs = require('fs'), path = require('path');

const REPO = path.resolve(__dirname, '..', '..', '..');
const HOME = process.env.MOE_HOME
  ? path.resolve(process.env.MOE_HOME)
  : path.join(REPO, 'knowledge', 'moe');

const P = {
  repo: REPO,
  home: HOME,
  books: path.join(HOME, 'books'),
  cache: path.join(HOME, 'cache'),
  indexDir: path.join(HOME, 'index'),
  db: path.join(HOME, 'index', 'moe.db'),
  jsonIndex: path.join(HOME, 'index', 'moe-index.json'),
  catalog: path.join(HOME, 'catalog.json'),
  manifest: path.join(HOME, 'manifest.json'),
  indexMd: path.join(HOME, 'MOE_INDEX.md'),
  report: path.join(HOME, 'discovery-report.md'),
  logs: path.join(HOME, 'logs'),
  profiles: path.join(__dirname, '..', 'profiles'),
  py: path.join(__dirname, '..', 'py'),
};

const S = {
  ua: process.env.MOE_UA || 'FrsanMoeLibrary/1.0 (personal-educational; respects robots.txt)',
  timeoutMs: +(process.env.MOE_TIMEOUT || 30000),
  retries: +(process.env.MOE_RETRIES || 4),
  rateMs: +(process.env.MOE_RATE_MS || 1000),   // فاصلٌ أدنى بين طلبَين لمضيفٍ واحد
  dpi: +(process.env.MOE_DPI || 300),
  ocrLang: process.env.MOE_OCR_LANG || 'ara',
  ocrEngine: process.env.MOE_OCR_ENGINE || 'auto',
  textThreshold: +(process.env.MOE_TEXT_MIN || 120), // حرفًا في الصفحة ⇐ فيها نصٌّ حقيقيّ
  profile: process.env.MOE_PROFILE || 'moe-elibrary',
};

function ensureDirs() {
  for (const d of [P.home, P.books, P.cache, P.indexDir, P.logs]) fs.mkdirSync(d, { recursive: true });
}

module.exports = { P, S, ensureDirs };
