"""把上卷整理稿（docs/knowledge/zeri/B079-上卷.md）里尚未机读的占候小表抽成 docs/sources/data/B079-v1-zhanhou.json（S4）。
表格本身已逐格对图（2026-12-14 复核，见 books/B079/yiwu-v1.md），本脚本只做 md → json 转写，表内「核定 V1-n」照留。
python -X utf8 v1_tables.py；之后跑 json2txt.py 生成同名 .txt。AI 录入整理；创始人 2026-12-06 授权默认审定。"""
import json, pathlib, re
R = pathlib.Path(__file__).resolve().parents[4]
md = (R / 'docs/knowledge/zeri/B079-上卷.md').read_text(encoding='utf-8').splitlines()
# 表起始行前的标题片段 → (表名, 原书页)；分野、节气、月令、覆盖清单、月令禁忌已另有 JSON 或不是原书表，不收
WANT = [('观北斗占雨', '观北斗占雨', 'p6左–p7左'), ('天地气升降', '天地气升降', 'p7右–左'),
        ('法一：', '以日管日·各管三日', 'p8左'), ('法二', '以日管日·各管五日', 'p8左–p9右'),
        ('六情占风雨失期', '六情占风雨失期', 'p12左'), ('八节九宫', '八节九宫分野', 'p12左–p13右'),
        ('按旬首所在旬', '占六甲风雨', 'p13右–p14右'), ('总论：气似云', '每月朔日占气', 'p14右–左'),
        ('朝暮占霞', '朝暮占霞', 'p14左–p15右'), ('占流星', '占流星', 'p15右–左'), ('正月朔日占风', '正月朔日占风', 'p27右')]
out = {'_meta': {'source': '《臞仙肘后神枢》上卷「握天枢」宣明乾象章、承乾符应章占候小表（明成化壬辰 1472 余庆书堂刊本影像，臞仙肘後神樞1.pdf）',
                 'status': 'AI 录入整理；创始人 2026-12-06 授权默认审定',
                 'built_by': 'docs/sources/scripts/B079-臞仙肘后神枢/v1_tables.py（由整理稿表格转写；各格已对图）'}}
prev = ''; i = 0
while i < len(md):
    line = md[i]
    if line.startswith('|'):
        rows = []
        while i < len(md) and md[i].startswith('|'):
            cells = [c.strip() for c in md[i].strip('|').split('|')]
            if not all(re.fullmatch(r'-+', c) for c in cells): rows.append(cells)
            i += 1
        hit = next((w for w in WANT if w[0] in prev), None)
        if hit:
            out[hit[1]] = {'page': '1.pdf ' + hit[2], 'columns': rows[0], 'rows': rows[1:]}
        continue
    if line.strip(): prev = line
    i += 1
missing = [w[1] for w in WANT if w[1] not in out]
assert not missing, missing
n = {k: len(v['rows']) for k, v in out.items() if k != '_meta'}
out['_meta']['counts'] = n
(R / 'docs/sources/data/B079-v1-zhanhou.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
print(n, sum(n.values()))
