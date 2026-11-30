#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
============================================================
   بناءُ ملفّاتِ الاختبار — كتابٌ نصّيٌّ وآخرُ مصوَّر
============================================================
لا نختبر على كتبٍ من موقع الوزارة (لا نملك نشرَها، ولا شبكةَ إليها في
بيئة البناء)، فتُصنَع ملفّاتٌ تحمل ما يُختبَر عمليًّا:

  • ترويسةٌ وتذييلٌ متكرّران، وأرقامُ صفحات.
  • وحداتٌ ودروسٌ وتمارينُ بصيغِ الكتب المدرسيّة.
  • تشكيلٌ كاملٌ، وهمزاتٌ، وألفٌ مقصورة، وتاءٌ مربوطة.
  • بيتُ شعرٍ بصدرٍ وعجز.
  • جدولٌ.
  • أسطرٌ مكسورةٌ تُختبَر بها إعادةُ بناء الفقرات.

ملحوظةٌ في الكتابة: `insert_text` في pymupdf يعكس النصَّ العربيَّ عند
الرسم، فنُدخِله معكوسًا ليخرج من `get_text` بترتيبه المنطقيِّ الصحيح.
والملفُّ «المصوَّر» يُبنى برسمِ صفحات النصّيِّ صورًا — فيصير كتابًا بلا
طبقةِ نصٍّ، وهو ما يستدعي الـOCR.
============================================================
"""
import sys, os
import pymupdf

FONT = None
for cand in ("/usr/share/fonts/truetype/freefont/FreeSerif.ttf",
             "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
             "/usr/share/fonts/truetype/noto/NotoNaskhArabic-Regular.ttf"):
    if os.path.exists(cand):
        FONT = cand
        break

HEADER = "وزارة التربية — دولة الكويت"
FOOTER_BASE = "اللغة العربية — الصف الحادي عشر"

PAGES = [
    ["الوحدة الأولى: المعرفةُ والنكرة",
     "تمهيدٌ للوحدةِ يذكرُ فيه الكتابُ أنَّ الاسمَ ينقسمُ إلى معرفةٍ",
     "ونكرةٍ، وأنَّ المعرفةَ ما دلَّ على معيَّنٍ، والنكرةَ ما دلَّ على",
     "شائعٍ في جنسِه."],
    ["الدرس الأول: المفعولُ به",
     "المفعولُ به اسمٌ منصوبٌ يقعُ عليه فعلُ الفاعلِ، نحوُ: قرأَ الطالبُ",
     "الدرسَ؛ فالدرسُ مفعولٌ به منصوبٌ وعلامةُ نصبِه الفتحةُ الظاهرةُ.",
     "وقد يتقدَّمُ المفعولُ به على فاعلِه إذا أُمِنَ اللبسُ.",
     "أهداف الدرس",
     "أن يميّزَ الطالبُ المفعولَ به من غيرِه، وأن يعربَه إعرابًا صحيحًا."],
    ["تمرينات",
     "أعربْ ما تحته خطٌّ في الجملِ الآتيةِ، ثمَّ بيّنْ نوعَ المفعولِ به:",
     "١ - كتبَ المعلّمُ الملاحظةَ.",
     "٢ - شكرَ الناسُ المحسنينَ."],
    ["الدرس الثاني: الحالُ",
     "الحالُ وصفٌ فضلةٌ يبيّنُ هيئةَ صاحبِه، نحوُ: جاءَ زيدٌ ضاحكًا.",
     "قِفا نَبكِ مِن ذِكرى حَبيبٍ ومَنزِلِ    بِسِقطِ اللِّوى بَينَ الدَّخولِ فَحَومَلِ",
     "وهذا البيتُ مطلعُ معلَّقةِ امرئِ القيسِ، وفيه شاهدٌ نحويٌّ."],
    ["الوحدة الثانية: الأساليبُ",
     "تشتملُ هذه الوحدةُ على أساليبِ الاستفهامِ والنداءِ والتعجُّبِ،",
     "وتُختَمُ بتدريباتٍ تطبيقيّةٍ متدرّجةٍ."],
    ["الدرس الأول: أسلوبُ النداء",
     "النداءُ طلبُ الإقبالِ بحرفٍ نائبٍ منابَ أدعو، وأدواتُه: يا، أيا،",
     "هيا، أي، الهمزةُ.",
     "فائدة",
     "تُحذَفُ ياءُ النداءِ كثيرًا مع لفظِ الجلالةِ فيقالُ: اللهمَّ."],
]


def make_text_pdf(out):
    doc = pymupdf.open()
    for i, lines in enumerate(PAGES, start=1):
        page = doc.new_page(width=420, height=595)
        page.insert_font(fontname="F", fontfile=FONT)
        y = 40
        page.insert_text((60, y), HEADER[::-1], fontname="F", fontsize=9)
        y += 30
        for k, line in enumerate(lines):
            size = 15 if k == 0 else (12.5 if line in ("أهداف الدرس", "تمرينات", "فائدة") else 10)
            page.insert_text((50, y), line[::-1], fontname="F", fontsize=size)
            y += size + 8
        page.insert_text((60, 560), FOOTER_BASE[::-1], fontname="F", fontsize=8)
        page.insert_text((360, 578), str(i), fontname="F", fontsize=8)
    doc.save(out)
    doc.close()


def make_scanned_pdf(src, out, dpi=200):
    src_doc = pymupdf.open(src)
    doc = pymupdf.open()
    for p in src_doc:
        pix = p.get_pixmap(dpi=dpi)
        page = doc.new_page(width=p.rect.width, height=p.rect.height)
        page.insert_image(page.rect, pixmap=pix)
    doc.save(out)
    doc.close()
    src_doc.close()


if __name__ == "__main__":
    out_dir = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
    os.makedirs(out_dir, exist_ok=True)
    if not FONT:
        print("NOFONT")
        sys.exit(9)
    t = os.path.join(out_dir, "fixture-text.pdf")
    s = os.path.join(out_dir, "fixture-scanned.pdf")
    make_text_pdf(t)
    make_scanned_pdf(t, s)
    print(t)
    print(s)
