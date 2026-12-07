# 据《素问》运气七篇经文推法计算六十年运气表，并与六元正纪大论原文逐年标注互校。
import re, json, sys
sys.stdout.reconfigure(encoding='utf-8')
SRC = sys.argv[1]; OUT = sys.argv[2]
L = open(SRC, encoding='utf8').read().split('\n')
def line(n): return L[n-1].split('\t', 1)[1]

GAN = '甲乙丙丁戊己庚辛壬癸'; ZHI = '子丑寅卯辰巳午未申酉戌亥'
WX_SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}
WX_KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}
# 天元纪/五运行：甲己土 乙庚金 丙辛水 丁壬木 戊癸火
YUN = {'甲': '土', '己': '土', '乙': '金', '庚': '金', '丙': '水', '辛': '水', '丁': '木', '壬': '木', '戊': '火', '癸': '火'}
YIN5 = {'木': '角', '火': '徵', '土': '宮', '金': '商', '水': '羽'}
# 五常政：平气/不及/太过之纪名
JI = {'木': ('敷和', '委和', '發生'), '火': ('升明', '伏明', '赫曦'), '土': ('備化', '卑監', '敦阜'),
      '金': ('審平', '從革', '堅成'), '水': ('靜順', '涸流', '流衍')}
# 六气循环（客气次序）与五行
QI = ['厥陰風木', '少陰君火', '太陰濕土', '少陽相火', '陽明燥金', '太陽寒水']
QI_WX = {'厥陰風木': '木', '少陰君火': '火', '太陰濕土': '土', '少陽相火': '火', '陽明燥金': '金', '太陽寒水': '水'}
SITIAN = {'子': 1, '午': 1, '丑': 2, '未': 2, '寅': 3, '申': 3, '卯': 4, '酉': 4, '辰': 5, '戌': 5, '巳': 0, '亥': 0}
# 六微旨：显明之右君火之位…→ 主气 初木 二君火 三相火 四土 五金 终水
ZHUQI = ['厥陰風木', '少陰君火', '少陽相火', '太陰濕土', '陽明燥金', '太陽寒水']
# 六微旨：岁会 = 木运临卯 火运临午 土运临四季 金运临酉 水运临子
SUIHUI = {'木': '卯', '火': '午', '金': '酉', '水': '子'}
# 灾宫（六元正纪，不及之年）：木三 火九 土五 金七 水一
ZAI = {'木': 3, '火': 9, '土': 5, '金': 7, '水': 1}
HUA = {'木': '風', '火': '熱', '土': '雨', '金': '清', '水': '寒'}  # 六元正纪胜复用字（火作热、金作清、土作雨）
STEP = ['初之氣', '二之氣', '三之氣', '四之氣', '五之氣', '終之氣']

def rel(a, b):  # a 对 b 的五行关系
    if a == b: return '同'
    if WX_SHENG[a] == b: return '生'
    if WX_SHENG[b] == a: return '被生'
    if WX_KE[a] == b: return '克'
    return '被克'

def yun_seq(wx, tai):
    """主运：角徵宫商羽五步，太少相间，以本年中运太少为锚（六元正纪五步运行验证）。"""
    order = ['木', '火', '土', '金', '水']
    i = order.index(wx)
    res = []
    for k, w in enumerate(order):
        t = tai if (k - i) % 2 == 0 else (not tai)
        res.append(('太' if t else '少') + YIN5[w])
    return res

# ---- 解析六元正纪逐年表（行 409–468）的标注与化数
text = {}
n = 409
while n <= 467:
    head, body = line(n), line(n + 1)
    pairs = re.findall('[' + GAN + '][' + ZHI + ']', head)
    labels = re.findall('（([^）]*)）', head)
    lab = {}
    seg = re.split('(?=[' + GAN + '][' + ZHI + '])', head)
    for s in seg:
        m = re.match('([' + GAN + '][' + ZHI + '])', s)
        if m: lab[m.group(1)] = re.findall('（([^）]*)）', s)
    xie = re.search('(\\S化\\S化)勝復同', body)
    zai = re.search('災(.)宮', body)
    zheng = re.search('[。，]?([^。]*?)[，]?(?:所謂)?正化(?:日|度)', body.split('勝復同')[-1].split('災')[-1])
    zh = re.findall('(\\S)化([一二三四五六七八九])', body.split('正化')[0].split('災')[-1].split('邪氣化')[-1])
    for p in pairs:
        text[p] = {'line': n, 'labels': lab.get(p, []), 'xie': xie.group(1) if xie else None,
                   'zai': zai.group(1) if zai else None, 'zhenghua': [a + '化' + b for a, b in zh]}
    n += 2
assert len(text) == 60, len(text)

# ---- 解析六司天之纪的「同正X」与五步运（行 335–405）
tz_text, steps_text, block_lab = {}, {}, {}
for n in range(335, 406):
    t = line(n)
    m = re.match('(太陽|陽明|少陽|太陰|少陰|厥陰|厥明)　([太少][角徵宮商羽])', t)
    if not m: continue
    block = t if re.search('[' + GAN + '][' + ZHI + ']', t) else t + line(n + 1)
    gz = re.findall('[' + GAN + '][' + ZHI + ']', block)
    tz = re.findall('同(正[角徵徴宮商羽]|少[角徵宮商羽])', block.split('其運')[0])
    k = n + 1
    while not re.fullmatch('(\\s*[太少][角徵宮商羽](（[^）]*）)?\\s*){5}', line(k)): k += 1
    st = re.findall('[太少][角徵宮商羽]', line(k))
    for g in gz:
        tz_text[g] = [x.replace('徴', '徵') for x in tz]; steps_text[g] = (st, line(k).strip())
    pre = block.split('其運')[0]
    for seg in re.split('(?=[' + GAN + '][' + ZHI + '])', pre):
        mm = re.match('([' + GAN + '][' + ZHI + '])(.*)', seg)
        if mm: block_lab[mm.group(1)] = mm.group(2).strip('　 。，')

years = []
for i in range(60):
    g, z = GAN[i % 10], ZHI[i % 12]; gz = g + z
    wx = YUN[g]; tai = (i % 10) % 2 == 0
    st = SITIAN[z]; sitian = QI[st]; zaiquan = QI[(st + 3) % 6]
    ke = [QI[(st - 2 + k) % 6] for k in range(6)]
    assert ke[2] == sitian and ke[5] == zaiquan
    # 同化（六微旨、六元正纪行 407）
    tianfu = QI_WX[sitian] == wx
    suihui = (z in '辰戌丑未') if wx == '土' else SUIHUI[wx] == z
    tong_di = QI_WX[zaiquan] == wx
    th = []
    if tianfu and suihui: th.append('太一天符')
    elif tianfu: th.append('天符')
    elif suihui: th.append('歲會')
    if tong_di: th.append('同天符' if tai else '同歲會')
    # 平气：「同正X」（五常政「上X与正X同」推法，六元正纪逐年标注）
    stwx = QI_WX[sitian]; r = rel(stwx, wx)
    if tai: tz = ['正' + YIN5[wx]] if r == '克' else []
    else: tz = ['正' + YIN5[stwx]] if r in ('同', '克', '被克') else []
    # 胜复（不及之年）：所不胜来胜，己所生来复
    if not tai:
        sheng = [k for k, v in WX_KE.items() if v == wx][0]; fu = WX_SHENG[wx]
        xie = HUA[sheng] + '化' + HUA[fu] + '化'; zai = ZAI[wx]
    else: xie = zai = None
    zhuyun = yun_seq(wx, tai); i0 = ['木', '火', '土', '金', '水'].index(wx)
    keyun = zhuyun[i0:] + zhuyun[:i0]
    # 六气交司刻（六微旨行 290）：子辰申岁初气始于一刻，丑巳酉二十六刻，寅午戌五十一刻，卯未亥七十六刻
    start = [1, 26, 51, 76][ZHI.index(z) % 4]
    jiaosi = []
    def kt(b, end=False):
        if b == int(b): return (str(int(b)) + '刻') if end else (str(int(b) + 1) + '刻')
        return (str(int(b)) + '刻半') if end else (str(int(b)) + '刻6分')
    for k in range(6):
        b0 = (start - 1 + 87.5 * k) % 100; b1 = (start - 1 + 87.5 * (k + 1)) % 100
        jiaosi.append({'step': STEP[k], 'start': kt(b0), 'end': kt(b1 if b1 else 100, True)})
    t = text[gz]
    # --- 互校
    lab = ''.join(t['labels']) + '|' + block_lab.get(gz, '')
    for x in th: assert x in lab or (x == '同天符' and '同天符' in lab), (gz, th, lab)
    for x in ['太一天符', '同天符', '同歲會']:
        if x in lab: assert x in th, (gz, x, th)
    if '天符' in lab.replace('太一天符', '').replace('同天符', ''): assert '天符' in th or '太一天符' in th, (gz, lab)
    assert sorted(tz) == sorted(x for x in tz_text[gz] if x.startswith('正')), (gz, tz, tz_text[gz])
    assert (t['xie'] == xie) or (xie and t['xie'] and set(t['xie']) == set(xie)), (gz, t['xie'], xie)
    if zai: assert '一二三四五六七八九'.index(t['zai']) + 1 == zai, (gz, t['zai'], zai)
    assert steps_text[gz][0] == keyun, (gz, steps_text[gz], keyun)
    years.append({
        'ganzhi': gz, 'index': i,
        'gregorian_example': [1984 + i, 2044 + i],
        'dayun': {'wuxing': wx, 'taiguo_buji': '太過' if tai else '不及', 'yin': ('太' if tai else '少') + YIN5[wx],
                  'ji': JI[wx][2 if tai else 1] + '之紀', 'xiantian_houtian': '先天' if tai else '後天'},
        'pingqi_tongzheng': tz, 'tongzheng_text': tz_text[gz],
        'sitian': sitian, 'zaiquan': zaiquan,
        'jianqi': {'sitian_zuo': ke[3], 'sitian_you': ke[1], 'zaiquan_zuo': ke[0], 'zaiquan_you': ke[4]},
        'kezhu': [{'step': STEP[k], 'keqi': ke[k], 'zhuqi': ZHUQI[k],
                   'ke_to_zhu': rel(QI_WX[ke[k]], QI_WX[ZHUQI[k]]),
                   'note': ('客勝（從）' if rel(QI_WX[ke[k]], QI_WX[ZHUQI[k]]) == '克' else
                            '主勝（逆）' if rel(QI_WX[ke[k]], QI_WX[ZHUQI[k]]) == '被克' else
                            '君位臣（順）' if (ke[k], ZHUQI[k]) == ('少陰君火', '少陽相火') else
                            '臣位君（逆）' if (ke[k], ZHUQI[k]) == ('少陽相火', '少陰君火') else '')}
                  for k in range(6)],
        'zhuyun': zhuyun, 'keyun': keyun, 'wubuyun_text': steps_text[gz][1],
        'tonghua': th, 'tonghua_text': {'liunian_biao': t['labels'], 'sitian_ji': block_lab.get(gz, '')},
        'xieqihua': ({'shengfu': xie, 'zaigong': zai} if xie else None),
        'zhenghua_text': t['zhenghua'],
        'jiaosi_ke': jiaosi,
        'source_line': t['line'],
    })

doc = {
    'title': '《素問》六十年運氣表（據經文推法計算）',
    'source': 'B051《黃帝內經素問》（創始人交付本 黃帝內經·素問.docx；行號=文檔段落 1 起算）',
    'method': '據經文推法計算：天元紀（行 279）年干定運、年支定司天；五運行（行 281）左右間；六微旨（行 289–290）主氣次序、歲會天符、交司刻；五常政（行 310–325）紀名與「上X與正X同」；六元正紀（行 407）同天符同歲會、（行 409–468）逐年化數與災宮。每年計算結果均與六元正紀原文標注逐條互校（腳本斷言通過）。',
    'notes': [
        '客氣：司天居三之氣，在泉居終之氣；初、二之氣為在泉左間與司天右間，四、五之氣為司天左間與在泉右間。',
        '主氣：初厥陰風木、二少陰君火、三少陽相火、四太陰濕土、五陽明燥金、終太陽寒水（六微旨「顯明之右，君火之位」）。',
        'kezhu.note：「客勝從、主勝逆」出至真要（行 522）；君臣順逆出六微旨（行 289）。生、同關係經文只說「相得則和」，未逐條定，只錄五行關係。',
        'pingqi_tongzheng：據五常政「上X與正X同」歸納的推法——不及之年，司天之氣與中運同、克中運或被中運克，則「同正（司天之音）」；太過之年，司天克中運，則「同正（中運之音）」。六十年計算與六元正紀原文標注全合。辛卯辛酉原文另有「同少宮」（五常政「少羽與少宮同」，不及之運從所不勝之化），列在 tongzheng_text。',
        'xieqihua：不及之年「所不勝來勝，己所生來復」；災宮按九宮（木三火九土五金七水一）；五常政作「眚於三、九、七、一、四維」，土作四維與六元正紀「災五宮」不同。',
        'jiaosi_ke：六微旨行 290 刻數（每步 60 日 87.5 刻）；經文未說交司起於哪個節氣，後世注家多以大寒為初之氣始，待創始人定顯示口徑。',
        'gregorian_example：以立春（或大寒）換年的公曆年對照示例，僅供查表。',
        '原文「其化上…中…下…，所謂藥食宜也」屬調治之法，按台賬「不作醫療建議」不錄。',
        'AI 錄入整理；創始人 2026-12-06 授權默認審定。只作文化資料，不作醫療建議。'],
    'years': years}
json.dump(doc, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('ok', len(years))
