#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
============================================================
   pdftool — طبقةُ الـPDF (pymupdf) لوحدة `moe`
============================================================
تعمل **محلّيًّا بالكامل**: لا ترفع شيئًا ولا تتّصل بشبكة.
والمشروعُ يستعمل `pymupdf` أصلًا (CLAUDE.md §٥-ج) فلا اعتماديّةَ جديدة.

الأوامر:
  probe  <pdf>                        تصنيفُ الكتاب: نصّيٌّ/مصوَّرٌ/مختلط
  text   <pdf> [--pages a-b]          استخراجُ النصِّ بكتلِه ومقاييسِ خطِّه
  render <pdf> --page N --out f.png [--dpi 300]
  images <pdf> --out DIR [--min 20000] استخراجُ الصورِ الكبيرة (رسومٌ وجداول)
  tables <pdf> [--pages a-b]          كشفُ الجداول (find_tables)
والخرْجُ JSON على stdout في كلِّها (إلّا render).
============================================================
"""
import sys, os, json, argparse

try:
    import pymupdf  # PyMuPDF >= 1.24
except ImportError:  # pragma: no cover
    try:
        import fitz as pymupdf
    except ImportError:
        print(json.dumps({"error": "pymupdf غير مثبَّت: python3 -m pip install pymupdf"}, ensure_ascii=False))
        sys.exit(3)


def emit(obj):
    """يكتب الجوابَ في مجرى الخرج الحقيقيِّ ولو حُوِّل `sys.stdout`."""
    out = getattr(sys, "__real_stdout__", None) or sys.__stdout__ or sys.stdout
    print(json.dumps(obj, ensure_ascii=False), file=out)


def parse_pages(spec, n):
    if not spec:
        return list(range(n))
    out = []
    for part in str(spec).split(','):
        part = part.strip()
        if '-' in part:
            a, b = part.split('-', 1)
            a = int(a) if a.strip() else 1
            b = int(b) if b.strip() else n
            out.extend(range(a - 1, min(b, n)))
        elif part:
            out.append(int(part) - 1)
    return [p for p in out if 0 <= p < n]


def arabic_ratio(txt):
    """نسبةُ الحروف العربيّة إلى الحروف كلِّها.
    وُجد في كتبٍ ممسوحةٍ طبقةُ نصٍّ **معطوبةُ الترميز** (cmap خرِب):
    عدَدُ الحروف كبيرٌ والنصُّ هراءٌ لاتينيّ. فلا يكفي عدُّ الحروف في
    التصنيف، بل تُقاس عربيّتُه — وإلّا ذهب الكتابُ بلا OCR وهو محتاجٌ إليه."""
    letters = [c for c in txt if c.isalpha()]
    if not letters:
        return 0.0
    ar = sum(1 for c in letters if '؀' <= c <= 'ۿ' or 'ݐ' <= c <= 'ݿ' or 'ﭐ' <= c <= '﻿')
    return ar / len(letters)


def cmd_probe(a):
    doc = pymupdf.open(a.pdf)
    pages = []
    for i in range(doc.page_count):
        p = doc[i]
        txt = p.get_text().strip()
        imgs = p.get_images(full=True)
        area = abs(p.rect.width * p.rect.height) or 1
        img_area = 0
        for im in imgs:
            try:
                for r in p.get_image_rects(im[0]):
                    img_area += abs(r.width * r.height)
            except Exception:
                pass
        pages.append({
            "n": i + 1,
            "chars": len(txt),
            "arabic": round(arabic_ratio(txt), 3),
            "images": len(imgs),
            "imageCover": round(min(1.0, img_area / area), 3),
            "width": round(p.rect.width, 1),
            "height": round(p.rect.height, 1),
        })
    thr = a.min_chars
    minar = a.min_arabic
    def good(p):
        return p["chars"] >= thr and p["arabic"] >= minar
    textual = sum(1 for p in pages if good(p))
    ratio = textual / max(1, len(pages))
    garbled = [p["n"] for p in pages if p["chars"] >= thr and p["arabic"] < minar]
    kind = "text" if ratio >= 0.9 else ("scanned" if ratio <= 0.1 else "mixed")
    if kind != "text" and len(garbled) > len(pages) * 0.5:
        kind = "garbled"   # طبقةُ نصٍّ موجودةٌ لكنّها معطوبةُ الترميز ⇐ تُتجاهَل ويُعمَل OCR
    toc = []
    try:
        for lvl, title, page in doc.get_toc():
            toc.append({"level": lvl, "title": title, "page": page})
    except Exception:
        pass
    out = {
        "file": os.path.abspath(a.pdf),
        "pages": doc.page_count,
        "kind": kind,
        "textPages": textual,
        "textRatio": round(ratio, 3),
        "garbledPages": garbled,
        "needsOcrPages": [p["n"] for p in pages if not good(p)],
        "meta": {k: v for k, v in (doc.metadata or {}).items() if v},
        "toc": toc,
        "perPage": pages,
        "encrypted": bool(doc.is_encrypted),
    }
    doc.close()
    emit(out)


def cmd_text(a):
    doc = pymupdf.open(a.pdf)
    pages = []
    for i in parse_pages(a.pages, doc.page_count):
        p = doc[i]
        d = p.get_text("dict")
        blocks = []
        for b in d.get("blocks", []):
            if b.get("type") != 0:
                continue
            lines = []
            sizes = []
            for ln in b.get("lines", []):
                s = "".join(sp.get("text", "") for sp in ln.get("spans", []))
                if s.strip():
                    lines.append(s)
                for sp in ln.get("spans", []):
                    if sp.get("text", "").strip():
                        sizes.append(round(sp.get("size", 0), 1))
            if not lines:
                continue
            blocks.append({
                "text": "\n".join(lines),
                "size": max(sizes) if sizes else 0,
                "bbox": [round(v, 1) for v in b.get("bbox", [0, 0, 0, 0])],
            })
        pages.append({"n": i + 1, "blocks": blocks, "raw": p.get_text()})
    doc.close()
    emit({"pages": pages})


def cmd_render(a):
    doc = pymupdf.open(a.pdf)
    idx = a.page - 1
    if idx < 0 or idx >= doc.page_count:
        emit({"error": "رقمُ صفحةٍ خارجَ المدى"})
        sys.exit(4)
    pm = doc[idx].get_pixmap(dpi=a.dpi)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    pm.save(a.out)
    doc.close()
    emit({"out": os.path.abspath(a.out), "width": pm.width, "height": pm.height, "dpi": a.dpi})


def cmd_images(a):
    doc = pymupdf.open(a.pdf)
    os.makedirs(a.out, exist_ok=True)
    saved = []
    seen = set()
    for i in parse_pages(a.pages, doc.page_count):
        p = doc[i]
        for k, im in enumerate(p.get_images(full=True)):
            xref = im[0]
            if xref in seen:
                continue
            seen.add(xref)
            try:
                info = doc.extract_image(xref)
            except Exception:
                continue
            if len(info.get("image", b"")) < a.min:
                continue
            name = "page-%03d-%d.%s" % (i + 1, k + 1, info.get("ext", "png"))
            path = os.path.join(a.out, name)
            with open(path, "wb") as f:
                f.write(info["image"])
            saved.append({"page": i + 1, "file": name, "bytes": len(info["image"]),
                          "width": info.get("width"), "height": info.get("height")})
    doc.close()
    emit({"images": saved})


def cmd_tables(a):
    doc = pymupdf.open(a.pdf)
    out = []
    for i in parse_pages(a.pages, doc.page_count):
        p = doc[i]
        try:
            tf = p.find_tables()
        except Exception:
            continue
        for t in getattr(tf, "tables", []):
            try:
                rows = t.extract()
            except Exception:
                continue
            rows = [["" if c is None else str(c).strip() for c in r] for r in rows]
            if len(rows) >= 2 and any(any(c for c in r) for r in rows):
                out.append({"page": i + 1, "rows": rows,
                            "bbox": [round(v, 1) for v in list(t.bbox)]})
    doc.close()
    emit({"tables": out})


def main():
    ap = argparse.ArgumentParser(prog="pdftool")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("probe"); p.add_argument("pdf"); p.add_argument("--min-chars", dest="min_chars", type=int, default=120); p.add_argument("--min-arabic", dest="min_arabic", type=float, default=0.3); p.set_defaults(fn=cmd_probe)
    p = sub.add_parser("text"); p.add_argument("pdf"); p.add_argument("--pages"); p.set_defaults(fn=cmd_text)
    p = sub.add_parser("render"); p.add_argument("pdf"); p.add_argument("--page", type=int, required=True); p.add_argument("--out", required=True); p.add_argument("--dpi", type=int, default=300); p.set_defaults(fn=cmd_render)
    p = sub.add_parser("images"); p.add_argument("pdf"); p.add_argument("--out", required=True); p.add_argument("--pages"); p.add_argument("--min", type=int, default=20000); p.set_defaults(fn=cmd_images)
    p = sub.add_parser("tables"); p.add_argument("pdf"); p.add_argument("--pages"); p.set_defaults(fn=cmd_tables)

    a = ap.parse_args()
    # ⚠️ مكتبةُ pymupdf تطبع نصائحَ على **مجرى الخرج نفسِه** الذي نكتب فيه
    # الـJSON («Consider using the pymupdf_layout package…» عند find_tables)،
    # فيفسد الجوابُ ويسقط تحليلُه عند نود. فيُحوَّل مجرى الطباعة العامُّ إلى
    # مجرى الخطأ، ويبقى الخرجُ الأصليُّ للـJSON وحدَه.
    real_stdout, sys.stdout = sys.stdout, sys.stderr
    try:
        a.fn(a)
    finally:
        sys.stdout = real_stdout


if __name__ == "__main__":
    main()
