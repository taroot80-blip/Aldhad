/* ============================================================
   التنزيل — بذاكرةٍ ووسمٍ واستكمالٍ وبصمة
   ============================================================
   • لا يُعاد تنزيلُ ملفٍّ لم يتغيّر (ETag/Last-Modified/الحجم).
   • المنقطعُ يُستكمَل (Range) — انظر `http.download`.
   • بصمةُ SHA-256 تُحسَب وتُحفَظ في السجلّ.
   • وإن ردَّ الخادمُ صفحةَ دخولٍ بدل الملفّ، **وقفنا وأبلغنا** ولم
     نحاول تجاوزًا (الشرط الرابع).
   ============================================================ */
const fs = require('fs'), path = require('path');
const http = require('./http');
const log = require('./log');
const catalog = require('./catalog');
const { sha256File, human, nowISO } = require('./util');
const { resolveAcademicYear } = require('./model');

function looksLikePdf(file) {
  const fd = fs.openSync(file, 'r');
  const buf = Buffer.alloc(5);
  fs.readSync(fd, buf, 0, 5, 0);
  fs.closeSync(fd);
  return buf.toString('latin1').startsWith('%PDF-');
}

async function downloadBook(book, { force = false, connector = null } = {}) {
  let url = book.download_url;
  if (!url && connector) url = await connector.resolveDownload(book);
  if (!url) throw new Error('لا رابطَ تنزيلٍ لهذا الكتاب — جرّبْ `moe discover` ثانيةً أو أضِفْ ملفَّه يدويًّا بـ`moe add`.');

  const { id } = catalog.upsert({ ...book, download_url: url });
  const p = catalog.paths(id);
  fs.mkdirSync(p.dir, { recursive: true });

  const meta = await http.head(url).catch(() => null);
  const prev = catalog.get(id) || {};
  if (!force && fs.existsSync(p.pdf) && meta && prev.etag && meta.etag && prev.etag === meta.etag) {
    log.info('لم يتغيّر على الخادم — يُترَك: ' + (book.title || id));
    return { id, path: p.pdf, skipped: true };
  }
  if (!force && fs.existsSync(p.pdf) && meta && meta.size && prev.size_bytes === meta.size && prev.sha256) {
    log.info('الحجمُ نفسُه وبصمتُه محفوظة — يُترَك: ' + (book.title || id));
    return { id, path: p.pdf, skipped: true };
  }

  log.step('تنزيل: ' + (book.title || id) + (meta && meta.size ? ' (' + human(meta.size) + ')' : ''));
  const res = await http.download(url, p.pdf, { label: id, expectedSize: meta && meta.size });

  if (!looksLikePdf(p.pdf)) {
    const head = fs.readFileSync(p.pdf).subarray(0, 400).toString('utf8');
    fs.renameSync(p.pdf, p.pdf + '.notpdf');
    const hint = /login|تسجيل|sign in|captcha/i.test(head)
      ? 'يبدو أنّ الخادمَ ردَّ صفحةَ دخولٍ أو تحقُّق. لا نتجاوز الحمايةَ — افتحِ الرابطَ في المتصفّح، ثمّ إن كان متاحًا لك نزِّلْه وأدخِلْه بـ`moe add`.'
      : 'المحتوى ليس PDF (' + (res.contentType || 'نوعٌ مجهول') + ').';
    throw new Error(hint + '\n  الرابط: ' + url);
  }

  const digest = sha256File(p.pdf);
  const size = fs.statSync(p.pdf).size;
  /* بعضُ الوثائق لا تحمل تاريخًا في قائمتها، فيقوم `Last-Modified`
     مقامَ `createdDate` دلالةً على العام — وتبقى موسومةً بمصدرها. */
  const stamped = { ...book, download_url: url };
  if (!stamped.uploadedAt && meta && meta.lastModified) stamped.uploadedAt = new Date(meta.lastModified).toISOString();
  Object.assign(stamped, resolveAcademicYear(stamped));
  catalog.set(id, {
    ...stamped, local_file: p.pdf, sha256: digest,
    size_bytes: size, etag: meta && meta.etag || '', last_modified: meta && meta.lastModified || '',
    downloaded_at: nowISO(),
  });
  catalog.writeMeta(id);
  log.ok('نُزِّل: ' + p.pdf + ' · ' + human(size) + ' · sha256 ' + digest.slice(0, 12));
  return { id, path: p.pdf, bytes: res.bytes, sha256: digest, resumedFrom: res.resumedFrom };
}

/* إدخالُ ملفٍّ نزّلتَه بنفسك — الطريقُ العمليُّ حين يتعذّر الآليّ */
function addLocal(file, fields = {}) {
  if (!fs.existsSync(file)) throw new Error('لا ملفَّ: ' + file);
  if (!looksLikePdf(file)) throw new Error('ليس ملفَّ PDF: ' + file);
  const book = { title: fields.title || path.basename(file, '.pdf'), ...fields };
  const { id } = catalog.upsert(book);
  const p = catalog.paths(id);
  fs.mkdirSync(p.dir, { recursive: true });
  if (path.resolve(file) !== path.resolve(p.pdf)) fs.copyFileSync(file, p.pdf);
  const digest = sha256File(p.pdf);
  catalog.set(id, {
    ...book, local_file: p.pdf, sha256: digest, size_bytes: fs.statSync(p.pdf).size,
    downloaded_at: nowISO(), source_url: fields.source_url || '',
  });
  catalog.writeMeta(id);
  log.ok('أُضيف: ' + id + ' → ' + p.pdf);
  return { id, path: p.pdf, sha256: digest };
}

module.exports = { downloadBook, addLocal, looksLikePdf };
