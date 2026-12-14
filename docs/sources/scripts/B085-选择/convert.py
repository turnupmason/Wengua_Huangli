# B085《选择》机读表统一格式（STANDARD S4）：tsv／jsonl → 同名 .json＋.txt；知识库里只有 Markdown 的小表 → B085-buzhuan.json＋.txt。
# 运行（仓库根目录）：python -X utf8 "docs/sources/scripts/B085-选择/convert.py"
# 原 tsv／jsonl 照旧保留（apps/huangli/server/data/B085-zhishi-720.jsonl、duizhao_build.py、shichen-heikan 等仍读它们），
# json 与之逐行逐格相同（check.py 第 A 项核）；以后改录文先改 tsv／jsonl，再跑本脚本。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import csv
import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
ROOT = Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
KB = ROOT / 'docs/knowledge/zeri/B085-选择.md'
REVIEW = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
BOOK = '《选择》（古今图书集成术数丛刊，郑同点校，华龄出版社 2008；台账 B085；书页＝PDF 页−5）'
NL = chr(10)
SRC = {
    'renshen': ('扁鹊子午经各种人神、时忌表', 'p008–p009'), 'fangzhong-yuesu': ('元女房中经王相日、月宿日', 'p010'),
    'baiheiyue': ('宿曜经白黑月十五日名', 'p014–p018'), 'qiyao': ('宿曜经七曜直日宜忌、诸国名、甘露金刚峰罗刹日', 'p012–p013、p026–p028'),
    'xiuyao-28su': ('宿曜经二十七（八）宿所为吉凶、七种宿、宫位、裁衣', 'p011–p025'),
    'zhuyue-60': ('臞仙逐月吉凶日 60 日 × 12 月', 'p031–p035'), 'dingshi': ('定时吉凶：时家黄黑道、贵人、禄马、截路空亡、旬空', 'p036–p038'),
    'nianfang': ('年方吉凶神（按年干支）', 'p039–p044'), 'yuefang': ('月方吉凶神、胎神、六畜', 'p040–p048、p061–p062'),
    'jiugong-yueli': ('大小月建、官符、独火、血刃、丘公暗刀煞（年组 × 月，九宫）', 'p048–p060'), 'tiangang-shi': ('天罡制凶方吉时', 'p063'),
    'zhiri-jixiong': ('直日吉神、凶神逐名宜忌与别名', 'p064–p072'), 'tianyun-720': ('天运星煞直日之图逐条（月首、建除组、逐日吉凶神）', 'p073–p161'),
    'tianyun-header': ('天运星煞直日之图各月月首表', 'p073–p155'), 'tianyun-rules': ('由天运图归纳的神煞排法（整理者推，注可靠度）', 'p073–p161'),
    'zhishi-720': ('天运星煞直时傍图 60 日 × 12 时', 'p161–p181'), 'zeri-duanli': ('卷四择日断例逐用事宜忌（227 用事＋规则、时神）', 'p182–p211'),
    'juan4-tables': ('卷四各小表与图', 'p182–p211'), 'lixue-720': ('卷五薛凤祚《历学会通·中法选择部》12 月 × 60 日宜、不宜', 'p212–p253'),
    'chaizi-bihua': ('拆字：笔画配五行、干支、六神、八卦', 'p272–p295'), 'chaizi-zili': ('拆字字例', 'p272–p295'),
    'huntian-najia': ('浑天甲子定局（八宫纳甲）', 'p305'), 'houtian-shifang': ('后天时方 60 日 × 12 时', 'p306–p314'),
}


def write(path, obj, lines):
    open(path, 'w', encoding='utf-8', newline=NL).write(json.dumps(obj, ensure_ascii=False, indent=1) + NL)
    open(path.with_suffix('.txt'), 'w', encoding='utf-8', newline=NL).write(NL.join(lines) + NL)


def head(name, desc, pages, src):
    return {'_source': f'{BOOK} {desc}（PDF {pages}）', '_review': REVIEW, '_from': f'由 {src} 逐行转出（原文件保留，代码与旧脚本仍读它）；生成脚本 docs/sources/scripts/B085-选择/convert.py'}


n = 0
for key, (desc, pages) in SRC.items():
    tsv, jsl = D / f'B085-{key}.tsv', D / f'B085-{key}.jsonl'
    if tsv.exists():
        rows = list(csv.reader(open(tsv, encoding='utf-8'), delimiter='\t'))
        cols, body = rows[0], rows[1:]
        assert all(len(r) == len(cols) for r in body), key
        obj = {**head(key, desc, pages, tsv.name), 'columns': cols, 'rows': [dict(zip(cols, r)) for r in body]}
        txt = [f'# B085-{key}：{desc}（PDF {pages}）', f'# {REVIEW}；机读版 B085-{key}.json；原始录文 {tsv.name}', '\t'.join(cols)] + ['\t'.join(r) for r in body]
    else:
        body = [json.loads(l) for l in open(jsl, encoding='utf-8') if l.strip()]
        obj = {**head(key, desc, pages, jsl.name), 'rows': body}
        txt = [f'# B085-{key}：{desc}（PDF {pages}）', f'# {REVIEW}；机读版 B085-{key}.json；原始录文 {jsl.name}']
        for r in body:
            txt.append('；'.join(f'{k}：{"、".join(map(str, v)) if isinstance(v, list) else json.dumps(v, ensure_ascii=False) if isinstance(v, dict) else v}' for k, v in r.items()))
    write(D / f'B085-{key}.json', obj, txt)
    n += 1

# 知识库里只有 Markdown 的表 → 补机读（表名、PDF 页、在知识库中的标题与表头前缀）
BU = [
    ('太乙经·天一（贵人）昼夜所在', 'p006', '天一（贵人）昼夜所在', '| 日干 |'),
    ('扁鹊子午经·主司（五行配脏腑）', 'p008', '主司（五行配脏腑）', '| 方位干 |'),
    ('扁鹊子午经·主命（本命五行与行年同行之禁）', 'p008', '主命（本命五行与行年五行相同时之禁）', '| 命 |'),
    ('宿曜经·三九秘宿（当日所值宜忌）', 'p011', '序三九秘宿品第三', '| 当日所值 |'),
    ('宿曜经·秘密杂占（被犯之应）', 'p013–p014', '秘密杂占品第五', '| 被犯 |'),
    ('宿曜经·七种宿', 'p022–p023', '七种宿（书页 17–18', '| 类 |'),
    ('宿曜经·行动禁闭法', 'p023', '行动禁闭法', '| 方向 |'),
    ('宿曜经·三九秘要法（命业胎九位）', 'p024–p025', '三九秘要法', '| 组 |'),
    ('宿曜经·三九秘要法（落位宜忌）', 'p024–p025', '三九秘要法', '| 落位 |'),
    ('宿曜经·择太白所在八方', 'p028–p029', '择太白所在八方', '| 日 |'),
    ('臞仙·紫微鸾驾帝星值日', 'p038', '定时吉凶（书页 31–33', '| 帝星 |'),
    ('臞仙·丙丁独火（年→正月所在）', 'p055', '火星类', '| 年 |'),
    ('臞仙·饥渴血刃', 'p059', '血刃类', '| 年 |'),
    ('臞仙·四季伤胎煞方', 'p061', '六甲胎神、四季伤胎煞方', '| 季 |'),
    ('臞仙·五痕（大月、小月）', 'p072', '五帝死日、十隔、五离、五痕', '| 痕 |'),
    ('择日断例·医药类逐日人神', 'p200', '医药类', '| 日 | 部位 |'),
    ('选择杂录·地支表', 'p263–p265', '卷七 选择杂录', '| 地支 |'),
    ('拆字·序（位置）', 'p272', '序（p272）', '| 位置 |'),
    ('拆字·指迷赋（八宫）', 'p272–p273', '指迷赋', '| 宫 |'),
    ('拆字·指迷赋（本命）', 'p272–p273', '指迷赋', '| 本命 |'),
    ('拆字·相字心易（身份）', 'p282', '相字心易、辨字式', '| 身份 |'),
    ('拆字·疾病（笔多）', 'p286', '疾病（p286）', '| 笔多 |'),
    ('拆字·六神笔法', 'p288', '六神笔法、六神主事', '| 笔形 |'),
    ('拆字·五行体格式', 'p290', '五行体格式', '| 五行 |'),
    ('拆字·起六神卦诀', 'p291', '起六神卦诀', '| 日干 |'),
    ('拆字·点位', 'p292–p294', '木式、火式、土式、金式、水式', '| 点位 |'),
    ('拆字·六神形式（第二组）', 'p295', '六神形式（第二组）', '| 六神 |'),
    ('拆字·八卦辨', 'p295', '八卦辨（p295）', '| 笔形 |'),
    ('拆字·诸神对应的字形', 'p296', '诸神对应的字形', '| 星神 |'),
    ('拆字·写字时的外应', 'p302', '写字时的外应', '| 情形 |'),
    ('五行四季旺相休囚', 'p303', '旺相休囚', '| |'),
    ('八卦性情与取象', 'p303–p304', '八卦性情与取象', '| 卦 |'),
    ('六十甲子纳音', 'p304', '六十甲子纳音', '| 干支 |'),
    ('拆字·寿数法（四言独步）', 'p316', '寿数法（四言独步所载）', '| 条件 |'),
    ('拆字·五言作用歌（末笔）', 'p316–p317', '五言作用歌', '| 末笔 |'),
    ('拆字·寿数第二法', 'p318', '寿数第二法', '| 笔画数 |'),
]
L = KB.read_text(encoding='utf-8').split(NL)
cells = lambda s: [c.strip() for c in s.strip().strip('|').split('|')]  # noqa: E731
tabs, txt = [], [f'# B085-buzhuan：《选择》中只在知识库以 Markdown 表录出的小表，转为机读（{len(BU)} 张）', f'# {REVIEW}；机读版 B085-buzhuan.json；表格内容来自 docs/knowledge/zeri/B085-选择.md 对应小节（原整理逐页看图录入）']
for name, pdf, heading, prefix in BU:
    h = next(i for i, l in enumerate(L) if l.startswith('#') and heading in l)
    i = next(i for i in range(h, len(L)) if L[i].startswith(prefix) and i + 1 < len(L) and set(L[i + 1].replace('|', '').strip()) <= set('-: '))
    cols = cells(L[i])
    j, rows = i + 2, []
    while j < len(L) and L[j].startswith('|'):
        r = cells(L[j])
        assert len(r) == len(cols), (name, L[j])
        rows.append(r)
        j += 1
    tabs.append({'table': name, 'pdf': pdf, 'kb_line': i + 1, 'columns': cols, 'rows': rows})
    txt += ['', f'## {name}（PDF {pdf}）', '\t'.join(cols)] + ['\t'.join(r) for r in rows]
write(D / 'B085-buzhuan.json', {'_source': f'{BOOK} 各卷小表（Markdown → 机读）', '_review': REVIEW, '_from': '生成脚本 docs/sources/scripts/B085-选择/convert.py；kb_line＝知识库行号', 'tables': tabs}, txt)
print(f'ok：{n} 份 tsv/jsonl → json+txt；补机读 {len(tabs)} 张小表，{sum(len(t["rows"]) for t in tabs)} 行')
