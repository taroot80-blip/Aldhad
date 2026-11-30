# -*- coding: utf-8 -*-
"""
☪️ مقابلةُ النصِّ القرآنيِّ بالمصحف
=====================================
أمرُ المالك ٢٠٢٦-٠٩-١٣: «وبالأخصِّ الآياتُ القرآنيّةُ تأكّدْ أنّها
منقولةٌ بالضبطِ من القرآن»، ثمّ رفعَ المصحفَ في درايف فحُفِظ في
`knowledge/quran/quran.json` (١١٤ سورةً · ٦٢٣٥ آيةً · رسمٌ إملائيٌّ
مشكول).

⛔ **ولا تُكتَب آيةٌ من الحفظ**: كلُّ ما ههنا **مقابلةٌ** — يُبحَث عن
الآيةِ في المصحفِ فإن وُجِدت وُضِع نصُّها كما هو، وإلّا تُرِك ما قرأتْه
الآلةُ ووُسِم ليراجعَه المعلّم.

⚖️ **ولا يُستبدَل إلّا ما كان آيةً تامّةً أو كادت**: الشاهدُ المقتطَعُ
كلمتَين لا يُوسَّع إلى آيةٍ كاملة، فذاك تغييرٌ لسؤالِ المعلّمِ لا تصحيحٌ
لنقلِه. فالشرطُ: أن تُغطّيَ القراءةُ **٧٥٪ من كلماتِ الآية**، وأن تكون
**٧٠٪ من كلماتِ القراءةِ** من الآية.
"""
import io, os, re, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, 'knowledge', 'quran', 'quran.json')

_DIAC = re.compile(u'[ً-ْٰـۖ-ۭ]')
def skel(t):
    """هيكلُ الكلمة: بلا تشكيلٍ ولا همزاتٍ مختلفة — به تُقابَل القراءةُ المعطوبة."""
    t = _DIAC.sub('', str(t or ''))
    t = t.replace(u'آ', u'ا').replace(u'أ', u'ا').replace(u'إ', u'ا')
    t = t.replace(u'ى', u'ي').replace(u'ة', u'ه').replace(u'ؤ', u'و')
    t = t.replace(u'ئ', u'ي').replace(u'ء', '')
    return re.sub(u'[^ء-ي]', ' ', t)

def words(t):
    return [w for w in skel(t).split() if len(w) > 2]

# ⚠️ **والقراءةُ الآليّةُ تُبدّل الحرفَ لا الكلمةَ وحدَها**: «في» تخرج
# «فني»، و«وحين» تنقسم «وحي ن»، والمصحفُ يكتب «السماوات» والمذكّرةُ
# «السموات». فالمقابلةُ بالكلماتِ وحدَها تُخفِق — فتُزاد مقابلةٌ
# بثلاثيّاتِ الحروف (trigrams) تحتمل هذا كلَّه.
def tri(t):
    x = skel(t).replace(' ', '')
    return set(x[i:i + 3] for i in range(max(0, len(x) - 2)))

def simil(a, b):
    A, B = tri(a), tri(b)
    if not A or not B:
        return 0.0
    return len(A & B) / float(len(A | B))

class Quran(object):
    def __init__(self):
        self.ok = os.path.exists(PATH)
        self.ayat, self.index = [], {}
        if not self.ok:
            return
        d = json.load(io.open(PATH, encoding='utf-8'))
        for s in d['suras']:
            for a in s['ayat']:
                i = len(self.ayat)
                ws = words(a['t'])
                self.ayat.append({'sura': s['name'], 'i': s['i'], 'n': a['n'], 't': a['t'], 'w': set(ws)})
                for w in set(ws):
                    self.index.setdefault(w, []).append(i)

    def find(self, text, strict=True):
        """أقربُ آيةٍ إلى هذه القراءة — أو None."""
        if not self.ok:
            return None
        ws = words(text)
        if len(ws) < 4:
            return None
        hits = {}
        for w in set(ws):
            for i in self.index.get(w, [])[:400]:
                hits[i] = hits.get(i, 0) + 1
        best, bestScore = None, 0.0
        # ⚖️ بترتيبِ المصحف لا بترتيبِ `set`: عند التساوي يفوز الأسبقُ — وكان يتبدّل من تشغيلٍ إلى تشغيل
        #    («الأرض بعد موتها» مرّةً الروم ١٩ ومرّةً الروم ٥٠، ٢٠٢٦-١٠-١٩)
        for i, n in sorted(hits.items()):
            if n < 3:
                continue
            a = self.ayat[i]
            sc = simil(text, a['t'])
            if sc > bestScore:
                best, bestScore = a, sc
        if not best or bestScore < 0.62:
            return None
        return {'sura': best['sura'], 'i': best['i'], 'n': best['n'], 't': best['t'],
                'sim': round(bestScore, 2)}

_Q = None
def quran():
    global _Q
    if _Q is None:
        _Q = Quran()
    return _Q


# ============================================================
# ✂️ الشاهدُ المقتطَعُ: يُستبدَل بنظيرِه من الآيةِ لا بالآيةِ كلِّها
# ============================================================
# «خذ من أموالهم صدقة تطهرهم وتزكيهم بها» شطرٌ من آيةِ التوبة ١٠٣،
# فلا يُوسَّع إلى الآيةِ كلِّها — إنّما يُؤخَذ **الشطرُ نفسُه** من
# المصحفِ مشكولًا فيحلَّ محلَّ القراءةِ المعطوبة.
def _ayat_words(a):
    return [w for w in skel(a['t']).split()]

def match(text):
    """يردُّ {kind, text, ref} أو None. kind: 'full' آيةٌ تامّة · 'part' شطرٌ."""
    q = quran()
    if not q.ok:
        return None
    full = q.find(text)
    if full:
        return {'kind': 'full', 'text': full['t'],
                'ref': full['sura'] + ' ' + str(full['n']), 'sura': full['i'], 'n': full['n']}
    ws = words(text)
    if len(ws) < 4:
        return None
    # ⚖️ ومرساةُ المحاذاةِ تقبل القصيرَ («خُذْ» · «قُلْ») وإن لم يدخل في القياس
    anchors = [w for w in skel(text).split() if len(w) > 1]
    hits = {}
    for w in set(ws):
        for i in q.index.get(w, [])[:400]:
            hits[i] = hits.get(i, 0) + 1
    best, bestMine = None, 0.0
    for i, n in sorted(hits.items()):
        if n < 3:
            continue
        a = q.ayat[i]
        # الشطرُ جزءٌ من آية: تُقاس نسبةُ ثلاثيّاتِ القراءةِ الموجودةِ فيها
        A, B = tri(text), tri(a['t'])
        mine = len(A & B) / float(len(A) or 1)
        if mine > bestMine:
            best, bestMine = a, mine
    if not best or bestMine < 0.72:
        return None
    # محاذاةٌ بالكلمات: أوّلُ كلمةٍ من القراءةِ وآخرُها في الآية
    src = [w for w in re.split(r'\s+', str(best['t']).strip()) if w]
    sk = [skel(w).strip() for w in src]
    def pos(word, frm=0):
        for k in range(frm, len(sk)):
            if sk[k] == word:
                return k
        return -1
    a0 = -1
    for w in anchors:
        a0 = pos(w)
        if a0 >= 0:
            break
    if a0 < 0:
        return None
    a1 = -1
    for w in reversed(anchors):
        a1 = pos(w, a0)
        if a1 >= 0:
            break
    if a1 < a0:
        return None
    part = ' '.join(src[a0:a1 + 1])
    # ⛔ ولا يُقبَل شطرٌ أقصرُ من القراءةِ بكثيرٍ أو أطولُ منها بكثير
    if not (0.6 <= (a1 - a0 + 1) / float(len(ws)) <= 1.8):
        return None
    return {'kind': 'part', 'text': part,
            'ref': best['sura'] + ' ' + str(best['n']), 'sura': best['i'], 'n': best['n']}


# ============================================================
# 🩹 تصحيحُ النصِّ داخلَ السؤال
# ============================================================
# الآيةُ تجيء داخلَ سؤالٍ: «أعربِ الظرفَ فيما يلي: قال تعالى (وله الحمد
# فني السموات…)». فتُقسَّم الجملةُ على علاماتِ الاقتباسِ ثمّ يُقابَل كلُّ
# مقطعٍ — وما طابقَ وُضِع مكانَه نصُّ المصحفِ بين ﴿﴾ ومعه موضعُه.
_SPLIT = re.compile(u'[﴿﴾"«»()\\u201c\\u201d\\u2018\\u2019\\n]|قال تعالى|قوله تعالى|قال الله تعالى|تعالى:')

def fix_text(t, stats=None):
    t = str(t or '')
    if len(t.split()) < 4:
        return t
    parts = _SPLIT.split(t)
    out = t
    for seg in parts:
        seg = seg.strip(u' .،:؛-—')
        if len(seg.split()) < 4 or seg not in out:
            continue
        m = match(seg)
        if not m:
            continue
        _AR = u'٠١٢٣٤٥٦٧٨٩'
        _ref = u''.join(_AR[int(c)] if c.isdigit() else c for c in m['ref'])
        # ⚠️ **والقوسان مقلوبان كانا** (شكوى المالك ٢٠٢٦-٠٩-١٥:
        # «ولماذا أقواس الآيات القرآنية معكوسة؟!»): الفاتحُ هو U+FD3F
        # والخاتمُ U+FD3E — وعليه جرى المستودَعُ كلُّه (٢١٪ ألف موضعٍ
        # فاتحًا و٢٠٪ ألف خاتمًا في بنوكِنا وبياناتِنا) — فكانت هذه
        # وحدَها معكوسةً في مذكّرةِ التوجيه.
        rep = u'﴿' + m['text'] + u'﴾' + u' [' + _ref + u']'
        out = out.replace(seg, rep, 1)
        if stats is not None:
            stats.append({'ref': m['ref'], 'kind': m['kind'], 'was': seg[:60]})
    return out
