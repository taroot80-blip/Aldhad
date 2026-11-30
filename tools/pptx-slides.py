#!/usr/bin/env python3
"""شرائحُ ملفِّ بوربوينت صورًا للعرض — alsad/decks/<id>/sNN.jpg

    python3 tools/pptx-slides.py <file.pptx> <id>

لا يرسم الشريحةَ من جديد: يأخذ الصورةَ التي تملأ كلَّ شريحةٍ بترتيبِ
العرض (presentation.xml ← rels)، فيقف إن وجدَ شريحةً ليست صورةً واحدة.
"""
import os, re, sys, zipfile
import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAX_W, QUALITY = 1600, 80


def slide_images(z):
    pres = z.read('ppt/presentation.xml').decode('utf8')
    rels = z.read('ppt/_rels/presentation.xml.rels').decode('utf8')
    rmap = dict(re.findall(r'Id="(rId\d+)"[^>]*Target="(slides/slide\d+\.xml)"', rels))
    rmap.update({a: b for b, a in re.findall(r'Target="(slides/slide\d+\.xml)"[^>]*Id="(rId\d+)"', rels)})
    out = []
    for rid in re.findall(r'<p:sldId [^>]*r:id="(rId\d+)"', pres):
        sp = rmap[rid]
        srels = z.read('ppt/slides/_rels/' + os.path.basename(sp) + '.rels').decode('utf8')
        media = re.findall(r'Target="\.\./media/([^"]+)"', srels)
        if len(media) != 1:
            sys.exit('✗ %s فيها %d صورة — الأداةُ لشرائحَ كلٌّ منها صورةٌ واحدة' % (sp, len(media)))
        out.append('ppt/media/' + media[0])
    return out


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src, did = sys.argv[1], sys.argv[2]
    if not re.fullmatch(r'[a-z0-9-]+', did):
        sys.exit('✗ المعرّفُ حروفٌ لاتينيّةٌ صغيرةٌ وأرقامٌ وشرطة')
    dst = os.path.join(ROOT, 'alsad', 'decks', did)
    os.makedirs(dst, exist_ok=True)
    for f in os.listdir(dst):
        if f.endswith('.jpg'):
            os.remove(os.path.join(dst, f))
    total = 0
    with zipfile.ZipFile(src) as z:
        imgs = slide_images(z)
        for i, m in enumerate(imgs, 1):
            pix = pymupdf.Pixmap(z.read(m))
            if pix.alpha:
                pix = pymupdf.Pixmap(pix, 0)
            if pix.width > MAX_W:
                pix = pymupdf.Pixmap(pix, MAX_W, round(pix.height * MAX_W / pix.width))
            p = os.path.join(dst, 's%02d.jpg' % i)
            pix.save(p, jpg_quality=QUALITY)
            total += os.path.getsize(p)
    print('✓ %d شريحةً ← alsad/decks/%s/ (%d ك.ب)' % (len(imgs), did, total // 1024))


if __name__ == '__main__':
    main()
