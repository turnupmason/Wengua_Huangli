"""B018 S6：刻本录文里每个存疑字（字[?]）逐条给结论。

用法：python3 -X utf8 -P -E yiwu.py <仓库根> <玉匣记.docx>
先用 runpy 跑一遍 huikan-duikan.py（得到刻本↔整理本逐字对齐；它会原样重写自己的三个输出），再：
  1. 本刻「己／巳／已」同作一形（录作「已[?]」）：按所在位置读——后接地支、或在天干位读「己」，在地支位读「巳」，
     其余行文中读「已」。不是错字，是本刻字形。
  2. 其余存疑字：在上卷正文（PDF 18–147）里落在与整理本逐字相同的段内 → 「整理本同作 X，定作 X」；
     落在异文段 → 列出整理本对应字，结论另见 B018.md 第八节逐条表；
     落在表格、图、目录、序（整理本无对应）→ 按版式说明与本页上下文给结论（见 RULES）。
写：docs/sources/data/B018-yiwu.json / .txt。AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import sys, os, re, json, runpy, collections
root, docx = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
sys.argv = [os.path.join(here, 'huikan-duikan.py'), root, docx]
g = runpy.run_path(os.path.join(here, 'huikan-duikan.py'))
kan, kan_page, dz, d_para, ops, clean, t2s, wen = g['kan'], g['kan_page'], g['dz'], g['d_para'], g['ops'], g['clean'], g['t2s'], g['wen']

# 重建刻本字流并记下存疑字的位置（须与 duikan 的 kan 完全一致）
SENT = ''
chars, flags = [], []
for p in wen['pages']:
    if not (18 <= p['pdf'] <= 147): continue
    for l in p['lines']:
        for c in t2s(clean(l.replace('[?]', SENT))):
            if '一' <= c <= '鿿' or c == '□':
                chars.append(c); flags.append(False)
            elif c == SENT and flags:
                flags[-1] = True
assert ''.join(chars) == kan, (len(chars), len(kan))

def where(i):
    for op, a1, a2, b1, b2 in ops:
        if a1 <= i < a2 or (a1 == a2 == i):
            return op, a1, a2, b1, b2
    return None

GZ = set('子丑寅卯辰巳午未申酉戌亥')
GAN = '甲乙丙丁戊己庚辛壬癸'
items = []
# 1) 全部页面逐行找「X[?]」
for p in wen['pages']:
    for l in p['lines']:
        for m in re.finditer(r'(.)\[\?\]', l):
            c, nxt, prv = m[1], l[m.end():m.end() + 1], l[max(0, m.start() - 1):m.start()]
            it = {'pdf': p['pdf'], 'char': c, 'ctx': l[max(0, m.start() - 8):m.end() + 6]}
            if c == '已':
                if nxt in GZ: it['concl'] = '本刻己巳已同形；后接地支，在天干位，读「己」'
                elif prv in GAN: it['concl'] = '本刻己巳已同形；前接天干，在地支位，读「巳」'
                elif prv == '已' or nxt == '已': it['concl'] = '本刻己巳已同形；按干支位置读（天干位己、地支位巳）'
                else: it['concl'] = '本刻己巳已同形；行文中按文意读（整理本同处作「己／巳／已」）'
                it['kind'] = '字形（非误）'
            items.append(it)

# 2) 上卷正文的非「已」存疑字：对整理本
k = 0
for idx, (c, fl) in enumerate(zip(chars, flags)):
    if not fl: continue
    w = where(idx)
    rec = {'pdf': kan_page[idx], 'char': c}
    if w and w[0] == 'equal':
        op, a1, a2, b1, b2 = w
        j = b1 + idx - a1
        rec.update(docx_char=dz[j], duan=d_para[j], concl=f'整理本段 {d_para[j]} 同作「{dz[j]}」，定作「{dz[j]}」', kind='据整理本定')
    elif w and (w[2] - w[1] > 12 or w[4] - w[3] > 12):
        rec.update(kind='无对应')  # 整理本缺此表、图或整段（大块插入），交第 3 步
    elif w:
        op, a1, a2, b1, b2 = w
        rec.update(docx_char=dz[b1:b2] or '—', duan=d_para[min(b1, len(d_para) - 1)],
                   concl=f'两本此处有异文（刻本「{kan[a1:a2] or "—"}」／整理本段 {d_para[min(b1, len(d_para) - 1)]}「{dz[b1:b2] or "—"}」），见 B018.md 第八节', kind='异文')
    # 把对齐结论并回第 1 步的同页同字条目（按出现次序）
    for it in items:
        if it['pdf'] == rec['pdf'] and it['char'] == c and 'concl' not in it and not it.get('_seen'):
            it['_seen'] = True
            if rec.get('kind') != '无对应': it.update({x: rec[x] for x in rec if x not in ('pdf', 'char')})
            break

# 3) 其余（表、图、目录、序、整理本无对应）：按规则
RULES = [
    (r'^[一二三四五六七八九十廿卅初]$', '日期格字形不清：按同列逐月递推（大小空亡、土忌诸列）或按整理本／他书同表定，见 B018.md 第八节第 7–10 条'),
    (r'^[甲乙丙丁戊庚辛壬癸王工用]$', '干支格首字刻形异：按六十甲子次序与推法定（王＝壬、工＝壬、用＝甲之坏字），见 B018.md 第八节'),
    (r'^[子丑寅卯辰午未申酉戌亥朱]$', '地支格刻形异：按推法定（如天成七月「朱」＝未），见 B018.md 第八节'),
]
for it in items:
    if 'concl' in it: continue
    for pat, con in RULES:
        if re.match(pat, it['char']):
            it.update(concl=con, kind='据推法／次序定'); break
    else:
        it.update(concl='字形残缺或异体，不影响文意；已看图，按上下文读（整理本无此段：表、图、目录或序）', kind='上下文定')
# 4) 两本有异文的存疑字：逐条核定（看图＋整理本＋文意／推法；2026-12-14）
MANUAL = {
    (20, '窮之'): '定作「乏」（窮乏逃散）：据整理本段 176，刻「之」为坏字',
    (24, '是寅'): '定作「冥」（冥司）：据整理本段 243，文意',
    (38, '君拔'): '定作「按」（按后开下界日期）：据整理本段 461',
    (42, '月[?]滔'): '定作「且潜」（且潜身）：据整理本段 475',
    (42, '滔[?]身'): '定作「且潜」（且潜身）：据整理本段 475',
    (42, '主瘖'): '两说并存：刻本似「瘖」（哑疾）、整理本段 476 作「疮」；星命断语，不涉择日',
    (46, '孚'): '定作「至」（男子官灾至）：据整理本段 486，押韵',
    (50, '行般'): '定作「船」（行船）：据整理本段 502，文意',
    (55, '宋'): '定作「朱祐」：二十八宿各配云台将（本书 PDF 48–75 序列：邓禹、吴汉、贾复……），斗宿为朱祐；整理本无将名',
    (71, '腰駝'): '定作「驼」（腰驼背曲）：整理本段 565「陀」为音近字',
    (73, '旧'): '定作「田」（田蚕）：据整理本段 571，刻「旧」为缺笔',
    (75, '龍官'): '定作「宫」：据整理本段 576，同首末句「出龙宫」',
    (77, '之朔'): '定作「期」（昴毕之期）：据整理本段 591',
    (78, '庚令'): '定作「兮」：据整理本段 605，歌诀句式',
    (78, '坤令'): '定作「兮」：据整理本段 605，歌诀句式',
    (79, '未八'): '定作「人」（人专）：据本页他格与整理本段 625',
    (95, '巽卯'): '定作「如」：据整理本段 691',
    (99, '神所在日（以'): '定作「人」（人神所在日）：据整理本段 729 与通行篇名',
    (99, '神所在日｜'): '定作「人」（人神所在日）：据整理本段 729',
    (100, '王[?]不'): '定作「壬」（壬不决水）：据整理本段 748，本刻壬多作王形',
    (102, '王[?]寅'): '定作「壬」（壬寅）：据整理本段 776',
    (102, '寅王[?]午'): '定作「壬」（壬午）：据整理本段 776',
    (102, '探八'): '定作「人」（探人疾病）：据整理本段 776',
    (102, '替八'): '定作「人」（替人亡）：据整理本段 776',
    (105, '古[?]之處'): '定作「占」：据整理本段 787',
    (115, '有士'): '定作「主失」：据整理本段 869，文意（纵有主失脱官事）',
    (115, '疾[?]脫'): '定作「主失」：据整理本段 869',
    (118, '寅辰'): '定作「子寅辰」（十一月出行吉支）：整理本段 890「子贡昌」为「寅辰」形误，从刻本',
    (119, '顧仍'): '定作「每」（每出行将咒念七遍）：据整理本段 913',
    (132, '開月'): '定作「日」（成定开日吉）：据整理本段 1080，同书各篇「××日」句式',
    (133, '屬[?]辰'): '定作「马良」：天狗守塘按四仲（春兔卯、夏马午、秋鸡酉、冬鼠子），据整理本段 1104',
    (133, '辰[?]　秋'): '定作「马良」：同上',
    (134, '羣[?]靈'): '定作「群」（同字异体）',
    (134, '無子'): '定作「干」（无干于我）：据整理本段 1121，文意',
    (135, '音[?]'): '定作「音」（小注「囱，音聪」注音体例），整理本段 1124 同意',
    (139, '藏共'): '定作「拱」（潜藏拱伏）：据整理本段 1184',
    (139, '壽川'): '定作「若修寿山，主寿命延长」：「若」「主」从刻本（整理本「苦」「生」为形误），「山」从整理本段 1184',
    (141, '時犯'): '定作「克」（年月日时克山家）：据整理本段 1200，择日术语',
    (144, '丙戊'): '定作「戌」（冬丙戌）：据整理本段 1235，蜂王杀四季皆取辰戌',
    (145, '日瀝'): '定作「漉」：据整理本段 1252（瀝、漉同义）',
    (145, '去煉'): '定作「去陈（皮）」：据整理本段 1252「三日漉出，去陈皮」',
    (145, '水暇'): '定作「喂」（白水喂猪）：据整理本段 1265',
}
for it in items:
    if it.get('kind') != '异文': continue
    for (pdf, key), con in MANUAL.items():
        if it['pdf'] == pdf and key.replace('[?]', '') in it['ctx'].replace('[?]', ''):
            it.update(concl=con, kind='异文·已核定'); break
left = [i for i in items if i.get('kind') == '异文']
assert not left, [(i['pdf'], i['ctx']) for i in left]
for i in items: i.pop('_seen', None)

# 5) 刻本↔整理本涉干支数字的异文（B018-huikan-yiwen.json 中 gz=true）逐条归类给结论
yw = json.load(open(os.path.join(root, 'docs/sources/data/B018-huikan-yiwen.json'), encoding='utf-8'))['diffs']
YANG = set('甲丙戊庚壬子寅辰午申戌')
def pairs(ctx):  # 括号内及前后各一字里的干支对，返回 (成立数, 不成立数)
    m = re.search(r'(.?)【(.*?)】(.?)', ctx)
    w = (m[1] + m[2] + m[3]) if m else ctx
    w = w.replace('已', '己')
    ok = bad = 0
    for a, b in zip(w, w[1:]):
        if a in GAN and (b in GZ or b in '天五成末戍用工王羊'):
            if b in GZ and ((a in YANG) == (b in YANG)): ok += 1
            else: bad += 1
    return ok, bad
NORM = str.maketrans({'已': '己', '巳': '己', '末': '未', '戍': '戌', '成': '戌'})
yres = []
for d in yw:
    if not d.get('gz'): continue
    k, z = d['kan'], d['docx']
    if len(k) > 12 or len(z) > 12:
        c, kind = '整理本删节、改写或缺整段（大段异文）；以刻本为底本，刻本录文为准', '大段删改'
    elif k.replace('廿', '二十').replace('卅', '三十') == z.replace('廿', '二十').replace('卅', '三十'):
        c, kind = '写法不同（廿＝二十、卅＝三十），不影响', '同形'
    elif (d['kan_pdf'][0], k, z) in {(24, '寅', '冥')}:
        c, kind = '定作「冥」（冥司）：刻「寅」为形误，见本文件存疑字条', '刻误'
    elif len(k) == 1 and len(z) == 1 and k not in GAN + ''.join(GZ) + '已' and z in GAN:
        c, kind = f'刻本「{k}」不是天干，为「{z}」之坏字或形近刻误，从整理本', '刻误'
    elif k.translate(NORM) == z.translate(NORM):
        c, kind = '字形：刻本己巳已同形或整理本形近误字（末／戍／成），按位置读，不影响', '同形'
    else:
        ko, kb = pairs(d['ctx_kan']); zo, zb = pairs(d['ctx_docx'])
        if kb and not zb and zo: c, kind = '刻本干支不成立（刻误），从整理本', '刻误'
        elif zb and not kb and ko: c, kind = '整理本干支不成立，从刻本', '整理本误'
        elif ko and zo: c, kind = '两本干支都成立而不同：以有卷页的刻本为准；涉现行判定者已逐条算影响（kanben-duikan.md、candidates/B018-buqi.md）', '干支两说'
        else: c, kind = '数字或日期异文：以刻本为准（整理本多删节、形近误）；涉现行判定者见 kanben-duikan.md', '数字异文'
    yres.append({'pdf': d['kan_pdf'], 'duan': d['docx_duan'], 'kan': k, 'docx': z, 'kind': kind, 'concl': c})
ycnt = collections.Counter(r['kind'] for r in yres)
json.dump({'note': '刻本录文存疑字与两本干支数字异文逐条结论（S6）', 'items': items, 'yiwen_gz': yres}, open(os.path.join(root, 'docs/sources/data/B018-yiwu.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
cnt = collections.Counter(i['kind'] for i in items)
with open(os.path.join(root, 'docs/sources/data/B018-yiwu.txt'), 'w', encoding='utf-8') as f:
    f.write(f'刻本存疑字 {len(items)} 处：' + '，'.join(f'{a} {b}' for a, b in cnt.items()) + '；无空白结论\n')
    for i in items:
        f.write(f"PDF{i['pdf']:03d}｜{i['char']}｜{i['ctx']}｜{i['kind']}｜{i['concl']}\n")
    f.write(f'\n刻本↔整理本涉干支数字异文 {len(yres)} 处：' + '，'.join(f'{a} {b}' for a, b in ycnt.items()) + '\n')
    for r in yres:
        f.write(f"PDF{','.join(map(str, r['pdf']))}｜段{'-'.join(map(str, r['duan']))}｜刻「{r['kan'][:20]}」｜整「{r['docx'][:20]}」｜{r['kind']}｜{r['concl']}\n")
assert all(i.get('concl') for i in items)
print(len(items), cnt, len(yres), ycnt)
