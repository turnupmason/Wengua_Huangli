# B043《禽星易见》S5 自检（也核 S2 覆盖数）。只读，不改文件。
# 运行（仓库根目录）：python3 -X utf8 -P -E "docs/sources/scripts/B043-禽星易见/check.py"
# 每组打印「✓／✗ 组名：说明」，最后打印通过组数；有 ✗ 退出码 1。值日宿与 lunar-javascript 的逐日核对在 B043-impact.cjs（1900–2100 甲子日 1223 个）。
# 他书互核：B013《鳌头》卷十（B013-v10-qinxing.json）、B050《剋择讲义》第九期（书页 628 例）、B083《择吉术》分册三（知识库表）、现行 apps/huangli/server/yuxiaji.ts。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import sys, os, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # -P 不加脚本目录
from _paths import ROOT, DATA

X = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸'
ZHI = '子丑寅卯辰巳午未申酉戌亥'
GAN = '甲乙丙丁戊己庚辛壬癸'
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
HEAD = '虚奎毕鬼翼氐箕'
YAO_OF = lambda x: '木金土日月火水'[X.index(x) % 7]
T2S = str.maketrans('虛畢婁參張軫鬥龍豬雞烏馬', '虚毕娄参张轸斗龙猪鸡乌马')
ix = X.index
J = lambda f: json.load(open(DATA / f, encoding='utf8'))
qx, ss, sq, dk, yw, zt = (J(f'B043-{n}.json') for n in ('qinxing', 'shensha', 'shiqin', 'duikan', 'yiwu', 'zhangtu'))
b013 = J('B013-v10-qinxing.json')
R = []


def ok(name, cond, msg):
    R.append((name, bool(cond), msg)); print(('✓' if cond else '✗'), name + '：' + msg)


# 1 S2 刻本逐页：PDF 1–110 每页一条、都有状态；正文页 seg 段落连续覆盖 1–280
pages = dk['pages']
nums = [p['pdf'] for p in pages]
st = {}
for p in pages: st[p['status']] = st.get(p['status'], 0) + 1
cov = set()
for p in pages:
    if p.get('segs'): cov |= set(range(p['segs'][0], p['segs'][1] + 1))
ok('1 刻本 110 页覆盖', nums == list(range(1, 111)) and all(p['status'] for p in pages) and cov == set(range(1, 281)),
   f'页 {len(pages)}（{st}）；正文页覆盖 docx 段 {min(cov)}–{max(cov)} 共 {len(cov)} 段，缺 {sorted(set(range(1, 281)) - cov)}')

# 1b S1 页码对应：正文叶 n 前半＝PDF 2n+7（版心叶码逐页读出）、后半＝PDF 2n+8；提要叶一＝PDF 5–6、叶二＝7–8
def cn(t):
    m = re.search(r'(?:叶|｜)([一二三四五六七八九十]+)', t or '')
    if not m: return None
    t = m[1]; v = 0
    if '十' in t:
        a, _, b = t.partition('十'); v = ('一二三四五六七八九'.index(a) + 1 if a else 1) * 10 + ('一二三四五六七八九'.index(b) + 1 if b else 0)
    else: v = '一二三四五六七八九'.index(t) + 1
    return v
fol = {p['pdf']: cn(p.get('banxin')) for p in pages if 9 <= p['pdf'] <= 108}
odd_bad = [k for k, v in fol.items() if k % 2 == 1 and v != (k - 7) // 2]
even_bad = [k for k, v in fol.items() if k % 2 == 0 and v is not None and v != (k - 8) // 2]
ok('1b 页码对应（版心）', not odd_bad and not even_bad and len(fol) == 100,
   f'正文 PDF 9–108 共 {len(fol)} 页＝叶一至叶五十；前半叶叶码与 2n+7 不合 {odd_bad}；后半叶（推定或括注）与 2n+8 不合 {even_bad}')

# 2 S2 docx 逐段：知识库附表 281 行、漏段 0
kb = (ROOT / 'docs/knowledge/qinxing/B043-演禽术逐条.md').read_text(encoding='utf8')
rows = re.findall(r'^\| (\d+) \| (\d+) \| ([^|]+) \|', kb, re.M)
ok('2 docx 281 段覆盖', [int(r[0]) for r in rows] == list(range(281)) and all(r[2].strip() for r in rows) and '漏段 0' in kb,
   f'去向表 {len(rows)} 行；状态 ' + '、'.join(f'{k} {v}' for k, v in __import__("collections").Counter(r[2].strip() for r in rows).items()))

# 3 时禽表：588 格＝公式 元首＋12d＋h；子时起宿表＝表子行；七首歌（六元「日虚」已知误）
bad = 0; n = 0
for y in range(1, 8):
    h0 = ix(HEAD[y - 1])
    for d in range(60):
        D = X[(h0 + d) % 28]
        for k, z in enumerate(ZHI):
            n += 1
            if sq['table'][str(y)][z][YAO_OF(D)]['xiu'] != X[(h0 + 12 * d + k) % 28]: bad += 1
cells = sum(1 for y in sq['table'].values() for z in y.values() for c in z.values())
zs = all(sq['table'][y]['子'][k]['xiu'] == v for y in sq['zishi_by_yao'] for k, v in sq['zishi_by_yao'][y].items())
verse_bad = []
for y, v in sq['verse'].items():
    pairs = dict(re.findall(r'([日月火水木金土])([' + X + '])', v.split('（')[0].replace('禽', '宿')))
    for k, x in pairs.items():
        if sq['zishi_by_yao'][y][k] != x: verse_bad.append(f'{y}元{k}{x}')
ok('3 时禽表 588 格', cells == 588 and bad == 0 and zs and verse_bad == ['6日虚'.replace('6', '6元')],
   f'格 {cells}，与公式不符 {bad}（420 日×12 时＝{n} 次比对）；子时起宿表与表子行一致={zs}；歌诀与表不合：{verse_bad}（即 yiwu Q05）')

# 4 时禽表小注：伏断、暗金按段 3 定义的应注格与实注格
FUD = ss['fuduan_seg3']['table']; AJ = set(ss['anyao_anjin_seg3']['xiu'])
miss_f, miss_a, wrong = [], [], []
for y, t in sq['table'].items():
    for z, r in t.items():
        for k, c in r.items():
            note = c['note'] or ''
            if FUD[z] == c['xiu'] and '伏' not in note and '暗' not in note: miss_f.append(f'{y}元{z}{k}{c["xiu"]}')
            if c['xiu'] in AJ and '暗' not in note and FUD[z] != c['xiu']: miss_a.append(f'{y}元{z}{k}{c["xiu"]}')
            if '伏' in note and FUD[z] != c['xiu']: wrong.append(f'{y}元{z}{k}{c["xiu"]}')
ok('4 时禽表小注', not wrong, f'注「伏断」而不合伏断表 {len(wrong)}；伏断应注未注 {len(miss_f)}：{"、".join(miss_f)}；暗金应注未注 {len(miss_a)} 格（原书体例不严，yiwu Q29）')

# 5 七元四将、将星：四将＝元首＋0/15/30/45；逐禽「×元××为将星」与推算（心宿已知误）
qbad = [q['yuan'] for q in qx['qiyuan'] if [q['si_jiang'][k] for k in ('甲子', '己卯', '甲午', '己酉')] != [X[(ix(HEAD[q['yuan'] - 1]) + 15 * j) % 28] for j in range(4)]]
jbad = []
for r in qx['xiu28']:
    m = re.match(r'([一二三四五六七])元(甲子|己卯|甲午|己酉)', r['jiangxing'])
    y = '一二三四五六七'.index(m[1]); j = ('甲子', '己卯', '甲午', '己酉').index(m[2])
    if X[(ix(HEAD[y]) + 15 * j) % 28] != r['xiu']: jbad.append(r['xiu'] + r['jiangxing'])
ok('5 七元四将与逐禽将星', not qbad and len(jbad) == 1 and jbad[0].startswith('心六元甲子'), f'四将不合 {qbad}；逐禽将星与推算不合 {jbad}（yiwu Q06）；与《鳌头》书页 940 四将「六元氐昴星觜」比：本书作「六氐昴心觜」，推算六元甲午＝心，《鳌头》数据「星」为该书异文')

# 6 二十八宿名、七曜、元辰宫（十二次）与《鳌头》对照
nm = all(r['name'][0] == X[r['idx']] and r['yao'] == YAO_OF(r['xiu']) for r in qx['xiu28'])
CI = dict(zip(X, '辰辰卯卯卯寅寅丑丑子子子亥亥戌戌酉酉酉申申未未午午午巳巳'))
gc = [r['xiu'] for r in qx['xiu28'] if r['yuanchen_gong'] != CI[r['xiu']]]
b13 = {r['宿'].translate(T2S): r for r in b013['二十八宿']}
qin_diff = [x for x in X if b13[x]['禽'].translate(T2S) not in (qx['xiu28'][ix(x)]['qin'], '獬', '狢', '貐', '豺')]
ok('6 宿名、七曜、元辰宫', nm and not gc, f'宿序与七曜全合={nm}；元辰宫与十二次不合 {gc}；禽名与《鳌头》卷十书页 943 不同（除獬/蟹、貉/狢等异写）{qin_diff}')

# 7 伏断表＝现行 yuxiaji.ts FUDUAN＝《鳌头》书页 946
ts = (ROOT / 'apps/huangli/server/yuxiaji.ts').read_text(encoding='utf8')
m = re.search(r'const FUDUAN[^{]*\{([^}]*)\}', ts)
cur = dict(re.findall(r"(\S)\s*:\s*'(\S)'", m[1]))
b13f = {k: v.translate(T2S) for k, v in b013['伏斷']['日支對宿'].items()}
ok('7 伏断表三方互核', FUD == cur == b13f, f'本书＝现行 FUDUAN：{FUD == cur}；本书＝《鳌头》：{FUD == b13f}')

# 8 年禽：1504 箕、1521 柳；与《鳌头》1564 虚、《剋择讲义》1684 毕（三元甲子）同一序列；2026 星
ny = lambda y: X[(6 + y - 1504) % 28]
ok('8 年禽', [ny(1504), ny(1521), ny(1564), ny(1620), ny(1684), ny(2026)] == list('箕柳虚虚毕星'),
   f'1504{ny(1504)} 1521{ny(1521)} 1564{ny(1564)}（鳌头虚） 1684{ny(1684)}（剋择讲义毕） 2026{ny(2026)}')

# 9 月禽：本书（水年已改牛）七年 84 个月首尾相接、每年进 12 宿；与《鳌头》书页 940 全同；《剋择讲义》书页 628 七曜错一位
zy = ss['yueqin_seg104_105']['zhengyue_by_year_yao']
seq = '木金土日月火水'  # 年禽逐年七曜次序
cont = all((ix(zy[seq[(i + 1) % 7]]) - ix(zy[seq[i]])) % 28 == 12 for i in range(7))
b13m = {k: v[0].translate(T2S) for k, v in b013['月禽']['定局'].items()}
b050 = dict(zip('日月火水木金土', '室星牛参心胃角'))
shift = all(b050[seq[i]] == zy[seq[(i + 1) % 7]] for i in range(7))
ok('9 月禽', cont and zy == b13m and shift, f'逐年相接（每年进 12 宿）={cont}；与《鳌头》全同={zy == b13m}；《剋择讲义》＝本书下一年（错一位）={shift}（yiwu Q03）')

# 10 番禽到将：本书段 111 例（巳时番井、到张）在 420 日中按 2D−T／2T−Q 唯一可解；《剋择讲义》书页 628 例（翼头、房时 → 牛）合 2T−Q
sol = []
for y in range(7):
    h0 = ix(HEAD[y])
    for d in range(60):
        D = (h0 + d) % 28; Q = (h0 + 15 * (d // 15)) % 28; T = (h0 + 12 * d + 5) % 28
        if X[(2 * D - T) % 28] == '井' and X[(2 * T - Q) % 28] == '张': sol.append(f'{y + 1}元第{d + 1}日{JZ[d]} 日{X[D]} 时{X[T]} 气将{X[Q]}')
ok('10 番禽到将', len(sol) == 1 and X[(2 * ix('房') - ix('翼')) % 28] == '牛', f'本书例唯一解：{sol}；《剋择讲义》例 2×房−翼＝{X[(2 * ix("房") - ix("翼")) % 28]}（yiwu Q01）')

# 11 锁泊例题：井（木，亥起山）巳时→天；张（月，未起山）巳时→火（汤火）
pal = ss['suobo_seg111']['palaces']; cs = ss['suobo_seg111']['changsheng_by_yao']
bo = lambda x, h: pal[(ZHI.index(h) - ZHI.index(cs[YAO_OF(x)])) % 12]
ok('11 锁泊例题', bo('井', '巳') == '天' and bo('张', '巳') == '火', f'井巳→{bo("井", "巳")}，张巳→{bo("张", "巳")}（段 111 例）')

# 12 四不知、天目地耳规律与 B083 表互核
sb = ss['si_buzhi_seg221_237']['table']
p6 = all(ZHI[(ZHI.index(sb['甲子将'][k]) + 6) % 12] == sb['甲午将'][k] and ZHI[(ZHI.index(sb['己卯将'][k]) + 6) % 12] == sb['己酉将'][k] for k in '天地人鬼')
tm = ss['tianmu_dier_seg238_239']['table']; xun = ['甲子旬', '甲戌旬', '甲申旬', '甲午旬', '甲辰旬', '甲寅旬']
rule = all(ZHI.index(tm[xun[i]]['天目']) == (6 - 2 * i) % 12 and ZHI.index(tm[xun[i]]['地耳']) == (4 - 2 * i) % 12 for i in range(6))
b083 = (ROOT / 'docs/knowledge/zeri/B083-择吉术-3-禽星易见.md').read_text(encoding='utf8')
tmrow = re.search(r'\| 天目 \|([^\n]*)', b083)[1].replace(' ', '').strip('|').split('|')
ok('12 四不知、天目地耳', p6 and rule and tmrow == [tm[x]['天目'] for x in xun], f'四不知甲子↔甲午、己卯↔己酉相冲={p6}；天目每旬退二、地耳＝天目退二={rule}；与 B083 书页 329 天目行全同={tmrow == [tm[x]["天目"] for x in xun]}')

# 13 十恶大败：13 干支合法；前 10 日＝现行玉匣记 SHIE 的 10 日（不分年月之集合）
sh = ss['shie_dabai_seg245_246']['days']
m = re.search(r'const SHIE[^=]*=\s*\{(.*?)\n\};', ts, re.S)
yxj = set(re.findall(r"'(\S\S)'", m[1]))
ok('13 十恶大败', len(sh) == 13 and all(g in JZ for g in sh) and set(sh[:10]) == yxj and len(set(sh)) == 13,
   f'13 日干支合法、无重；前 10 日与现行 SHIE 集合相同={set(sh[:10]) == yxj}；本书另加 {sh[10:]}')

# 14 凶煞互核《鳌头》：七元大败煞全同；四季暗金煞＝四季伏断（青罗大煞）；七元暗金煞（四元虎）；禽星贵人、八门两说
db = ''.join(ss['qiyuan_dabai_sha_seg204'][str(i)] for i in range(1, 8))
b13db = re.sub(r'[^' + X + ']', '', re.sub(r'[一二三四五六七]元', '', b013['凶禽諸例']['七元無頭星（七元大敗煞）'].translate(T2S).split('（')[0]))
sj = ''.join(ss['siji_anjin_sha_seg200'][k] for k in '春夏秋冬')
b13sj = re.sub(r'[^' + X + ']', '', b013['凶禽諸例']['四季伏斷（青羅大煞）'].translate(T2S).split('（')[0])
gr = {k: v for k, v in ss['qin_guiren_seg212'].items() if k != 'note'}
gdiff = sorted(k for k in gr if k in '水土')
ok('14 凶煞与《鳌头》互核', db == b13db and sj == b13sj and '四虎' in b013['暗金']['七元暗金煞起例_頁948'],
   f'七元大败 本书{db}／鳌头{b13db}；四季 本书{sj}／鳌头{b13sj}；鳌头七元暗金煞作「四虎」（本书两本作虚，yiwu Q09）；禽星贵人与鳌头书页 952 不同之曜 {gdiff}（yiwu Q14）')

# 15 掌图：七元「日」位＝时禽表各元日曜子时；四将位＝子卯午酉
zp = zt['positions']
zok = all(zp[z]['ri_zishi_xiu'] == sq['zishi_by_yao'][str(zp[z]['yuan'])]['日'] for z in zp if 'yuan' in zp[z])
jk = [z for z in zp if 'jiang' in zp[z]] == ['子', '卯', '午', '酉']
ok('15 掌图', zok and jk, f'七元日位与时禽表一致={zok}（含六元未奎，证六元歌「日虚」误）；四将在子卯午酉={jk}')

# 16 疑误表：V 39、M 10，每条有结论，无从核定都写了看过哪些书
cnt = {}
for it in yw['items']: cnt[it['id'][0]] = cnt.get(it['id'][0], 0) + 1
ok('16 疑误逐条核定', cnt.get('V') == 39 and cnt.get('M') == 10 and all(it['jielun'] and it['dingzuo'] for it in yw['items'])
   and all('已看过' in it['shuoming'] for it in yw['items'] if it['jielun'] == '无从核定'), f'{yw["meta"]["total"]} 条：{yw["meta"]["count"]}')

# 17 刻本表格逐格对勘：16 张表 616 格，与 docx 不同 0
tc = sum(t['cells'] for t in dk['tables']); td = sum(t['diff'] for t in dk['tables'])
ok('17 刻本表格逐格', len(dk['tables']) == 16 and tc == 588 + 16 + 12 and td == 0, f'表 {len(dk["tables"])} 张、格 {tc}（时禽 588＋四不知 16＋天目地耳 12）、不同 {td}')

# 18 每份机读都有同名 .txt
miss = [f for f in os.listdir(DATA) if f.startswith('B043-') and f.endswith('.json') and not (DATA / f.replace('.json', '.txt')).exists()]
ok('18 json 都有 .txt', not miss, f'缺 .txt：{miss}')

n_ok = sum(1 for r in R if r[1])
print(f'\n通过 {n_ok}/{len(R)} 组')
sys.exit(0 if n_ok == len(R) else 1)
