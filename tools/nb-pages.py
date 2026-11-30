# -*- coding: utf-8 -*-
"""
📒 صفحاتُ مذكّرةِ التوجيهِ صورًا — لتُفتَح إلى جنبِ الدفترِ في المنصّة
=====================================================================
أمرُ المالك ٢٠٢٦-٠٩-١٩: «أحتاج زرًّا يقسم الشاشةَ وفي النصفِ الآخرِ
يفتحُ لي المذكّرةَ المصوّرةَ كما هي عند الطالب حتّى أتأكّدَ من صحّةِ كلِّ
شيء» — ثمّ أمرَ أن يكون موضعُه «الكتابَ والدفتر».

⚖️ **ولمَ صورةٌ لا ملفُّ المذكّرة؟** لأنّ `mudhakkirat/*.pdf` محجوبٌ عن
النشرِ في `render.yaml` (أصولُ الوزارةِ لا تُنزَّل من الموقعِ العامّ)،
وحارسٌ في `test-alsad.js` يمنع المنصّةَ من طلبِه وقتَ التشغيل. فالطريقُ
هو طريقُ صفحاتِ الكتابِ نفسُه (`tools/book-pages.js`): صورةُ الصفحةِ
عندنا، تُقرأ في خطوتَين بلا شبكةٍ ولا دقيقةِ Actions (§٥-ج).

⚖️ **وما يُصوَّر ما يُذكَر وحدَه**: صفحاتُ الحصصِ في
`school-mudhakkira-tawjih.js` وتتمّاتُها — لا الملفُّ كلُّه.

شغّلْها:  python3 tools/nb-pages.py            # يبني الناقصَ ويكتب السجلّ
          python3 tools/nb-pages.py --list     # يجرد ما يحتاجه ولا يبني
"""
import os, re, io, json, sys, argparse, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = {11: 'mudhakkirat/tawjih-g11-s1.pdf', 12: 'mudhakkirat/tawjih-g12-s1.pdf'}
OUT_DIR = os.path.join(ROOT, 'alsad/books/nb')
MANIFEST = os.path.join(ROOT, 'alsad/data/school-nb-pages.js')
# 📏 **والعرضُ بالبكسلِ لا بالـDPI** (قِيسَ ٢٠٢٦-٠٩-١٩): ورقةُ مذكّرةِ
# الثاني عشرَ مسحٌ ضوئيٌّ قياسُه ١٦٠٠×٢٢٦٣ نقطة، فـ١١٠ DPI تُخرِجُ صورةً
# ٤٩٠ ك.ب — أربعةَ أضعافِ صفحةِ الحادي عشر. **فالمقياسُ عرضٌ واحدٌ
# للجميع**: ١١٠٠ بكسلٍ تُقرأ على شاشةِ الفصلِ وتستوي الصفحتان ≈١٤٠ ك.ب.
WIDTH = 1100
QUALITY = 62


def needed():
    """{grade: [صفحات]} — من سجلِّ المذكّرةِ نفسِه لا من منطقٍ مُعاد"""
    src = open(os.path.join(ROOT, 'alsad/data/school-mudhakkira-tawjih.js'),
               encoding='utf-8').read()
    out = {}
    for m in re.finditer(r'"(\d+)-s1":\s*\[', src):
        pass
    # 🧭 والقراءةُ من الكائنِ لا من نافذةِ نصٍّ حولَه (§٣-٦-ب: الوسمُ يُقرأ
    #    من كائنِه) — فتُستخرَج السجلّاتُ بـnode ثمّ تُقرأ JSON.
    js = ('global.window={};require(%s);'
          'var T=window.FRSAN_MUDHAKKIRA_TAWJIH,o={};'
          'Object.keys(T.SESSIONS).forEach(function(k){var g=k.split("-")[0],s={};'
          '(o[g]=o[g]||[]);T.SESSIONS[k].forEach(function(h){'
          'for(var i=0;i<(h.pages||1);i++)s[h.page+i]=1});'
          'Object.keys(s).forEach(function(p){o[g].push(+p)})});'
          'Object.keys(o).forEach(function(g){o[g].sort(function(a,b){return a-b})});'
          'console.log(JSON.stringify(o));'
          ) % json.dumps(os.path.join(ROOT, 'alsad/data/school-mudhakkira-tawjih.js'))
    r = subprocess.run(['node', '-e', js], capture_output=True, text=True, cwd=ROOT)
    if r.returncode:
        raise SystemExit('تعذّرَ جردُ صفحاتِ المذكّرة:\n' + r.stderr)
    for g, ps in json.loads(r.stdout).items():
        out[int(g)] = ps
    return out


def build(want, force=False):
    import pymupdf
    os.makedirs(OUT_DIR, exist_ok=True)
    made, kept, miss = 0, 0, []
    for g in sorted(want):
        path = os.path.join(ROOT, SRC[g])
        if not os.path.exists(path):
            miss.append(SRC[g]); continue
        doc = pymupdf.open(path)
        for p in want[g]:
            f = os.path.join(OUT_DIR, 'tw%d-%d.jpg' % (g, p))
            if os.path.exists(f) and not force:
                kept += 1; continue
            if p < 1 or p > doc.page_count:
                continue
            pg = doc[p - 1]
            z = WIDTH / float(pg.rect.width or WIDTH)
            pix = pg.get_pixmap(matrix=pymupdf.Matrix(z, z))
            pix.save(f, jpg_quality=QUALITY)
            made += 1
        doc.close()
    return made, kept, miss


def emit(want):
    """سجلُّ المنصّة — ما وُجِدَت صورتُه فعلًا لا ما طُلِب"""
    have = {}
    for g in sorted(want):
        ps = [p for p in want[g]
              if os.path.exists(os.path.join(OUT_DIR, 'tw%d-%d.jpg' % (g, p)))]
        if ps:
            have[str(g)] = ps
    body = (
        '/* ⚙️ مولَّدٌ — `python3 tools/nb-pages.py`. ⛔ لا يُحرَّر بيد.\n'
        '   📒 صفحاتُ مذكّرةِ التوجيهِ صورًا، تُفتَح إلى جنبِ الدفترِ في\n'
        '   «الكتاب والدفتر» (أمرُ المالك ٢٠٢٦-٠٩-١٩) — والمسارُ:\n'
        '   alsad/books/nb/tw<صفّ>-<صفحة>.jpg */\n'
        '(function (w) {\n'
        '  w.FRSAN_NB_PAGES = {\n'
        '    dir: "alsad/books/nb/",\n'
        '    has: function (g, page) { var a = this.map[String(g)]; '
        'return !!(a && a.indexOf(+page) >= 0); },\n'
        '    file: function (g, page) { return this.has(g, page) '
        '? this.dir + "tw" + g + "-" + page + ".jpg" : ""; },\n'
        '    map: ' + json.dumps(have, ensure_ascii=False) + ',\n'
        '  };\n'
        '}(window));\n')
    open(MANIFEST, 'w', encoding='utf-8').write(body)
    return sum(len(v) for v in have.values())


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--list', action='store_true')
    ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    want = needed()
    if a.list:
        for g in sorted(want):
            print('الصفُّ %d: %d صفحة — %s' % (g, len(want[g]), SRC[g]))
        raise SystemExit(0)
    made, kept, miss = build(want, a.force)
    n = emit(want)
    print('صُوِّرَ %d · بقيَ %d · في السجلِّ %d' % (made, kept, n))
    for m in miss:
        print('⚠️ أصلٌ مفقود: %s — شغّلْ `node tools/moe/moe.js restore`' % m)
