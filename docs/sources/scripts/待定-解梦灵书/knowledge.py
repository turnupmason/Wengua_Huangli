# -*- coding: utf-8 -*-
"""《解梦灵书》（待定编号）知识库生成：docs/knowledge/minsu/待定-解梦灵书-梦象.md、-卷二杂占.md。

AI 录入整理；创始人 2026-12-06 授权默认审定。
先跑 build.py（生成 data/待定-解梦灵书-meng.json、-tuti.json），再跑本脚本：
  python3 -X utf8 -P -E knowledge.py [输出目录]
与 B097《周公解梦》逐句对照：繁转简（借 B013 脚本的 t2s 表再补字）后取最相近的一句，
同句＝完全相同，近句＝相似度≥0.70，其余记「无对应」。
"""
import collections, difflib, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / 'docs/sources/scripts/B013-B008-B069等-鳌头考原乌兔'))
from t2s import t2s as _t2s  # noqa: E402

TR = ROOT / 'docs/sources/books/待定-解梦灵书/tr'
DATA = ROOT / 'docs/sources/data'
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'docs/knowledge/minsu'
MARK = 'AI 录入整理；创始人 2026-12-06 授权默认审定。'

EXTRA = ('魚鱼 雲云 遷迁 樹树 燒烧 懷怀 橋桥 飲饮 髮发 衆众 鏡镜 鬪斗 夢梦 姦奸 罵骂 脩修 達达 請请 糞粪 騎骑 麥麦 積积 穩稳 樓楼 '
         '鷄鸡 鵝鹅 龜龟 駕驾 銀银 舉举 萬万 擔担 權权 賜赐 貧贫 驢驴 鴨鸭 鎖锁 網网 錦锦 劍剑 筆笔 釵钗 釧钏 菓果 變变 喚唤 國国 '
         '負负 臣臣 霧雾 電电 曠旷 聖圣 誦诵 羅罗 親亲 賀贺 薦荐 鬧闹 兎兔 趕赶 窺窥 鐺铛 紙纸 鶴鹤 牽牵 蝦虾 紅红 臺台 籠笼 毀毁 '
         '恥耻 鐵铁 峯峰 巒峦 嶮险 賣卖 遶绕 話话 廟庙 頂顶 腦脑 鑿凿 飯饭 發发 謁谒 聰聪 擡抬 獲获 屍尸 爛烂 汚污 穢秽 較较 監监 '
         '繫系 罰罚 圍围 鴛鸳 鴦鸯 綬绶 襪袜 幃帏 簾帘 陳陈 鉞钺 蔭荫 隊队 譽誉 綵彩 絹绢 棗枣 餅饼 饅馒 鳳凤 鴉鸦 獅狮 曉晓 頒颁 '
         '竪竖 墮堕 戰战 應应 靂雳 懼惧 數数 礎础 巖岩 濤涛 洶汹 湧涌 瀾澜 淵渊 荊荆 滯滞 濟济 薩萨 畫画 欽钦 責责 賽赛 齋斋 蘊蕴 '
         '悶闷 術术 亞亚 試试 禿秃 謀谋 躰体 濃浓 腸肠 稱称 記记 員员 饑饥 淚泪 歡欢 響响 藥药 轎轿 嘔呕 膿脓 歸归 詈詈 懼惧 訊讯 '
         '賤贱 纏缠 燭烛 聽听 選选 廣广 壇坛 層层 結结 樑梁 棄弃 醜丑 視视 疊叠 東东 隣邻 險险 墜坠 濁浊 虜虏 攢攒 簑蓑 澤泽 緋绯 '
         '藍蓝 綠绿 蟻蚁 氈毡 縛缚 鍋锅 檢检 甕瓮 團团 圓圆 搖摇 鋸锯 鍬锹 钁镢 驅驱 箒帚 鋒锋 寵宠 賞赏 傘伞 冑胄 護护 鎗枪 觀观 '
         '硯砚 陣阵 藝艺 環环 鉛铅 繒缯 綾绫 紡纺 績绩 鈿钿 愛爱 毆殴 嬌娇 窓窗 歛敛 楓枫 蘭兰 蘆芦 堦阶 釋释 漁渔 燈灯 寬宽 獻献 '
         '喬乔 麵面 麴曲 儉俭 設设 餳饧 蘿萝 蔔卜 塩盐 鸚鹦 鵡鹉 鵲鹊 鳩鸠 鴿鸽 鶯莺 啣衔 勢势 羆罴 駱骆 觧解 驛驿 馳驰 駿骏 駑驽 '
         '駒驹 騾骡 鈍钝 鱉鳖 豐丰 鯉鲤 搶抢 煑煮 釣钓 蟇蟆 蠏蟹 螄蛳 蝸蜗 戲戏 闘斗 乱乱 学学 着着')
M2 = dict(p for p in (x for x in EXTRA.split()) if len(p) == 2)
def t2s(s): return ''.join(M2.get(c, c) for c in _t2s(s))

meng = json.load(open(DATA / '待定-解梦灵书-meng.json', encoding='utf8'))['entries']
tuti = json.load(open(DATA / '待定-解梦灵书-tuti.json', encoding='utf8'))['entries']
b097 = json.load(open(DATA / 'B097-zhougong.json', encoding='utf8'))['entries']
B097_JU = [e['ju'] for e in b097]

def best(ju):
    s = t2s(ju)
    if s in B097_JU: return '同', s
    m = difflib.get_close_matches(s, B097_JU, n=1, cutoff=0.70)
    return ('近', m[0]) if m else ('', '')

for e in meng:
    e['b097'], e['b097ju'] = best(e['ju'])

# ---------------------------------------------------------------- 梦象.md
def meng_md():
    L = [
        '# 《解梦灵书》卷一 · 梦象断语与日梦图题（待定编号）',
        '',
        f'> {MARK}整理：Claude，2026-12-14，逐叶看图录文（PDF p02L–p37R）。',
        '> 底本：留耕堂新刻《解夢靈書》（書林楊玉琳發行；卷端题「新鐫徽郡原板解夢全書」），京都大学近衞文庫藏本（8-80），PDF 63 页。'
        '盘点与逐叶覆盖见 [docs/sources/books/待定-解梦灵书.md](../../sources/books/待定-解梦灵书.md)；逐叶录文 `docs/sources/books/待定-解梦灵书/tr/`；'
        '机读 `docs/sources/data/待定-解梦灵书-meng.json`（每句带页、行、上下句、存疑字）与 `-tuti.json`。',
        '> 清代坊刻，公有领域；全文照录。〔X?〕为字迹漫漶、按字形推读的字。',
        '> 用途：后续「解梦」功能的传统断语底本（与 B097《周公解梦》七言本同一系，可互校）；本卷择日表（中栏）另见 `-zeri.json` 与规则候选，不在此重复。',
        '',
        '## 一、版式',
        '',
        '每半叶分三栏：上栏一图，图右、图左各一题（先按六十甲子「某日夢…主…」，后按建除十二日，再后为「夢某者主…」）；'
        '中栏为择日表（逐月出行吉日等四十余表）；下栏为七言梦象断语，每行上下两句。下栏 28 篇，篇名作「○夢某某篇第N」'
        '（第十七篇刻「○船車遊行篇第十七」，无「夢」字）。',
        '',
        '## 二、篇目与 B097 对照',
        '',
        '对照口径：灵书句繁转简后与 B097（`data/B097-zhougong.json`，988 条）逐句比，「同」＝字字相同，「近」＝相似度≥0.70（多为一二字异文），其余为 B097 未收。',
        '',
        '| 篇 | 篇名 | 起页 | 句数 | 同 B097 | 近 B097 | B097 未收 |',
        '|---|---|---|---|---|---|---|',
    ]
    by = collections.OrderedDict()
    for e in meng: by.setdefault((e['pian'], e['pianName']), []).append(e)
    tot = collections.Counter()
    for (no, name), es in by.items():
        c = collections.Counter(e['b097'] for e in es)
        tot.update(c); tot['n'] += len(es)
        L.append(f"| {no} | 夢{name}篇 | {es[0]['page']} | {len(es)} | {c['同']} | {c['近']} | {c['']} |")
    L.append(f"| 合计 | 28 篇 | | {tot['n']} | {tot['同']} | {tot['近']} | {tot['']} |")
    L += ['', 'B097 门名与灵书篇名大体一一相当（B097「帝王文武呼召」≈灵书「呼召觀見」，「垢污沐浴凌辱」≈「沐浴廁穢」，「被害斗伤打骂」≈「殺鬪罵辱」等），'
          '灵书多出约三分之一句子；B097 是同一系的删并整理本。逐句对照见下（「B097」列给出 B097 原句）。', '']
    L += ['## 三、与 B086《解梦大全》对照（主题层面）', '',
          'B086 是现代西方释梦百科（中译本），断语方式不同：灵书逐象断吉凶、应事（得财、官事、口舌、疾病），B086 讲心理成因与学派解释，不断吉凶。'
          '下表按 B086 列出的「典型梦」统计灵书同类句数，供做「传统／现代」两栏卡片（B086 页码见 `knowledge/minsu/B086-解梦大全.md` 第二、九节）。', '',
          '| 典型梦（B086） | B086 说法（转述） | 灵书同类句（举例） | 灵书句数 |', '|---|---|---|---|']
    themes = [('飞行', '自由、凌驾、希望（荣格：挣脱束缚）', '飛'), ('坠落', '焦虑、失控', '墮|墜|落井|落水'), ('牙齿', '失控、失去能力或形象焦虑', '齒|牙'),
              ('死亡', '转变、结束旧阶段', '死'), ('水', '情感、潜意识', '水'), ('火', '创伤、激情', '火'), ('蛇', '多义：性、治愈、威胁', '蛇')]
    for t, say, pat in themes:
        hit = [e for e in meng if re.search(pat, e['ju'])]
        L.append(f"| {t} | {say} | {'；'.join(e['ju'] for e in hit[:3])} | {len(hit)} |")
    L += ['']
    L += ['## 四、梦象断语全录（按篇，书序）', '']
    for (no, name), es in by.items():
        L += [f"### 第{no}篇　夢{name}篇（{es[0]['page']}起，{len(es)} 句）", '', '| 页行 | 原句 | B097 |', '|---|---|---|']
        for e in es:
            d = f"（存疑：{'、'.join(e['doubt'])}）" if e['doubt'] else ''
            b = f"{e['b097']}：{e['b097ju']}" if e['b097'] else '—'
            L.append(f"| {e['page']} {e['col']}{e['pos']} | {e['ju']}{d} | {b} |")
        L.append('')
    L += ['## 五、上栏图题全录（每半叶右题、左题）', '',
          '前段按六十甲子日（「甲子夢…」），后段按建除十二日，再后为「夢某者主…」，皆为「某日做梦主某事」之占；图为题意画。', '',
          '| 页 | 右题 | 左题 |', '|---|---|---|']
    pages = collections.OrderedDict()
    for t in tuti: pages.setdefault(t['page'], {})[t['side']] = t['ti'] + (f"（存疑：{'、'.join(t['doubt'])}）" if t['doubt'] else '')
    for p, v in pages.items(): L.append(f"| {p} | {v.get('右', '')} | {v.get('左', '')} |")
    L.append('')
    return '\n'.join(L), tot

# ---------------------------------------------------------------- 卷二杂占.md
def halves():
    out = collections.OrderedDict()
    for n in range(37, 63):
        cur = None
        for line in (TR / f'p{n:02d}.txt').read_text(encoding='utf8').splitlines():
            m = re.match(r'# (p\d\d[RL])', line)
            if m: cur = m.group(1); out[cur] = []; continue
            if cur: out[cur].append(line)
    return out

def order():
    seq = [f'p{n:02d}{s}' for n in range(37, 63) for s in 'RL']
    seq = seq[seq.index('p37L'):seq.index('p62R') + 1]
    # 装订错叶：p47L–p48R 与 p57L–p58R 两叶互换，按文义复原
    swap = {'p47L': 'p57L', 'p48R': 'p58R', 'p57L': 'p47L', 'p58R': 'p48R'}
    return [swap.get(h, h) for h in seq]

def juan2_md():
    H = halves()
    L = ['# 《解梦灵书》卷二 · 杂占全录（待定编号）', '',
         f'> {MARK}整理：Claude，2026-12-14，逐叶看图录文（PDF p37L–p62R）。底本同卷一（见 `待定-解梦灵书-梦象.md`）。',
         '> 卷端题「新刻徽郡原板夢學全書卷之二　書林楊玉林繡梓」，卷末「新鍥徽郡原板夢學全書卷之二終」（p62R）；p62L 空白。',
         '> 本卷 p47L–p48R 一叶与 p57L–p58R 一叶装订互换，下文已按文义复原次序（见盘点「页码对应」）。〔X?〕为推读字；［符］为符图（未摹，只记位置与用法）。',
         '> 内容属占梦、禳解、杂占（燈花、鴉鳴、眼跳、耳熱、噴嚏、見怪）、病占、节候历法、天文杂占、符咒；与择日相关的嫁娶周堂、納婿周堂、債不日、上官出行指掌、亡人掌中訣、'
         '求社日／梅雨／三伏／臘日等另录入 `data/待定-解梦灵书-zeri.json` 并对照现行规则（候选见 `docs/rules/candidates/待定-解梦灵书-buqi.md`）。', '',
         '## 一、篇目索引（按复原次序）', '', '| 半叶 | 本半叶起首的标题 |', '|---|---|']
    seq = order()
    for h in seq:
        heads = []
        for ln in H[h]:
            heads += re.findall(r'○([^｜○（]{2,14})', ln)
            m = re.match(r'\s*标题\s+(\S+)', ln)
            if m: heads.append(m.group(1))
        if heads: L.append(f"| {h} | {'、'.join(dict.fromkeys(heads))} |")
    L += ['', '## 二、逐叶全文（复原次序；上栏、下栏分列，下栏各行连写）', '']
    for h in seq:
        L.append(f'### {h}' + ('（装订错入，原在此处）' if h in ('p57L', 'p58R', 'p47L', 'p48R') else ''))
        L.append('')
        part, buf = None, []
        def flush():
            if part and buf:
                L.append(f'**{part}**：' + ''.join(buf) if part.startswith('下栏') else f'**{part}**：' + '　'.join(buf))
                L.append('')
        for ln in H[h]:
            m = re.match(r'(上栏|下栏|中栏|备注|复核)(（[^）]*）)?：?(.*)$', ln)
            if m:
                flush(); part, buf = m.group(1) + (m.group(2) or ''), ([m.group(3).strip()] if m.group(3).strip() else [])
                continue
            t = ln.strip()
            if not t: continue
            t = re.sub(r'^c\d+\s*', '', t) if part and part.startswith('下栏') else t
            buf.append(t)
        flush()
    return '\n'.join(L) + '\n'

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    md, tot = meng_md()
    (OUT / '待定-解梦灵书-梦象.md').write_text(md, encoding='utf8')
    (OUT / '待定-解梦灵书-卷二杂占.md').write_text(juan2_md(), encoding='utf8')
    print(f"梦象 {tot['n']} 句（同 B097 {tot['同']}，近 {tot['近']}，未收 {tot['']}）；图题 {len(tuti)}；卷二 {len(order())} 半叶 -> {OUT}")

if __name__ == '__main__':
    main()
