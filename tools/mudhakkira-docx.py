# -*- coding: utf-8 -*-
"""
بانيةُ مذكّرةِ الطالب — Word (.docx) من بياناتِ خطّةِ التوزيع
=============================================================
أمرُ المالك ٢٠٢٦-٠٩-١٢: المخرجُ **Word للتحرير**، والمذكّرةُ مرآةٌ
لخطّةِ المنهج: لكلِّ درسٍ صفحتُه، وللمسحِ والتعبيرِ والخارجيِّ
والاختبارِ صفحاتُها الخاصّة، وبنيتُها بنيةُ ورقةِ التوجيه.

شغّلْها:  python3 tools/mudhakkira-docx.py <json> <out.docx> [--weeks 1-3]
"""
import sys, json, argparse
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.section import WD_SECTION
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

AR = '٠١٢٣٤٥٦٧٨٩'
# ⚖️ **نسختان من مادّةٍ واحدة** (أمرُ المالك ٢٠٢٦-٠٩-١٢: «ضعْ مذكّرةً
#    محلولةً ومذكّرةً غيرَ محلولة»): لا تُبنى مادّتانِ فتختلفا، بل تُبنى
#    المادّةُ مرّةً ويُبدَّل **إظهارُ الجواب** وحدَه — فسؤالُ الطالبِ
#    وسؤالُ المعلّمِ واحدٌ بنصِّه ورقمِه وموضعِه أبدًا.
SOLVED = False

def ar(n):
    return ''.join(AR[int(c)] if c.isdigit() else c for c in str(n))

GRADE_NAME = {10: 'الصف العاشر (الأول الثانوي)', 11: 'الصف الحادي عشر (الثاني الثانوي)',
              12: 'الصف الثاني عشر (الثالث الثانوي)'}
SEM_NAME = {'s1': 'الفصل الدراسي الأول', 's2': 'الفصل الدراسي الثاني'}
FONT = 'Simplified Arabic'

# ── أدواتُ RTL ─────────────────────────────────────────────
def rtl_par(p):
    pPr = p._p.get_or_add_pPr()
    bidi = OxmlElement('w:bidi'); bidi.set(qn('w:val'), '1')
    pPr.append(bidi)
    return p

def set_run(r, size=14, bold=False, color=None, font=FONT):
    r.font.name = font
    r.font.size = Pt(size)
    r.bold = bold
    if color: r.font.color.rgb = RGBColor(*color)
    rPr = r._element.get_or_add_rPr()
    rf = rPr.find(qn('w:rFonts'))
    if rf is None:
        rf = OxmlElement('w:rFonts'); rPr.append(rf)
    for a in ('w:ascii', 'w:hAnsi', 'w:cs', 'w:eastAsia'):
        rf.set(qn(a), font)
    sz = OxmlElement('w:szCs'); sz.set(qn('w:val'), str(int(size * 2))); rPr.append(sz)
    if bold:
        b = OxmlElement('w:bCs'); b.set(qn('w:val'), '1'); rPr.append(b)
    lang = OxmlElement('w:lang'); lang.set(qn('w:bidi'), 'ar-KW'); rPr.append(lang)
    rtl = OxmlElement('w:rtl'); rtl.set(qn('w:val'), '1'); rPr.append(rtl)
    return r

def para(doc, text='', size=14, bold=False, align='right', space_after=4,
         color=None, indent=0, style=None):
    p = doc.add_paragraph(style=style)
    rtl_par(p)
    p.alignment = {'right': WD_ALIGN_PARAGRAPH.RIGHT, 'center': WD_ALIGN_PARAGRAPH.CENTER,
                   'just': WD_ALIGN_PARAGRAPH.JUSTIFY, 'left': WD_ALIGN_PARAGRAPH.LEFT}[align]
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.space_before = Pt(0)
    if indent: p.paragraph_format.right_indent = Cm(indent)
    if text:
        set_run(p.add_run(text), size, bold, color)
    return p

def shade(cell, hexcolor):
    tcPr = cell._tc.get_or_add_tcPr()
    sh = OxmlElement('w:shd'); sh.set(qn('w:val'), 'clear'); sh.set(qn('w:fill'), hexcolor)
    tcPr.append(sh)

def rtl_table(t):
    tblPr = t._tbl.tblPr
    bidi = OxmlElement('w:bidiVisual'); tblPr.append(bidi)
    return t

def cell_text(cell, text, size=12, bold=False, align='right', color=None):
    cell.text = ''
    p = cell.paragraphs[0]; rtl_par(p)
    p.alignment = {'right': WD_ALIGN_PARAGRAPH.RIGHT, 'center': WD_ALIGN_PARAGRAPH.CENTER}[align]
    p.paragraph_format.space_after = Pt(1)
    set_run(p.add_run(text), size, bold, color)

def lines(doc, n=2, size=14):
    """أسطرُ إجابةٍ منقّطة — مساحةُ عملِ الطالب"""
    for _ in range(n):
        p = para(doc, '.' * 78, size=size, color=(0x99, 0x99, 0x99), space_after=2)

def pagebreak(doc):
    p = doc.add_paragraph(); p.add_run().add_break(WD_BREAK.PAGE)

# ── الغلاف ─────────────────────────────────────────────────
def cover(doc, g, sem, year):
    for _ in range(3): para(doc, '', 12)
    para(doc, 'دولة الكويت', 18, True, 'center', 2)
    para(doc, 'وزارة التربية', 18, True, 'center', 2)
    para(doc, 'التوجيه الفنّيّ للغة العربية', 16, True, 'center', 18)
    para(doc, '', 12)
    para(doc, 'مُذكِّرةُ المعلّم' if SOLVED else 'مُذكِّرةُ الطالب', 34, True, 'center', 6,
         (0x99, 0x1B, 0x1B) if SOLVED else (0x1F, 0x3A, 0x6E))
    para(doc, 'في مادّة اللغة العربية', 20, True, 'center', 20)
    para(doc, GRADE_NAME[g], 20, True, 'center', 4)
    para(doc, SEM_NAME[sem], 18, True, 'center', 4)
    para(doc, 'العام الدراسيّ ' + ar(year.replace('-', ' / ')) + 'م', 16, False, 'center', 26)
    t = doc.add_table(rows=4, cols=2); t.style = 'Table Grid'; rtl_table(t)
    rows = [('المنطقة التعليمية', ''), ('المدرسة', ''), ('اسم الطالب', ''), ('الصف والشعبة', '')]
    for i, (k, v) in enumerate(rows):
        cell_text(t.rows[i].cells[0], k, 13, True); shade(t.rows[i].cells[0], 'EAF0FA')
        cell_text(t.rows[i].cells[1], v, 13)
    para(doc, '', 12)
    if SOLVED:
        para(doc, '⚠️ نسخةُ المعلّم — محلولة. لا تُسلَّم للطالب.', 15, True, 'center', 14, (0x99, 0x1B, 0x1B))
    para(doc, 'مبنيّةٌ على خطّة توزيع المنهج الرسميّة — درسًا درسًا وأسبوعًا أسبوعًا.', 12, False, 'center', 2, (0x55, 0x55, 0x55))
    para(doc, 'وأسئلتُها من أوراق التوجيه الفنّيّ ومن بنوك أسئلة الوزارة، ومع كلِّ سؤالٍ موضعُه.', 12, False, 'center', 2, (0x55, 0x55, 0x55))
    pagebreak(doc)

# ── بنيةُ ورقةِ التوجيه (شرطُ المذكّرة) ──────────────────────
SPEC = [('أولًا', 'الفهم والاستيعاب والثروة اللغوية والحفظ', 21),
        ('ثانيًا', 'فنون البلاغة', 8),
        ('ثالثًا', 'النحو والصرف', 10),
        ('رابعًا', 'التلخيص', 5),
        ('خامسًا', 'التعبير', 12)]

def spec_page(doc, g):
    para(doc, 'مواصفةُ ورقةِ الامتحان', 20, True, 'center', 10, (0x1F, 0x3A, 0x6E))
    para(doc, 'كما وردت في ورقة التوجيه الفنّيّ للفترة الدراسية الأولى ٢٠٢٥/٢٠٢٦ — وعليها بُنيت هذه المذكّرة.',
         12, False, 'center', 12, (0x55, 0x55, 0x55))
    t = doc.add_table(rows=1 + len(SPEC) + 1, cols=3); t.style = 'Table Grid'; rtl_table(t)
    for j, h in enumerate(['الباب', 'المهارة', 'الدرجة']):
        cell_text(t.rows[0].cells[j], h, 13, True, 'center'); shade(t.rows[0].cells[j], 'D9E2F3')
    for i, (n, name, m) in enumerate(SPEC, start=1):
        cell_text(t.rows[i].cells[0], n, 13, True, 'center')
        cell_text(t.rows[i].cells[1], name, 13)
        cell_text(t.rows[i].cells[2], ar(m), 13, True, 'center')
    last = t.rows[len(SPEC) + 1]
    cell_text(last.cells[0], 'المجموع', 13, True, 'center'); shade(last.cells[0], 'F2F2F2')
    cell_text(last.cells[1], '', 13); shade(last.cells[1], 'F2F2F2')
    cell_text(last.cells[2], ar(sum(m for _, _, m in SPEC)), 13, True, 'center'); shade(last.cells[2], 'F2F2F2')
    para(doc, '', 10)
    para(doc, 'معاييرُ تقديرِ التلخيص (٥ درجات)', 15, True, 'right', 4, (0x1F, 0x3A, 0x6E))
    for s in ['استيفاء الفكر (٣ درجات)', 'التزام القدر المطلوب (درجة واحدة)',
              'التخلّص من أسلوب الكاتب (درجة واحدة)']:
        para(doc, '• ' + s, 13, False, 'right', 2, indent=0.6)
    para(doc, 'ملحوظة: يُحسَم عن كلّ خطأ (نحوًا أو هجاءً أو ترقيمًا) ربعُ درجة بما لا يزيد عن درجة واحدة، دون احتساب الخطأ المكرَّر في المهارة الواحدة.',
         11, False, 'just', 8, (0x55, 0x55, 0x55), indent=0.6)
    para(doc, 'معاييرُ تقديرِ التعبير (١٢ درجة)', 15, True, 'right', 4, (0x1F, 0x3A, 0x6E))
    for s in ['الأسس الفنية للفنّ المختار (٣ درجات)', 'استيفاء الفكر ووضوحها وترابطها (٦ درجات)',
              'فصاحة التعبير وجودة الأسلوب (٣ درجات)']:
        para(doc, '• ' + s, 13, False, 'right', 2, indent=0.6)
    para(doc, 'ملحوظة: يُحسَم عن كلّ خطأ (نحوًا أو هجاءً أو ترقيمًا) ربعُ درجة بما لا يزيد على درجتين، دون احتساب الخطأ المكرَّر في المهارة الواحدة.',
         11, False, 'just', 4, (0x55, 0x55, 0x55), indent=0.6)
    para(doc, 'المصدر: نموذج إجابة امتحان الفترة الدراسية الأولى — التوجيه الفنّيّ العامّ للغة العربية، وزارة التربية.',
         10, False, 'right', 2, (0x77, 0x77, 0x77))
    pagebreak(doc)

# ── الفهرس ─────────────────────────────────────────────────
def index_page(doc, data):
    para(doc, 'فهرسُ المذكّرة', 20, True, 'center', 10, (0x1F, 0x3A, 0x6E))
    t = doc.add_table(rows=1, cols=5); t.style = 'Table Grid'; rtl_table(t)
    for j, h in enumerate(['الأسبوع', 'التاريخ', '#', 'الدرس', 'المجال']):
        cell_text(t.rows[0].cells[j], h, 12, True, 'center'); shade(t.rows[0].cells[j], 'D9E2F3')
    for w in data['weeks']:
        for i, L in enumerate(w['lessons']):
            row = t.add_row()
            cell_text(row.cells[0], ar(w['id']) if i == 0 else '', 11, True, 'center')
            cell_text(row.cells[1], (ar(w['from'][5:].replace('-', '/')) + ' → ' + ar(w['to'][5:].replace('-', '/'))) if i == 0 else '', 10, False, 'center')
            cell_text(row.cells[2], ar(L.get('no') or 0), 11, True, 'center')
            cell_text(row.cells[3], L['name'], 11)
            cell_text(row.cells[4], L['majalName'], 10, False, 'center')
    pagebreak(doc)

# ── صفحةُ درس ──────────────────────────────────────────────
SPECIAL = {
    'mash':     ('🔍 المسح التشخيصيّ', 'ورقةُ مسحٍ لمهارات ما سبق — يُجريها المعلّم ويُفرِّغ نتائجها.'),
    'ikhtibar': ('📝 الاختبار القصير', 'يُبنى على ما سبق من دروسِ الفترة، وعلى مواصفةِ ورقةِ التوجيه.'),
    'ta3beer':  ('✍️ التعبير الكتابيّ', 'يُكتَب في حدود العدد المطلوب مراعيًا الأسسَ الفنيةَ للفنّ المختار.'),
    'kharji':   ('📋 التقويم الخارجيّ', 'نصٌّ من خارج المقرَّر وأسئلتُه — لقياس المهارة لا حفظِ النصّ.'),
    'shafahi':  ('🗣️ التعبير الشفهيّ', 'يُقوَّم بالأداء أمام الصفّ وفق استمارة المهارة.'),
    'ta3meeq':  ('🎯 تعميق المهارات', 'تدريبٌ إضافيٌّ على ما ظهر فيه تعثُّر.'),
}

def lesson_head(doc, w, L):
    """رأسُ الدرس: الموضوعُ والتناولُ — والتاريخانِ فراغانِ يملؤهما المعلّمُ بيده
       (أمرُ المالك ٢٠٢٦-٠٩-١٢: «في رأسِ كلِّ درسٍ اكتبِ الموضوعَ والتناولَ،
        وأنا يدويًّا أكتبُ التاريخَ الهجريَّ والميلاديّ»)."""
    # 🔑 **رقمُ الدرسِ في المذكّرةِ مطبوعٌ على صفحتِه** — وبه تعزو المنصّةُ
    #    في الشرائح: «المذكّرة: الدرس ٧ · س ٣». ولم يُتَّخذْ رقمُ **الصفحةِ**
    #    عزوًا لأنّ درسًا قد يفيض على صفحتَين فيختلُّ العزوُ كلُّه، أمّا
    #    رقمُ الدرسِ فثابتٌ لا تُزحزحه طباعةٌ ولا تحرير.
    para(doc, '📒 مذكّرةُ الطالب — الدرس ' + ar(L.get('no') or 0) +
              ((' من ' + ar(L['of'])) if L.get('of') else ''),
         11, True, 'left', 3, (0x77, 0x77, 0x77))
    t = doc.add_table(rows=4, cols=4); t.style = 'Table Grid'; rtl_table(t)
    R = t.rows
    def lbl(c, txt):
        cell_text(c, txt, 11, True, 'center'); shade(c, 'D9E2F3')
    # ١) الأسبوع · المجال
    lbl(R[0].cells[0], 'الأسبوع')
    cell_text(R[0].cells[1], ar(w['id']) + '  (' + ar(w['from'][5:].replace('-', '/')) +
              ' → ' + ar(w['to'][5:].replace('-', '/')) + ')', 11, False, 'center')
    lbl(R[0].cells[2], 'المجال')
    cell_text(R[0].cells[3], L['majalName'], 11, False, 'center')
    # ٢) الموضوع · الحصص
    lbl(R[1].cells[0], 'الموضوع')
    cell_text(R[1].cells[1], L['name'], 12, True)
    lbl(R[1].cells[2], 'عدد الحصص')
    cell_text(R[1].cells[3], ('حصة واحدة' if L['hisas'] == 1 else ar(L['hisas']) + ' حصص'), 11, False, 'center')
    # ٣) التناول — يمتدُّ على ثلاثِ خانات
    lbl(R[2].cells[0], 'التناول')
    m = R[2].cells[1].merge(R[2].cells[3])
    cell_text(m, ' • '.join(L['plan']) if L['plan'] else '', 11)
    # ٤) التاريخان — فراغانِ يُملآن بخطِّ اليد
    lbl(R[3].cells[0], 'التاريخ الهجريّ')
    cell_text(R[3].cells[1], '', 11)
    lbl(R[3].cells[2], 'التاريخ الميلاديّ')
    cell_text(R[3].cells[3], '', 11)
    para(doc, '', 5)
    para(doc, L['name'], 19, True, 'right', 6, (0x1F, 0x3A, 0x6E))

def plan_box(doc, L):
    """⛔ سقطَ صندوقُ «ما نصَّت عليه الخطّة» — صار **التناولَ** في الرأس،
       فلا يُكرَّر النصُّ مرّتَين في صفحةٍ واحدة."""
    return

# ⚖️ **الخلطُ والترتيبُ في `tools/mudhakkira-data.js`** لا ههنا: كانا
#    في هذه البانية، فكانت المنصّةُ لو قرأت الأسئلةَ من مكانٍ آخرَ
#    انحرفَ «س ٣» على الشاشةِ عن «٣» في يدِ الطالب. فصارا في البيانات،
#    تقرؤهما البانيةُ والمنصّةُ معًا — مصفوفةٌ واحدةٌ لا مصفوفتان.

LETTERS = ['أ', 'ب', 'ج', 'د']
GREEN, GREY = (0x1E, 0x7A, 0x3C), (0x77, 0x77, 0x77)

def mcq(doc, i, q):
    para(doc, ar(i) + ') ' + q['q'], 13, True, 'just', 3)
    allo = [o for o in (q.get('opts') or []) if o]
    if allo:
        a = q.get('a')
        t = doc.add_table(rows=(len(allo) + 1) // 2, cols=2); t.style = 'Table Grid'; rtl_table(t)
        for k, o in enumerate(allo):
            right = SOLVED and a and o == a
            cell_text(t.rows[k // 2].cells[k % 2],
                      ('✔ ' if right else '') + '( ' + LETTERS[k] + ' ) ' + o, 12,
                      bold=bool(right), color=(GREEN if right else None))
            if right: shade(t.rows[k // 2].cells[k % 2], 'E3F2E8')
        para(doc, '', 3)
        if SOLVED and a:
            j = allo.index(a) if a in allo else -1
            para(doc, 'الإجابة: ( ' + (LETTERS[j] if j >= 0 else '—') + ' )  ' + a,
                 12, True, 'right', 4, GREEN, indent=0.4)
    if q.get('src'):
        para(doc, '⚑ ' + q['src'], 9, False, 'right', 5, (0x88, 0x88, 0x88), indent=0.4)

def essay(doc, i, q, answer_lines=3):
    para(doc, ar(i) + ') ' + q['q'].replace('\\n', ' — '), 13, True, 'just', 4)
    a = (q.get('a') or '').strip()
    if SOLVED:
        if a:
            para(doc, 'الإجابة: ' + a.replace('\\n', ' — '), 12, False, 'just', 4, GREEN, indent=0.4)
        else:
            # ⛔ ولا يُؤلَّف جوابٌ من عندنا (§٣-٦-ب): ما لا نموذجَ له يُقال فيه ذلك
            para(doc, 'لا نموذجَ إجابةٍ رسميٌّ لهذا السؤال — يُقدِّره المعلّم.',
                 11, False, 'right', 4, GREY, indent=0.4)
            lines(doc, 2)
    else:
        lines(doc, answer_lines)
    if q.get('src'):
        para(doc, '⚑ ' + q['src'], 9, False, 'right', 6, (0x88, 0x88, 0x88), indent=0.4)

def lesson_page(doc, w, L):
    lesson_head(doc, w, L)
    if L['kind'] != 'dars':
        title, hint = SPECIAL.get(L['kind'], ('', ''))
        para(doc, title, 15, True, 'right', 4, (0xB4, 0x53, 0x09))
        para(doc, hint, 12, False, 'just', 8, (0x55, 0x55, 0x55))
        plan_box(doc, L)
        para(doc, 'المطلوب:', 13, True, 'right', 4)
        lines(doc, 14 if L['kind'] in ('ta3beer', 'ikhtibar') else 8)
        pagebreak(doc); return
    plan_box(doc, L)
    # 🔑 الترتيبُ والترقيمُ من البيانات — هما عينُ ما تعزو إليه المنصّة
    qs = L.get('qs') or []
    n = 1
    for part, title in (('mawdoo3i', 'أوّلًا — أسئلةٌ موضوعيّة'),
                        ('maqali',   'ثانيًا — أسئلةٌ مقاليّة')):
        sect = [q for q in qs if q.get('part') == part]
        if not sect: continue
        para(doc, title, 15, True, 'right', 5, (0x1F, 0x3A, 0x6E))
        for q in sect:
            n = q.get('n') or n
            (mcq if q.get('k') == 'm' else essay)(doc, n, q)
            n += 1
    if n == 1:
        para(doc, 'تدريبُ هذا الدرسِ من كتابِ المقرَّر — يُحدِّده المعلّم.', 12, False, 'right', 6, (0x77, 0x77, 0x77))
        lines(doc, 10)
    pagebreak(doc)

# ── نموذجُ امتحانٍ على بنيةِ ورقةِ التوجيه ─────────────────
def exam_model(doc, data):
    """⚖️ **آخرُ المذكّرة**: نموذجُ امتحانٍ يُمرِّن الطالبَ على **شكلِ
       الورقةِ الرسميّةِ** لا على مادّتِها وحدَها — أبوابُها الخمسةُ
       بترتيبها وأوزانِها، وأسئلتُه ممّا مرَّ به في الفصل.
       ⛔ ولا سؤالَ من عندنا: يُختار من أسئلةِ الدروسِ نفسِها بعزوِها."""
    pool = {'fahm': [], 'balagha': [], 'nahw': [], 'tharwa': []}
    # ⚖️ يُنتقى من `qs` وحدَها — فبدائلُها مخلوطةٌ كما طُبعت في الدرس،
    #    ولا يعود الصوابُ (أ) في نموذجِ الامتحان وقد خُلِط في صفحتِه.
    for w in data['weeks']:
        for L in w['lessons']:
            byq = {}
            for q in L.get('qs', []): byq.setdefault(q['q'], q)
            for q in L.get('ex', []):
                t, m = q.get('topic'), byq.get(q['q'])
                if t in pool and m: pool[t].append(m)
            for q in L.get('sol', []):
                m = byq.get(q['q'])
                if m: pool['nahw'].append(m)
    para(doc, 'نموذجُ امتحانٍ على بنيةِ ورقةِ التوجيه', 20, True, 'center', 6, (0x1F, 0x3A, 0x6E))
    para(doc, 'أبوابُه وأوزانُه كورقةِ الفترةِ الدراسيّةِ الأولى — وأسئلتُه ممّا مرَّ بك في هذه المذكّرة.',
         12, False, 'center', 4, (0x55, 0x55, 0x55))
    para(doc, 'الزمن: ثلاث ساعات وربع  ·  الدرجة الكلّيّة: ٥٦', 12, True, 'center', 12)
    n = 1
    plan = [('أولًا', 'الفهم والاستيعاب والثروة اللغوية والحفظ', 21, ['fahm', 'tharwa'], 6),
            ('ثانيًا', 'فنون البلاغة', 8, ['balagha'], 4),
            ('ثالثًا', 'النحو والصرف', 10, ['nahw'], 5)]
    for sec, name, marks, keys, want in plan:
        para(doc, sec + ' — ' + name + '   ( ' + ar(marks) + ' درجة )', 15, True, 'right', 5, (0x1F, 0x3A, 0x6E))
        picked, seen = [], set()
        for k in keys:
            for q in pool.get(k, []):
                if len(picked) >= want: break
                key = q.get('q', '')[:40]
                if key in seen: continue
                seen.add(key); picked.append(q)
        if not picked:
            para(doc, 'يختار المعلّمُ أسئلةَ هذا الباب من دروسِ الفصل.', 12, False, 'right', 6, (0x77, 0x77, 0x77))
            continue
        for q in picked:
            (mcq if q.get('k') == 'm' else essay)(doc, n, q)
            n += 1
    para(doc, 'رابعًا — التلخيص   ( ٥ درجات )', 15, True, 'right', 5, (0x1F, 0x3A, 0x6E))
    para(doc, 'لخِّصِ النصَّ الذي يُمليه عليك معلّمُك في حدود الثلث، مراعيًا الأسسَ الفنيةَ للتلخيص.',
         13, True, 'just', 5)
    lines(doc, 10)
    pagebreak(doc)
    para(doc, 'خامسًا — التعبير   ( ١٢ درجة )', 15, True, 'right', 5, (0x1F, 0x3A, 0x6E))
    para(doc, 'اكتب في واحدٍ من الموضوعين اللذين يحدِّدهما معلّمُك في حدود العدد المطلوب من الأسطر، '
              'مراعيًا الأسسَ الفنيةَ للفنِّ المختار، واستيفاءَ الفكرِ وتسلسلَها، وسلامةَ اللغة، '
              'وجودةَ الأسلوب، وعلاماتِ الترقيم.', 13, True, 'just', 6)
    para(doc, 'الموضوع المختار: ( ……………………………………… )', 12, False, 'right', 6)
    lines(doc, 22)
    pagebreak(doc)

def number_lessons(ws):
    """🔑 ترقيمُ الدروسِ ترقيمًا واحدًا في المذكّرةِ كلِّها — وهو **عينُ**
       الترقيمِ الذي تحقنه `mudhakkira-data.js --emit` في بياناتِ المنصّة،
       فعزوُ الشاشةِ يطابق ما في يدِ الطالب."""
    all_l = [L for w in ws for L in w['lessons']]
    for i, L in enumerate(all_l, start=1):
        L['no'], L['of'] = i, len(all_l)
    return all_l

# ── البناء ─────────────────────────────────────────────────
def build(data, out, weeks=None):
    doc = Document()
    s = doc.sections[0]
    s.page_width, s.page_height = Cm(21.0), Cm(29.7)
    s.top_margin = s.bottom_margin = Cm(1.8)
    s.left_margin = s.right_margin = Cm(1.9)
    sectPr = s._sectPr
    bidi = OxmlElement('w:bidi'); bidi.set(qn('w:val'), '1'); sectPr.append(bidi)
    st = doc.styles['Normal']; st.font.name = FONT; st.font.size = Pt(14)

    g, sem, year = data['grade'], data['sem'], data['year']['id'] if isinstance(data['year'], dict) else str(data['year'])
    cover(doc, g, sem, year)
    spec_page(doc, g)
    ws = data['weeks'] if not weeks else [w for w in data['weeks'] if w['id'] in weeks]
    number_lessons(ws)
    index_page(doc, {'weeks': ws})
    for w in ws:
        for L in w['lessons']:
            lesson_page(doc, w, L)
    exam_model(doc, {'weeks': ws})
    doc.save(out)
    n = sum(len(w['lessons']) for w in ws)
    print('✅ %s — %d أسبوعًا · %d صفحةَ درس' % (out, len(ws), n))

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('json'); ap.add_argument('out')
    ap.add_argument('--weeks', default='')
    ap.add_argument('--solved', action='store_true', help='نسخةُ المعلّم: الجوابُ مكانَ الأسطر')
    a = ap.parse_args()
    SOLVED = a.solved
    globals()['SOLVED'] = a.solved
    wk = None
    if a.weeks:
        if '-' in a.weeks:
            lo, hi = a.weeks.split('-'); wk = list(range(int(lo), int(hi) + 1))
        else:
            wk = [int(x) for x in a.weeks.split(',')]
    build(json.load(open(a.json, encoding='utf-8')), a.out, wk)
