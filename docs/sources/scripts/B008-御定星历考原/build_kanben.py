# B008 国图藏写本第 3 册（卷四）× 四库本转录 对勘结果机读化：读 books/B008/kanben-1..3.md 的半页覆盖表与异文表，
# 输出 docs/sources/data/B008-kanben-juan4.json 与同名 .txt。check.py 据此核 42 页／76 半页／段 401–532 全覆盖、异文逐条有结论。
# 用法（仓库根目录）：python -X utf8 -P -E docs/sources/scripts/B008-御定星历考原/build_kanben.py
import json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..'))
B = os.path.join(ROOT, 'docs/sources/books/B008')
halves, variants = {}, []
for part in (1, 2, 3):
    md = open(os.path.join(B, f'kanben-{part}.md'), encoding='utf8').read()
    for line in md.split('\n'):
        c = [x.strip() for x in line.split('|')][1:-1]
        if len(c) == 7 and re.fullmatch(r'H\d+', c[0]):
            nums = [int(x) for x in re.findall(r'\d{3}', c[4])]
            halves[c[1]] = {'h': c[0], 'img': c[1], 'head6': c[2], 'tail6': c[3], 'seg': [min(nums), max(nums)], 'seg_text': c[4],
                            'state': '已对勘', 'note': c[6], 'file': f'kanben-{part}.md'}
        elif len(c) == 7 and re.fullmatch(r'\d+', c[0]) and ('H' in c[1]):
            variants.append({'no': f'K{len(variants) + 1}', 'file': f'kanben-{part}.md', 'seq': int(c[0]), 'where': c[1], 'seg': c[2],
                             'kanben': c[3], 'zhuanlu': c[4], 'lei': c[5], 'jielun': re.sub(r'\*\*', '', c[6])})
assert len(halves) == 76, len(halves)
pages = []
for n in range(1, 43):
    if n in (1, 42):
        pages.append({'pdf': n, 'halves': [{'img': f'p{n:02d}', 'state': '封面' if n == 1 else '封底', 'note': '素封，中有「中华古籍保护」水印' if n == 1 else ''}]})
        continue
    hs = []
    for t in 'ab':
        k = f'p{n:02d}{t}'
        hs.append(halves.get(k) or {'img': k, 'state': '空白', 'note': '无字（只透出对页印影与水印）'})
    pages.append({'pdf': n, 'halves': hs})
out = {
    'book': 'B008《御定星历考原》卷四 刻本（国图藏写本第 3 册）对勘',
    'mark': 'AI 录入整理；创始人 2026-12-06 授权默认审定',
    'file': 'NLC892-412000003528-227906_御定星曆考原_第3冊.pdf', 'bytes': 12781536,
    'sha256': '13e84f056a1ded1048c96c2678a267e65364976b24fa4e6e9070ba42c97e522f',
    'layout': 'PDF 第 1、42 页封面封底；第 2–41 页对开，右半 a 先读、左半 b 后读；正文 p02b–p40a 共 76 半页（H1–H76），p02a、p40b、p41a、p41b 空白',
    'base': '底本 A＝创始人交付 docx（四库本简体电子转录）段 401–533；校本 B＝本册',
    'pages': pages, 'variants': variants,
}
json.dump(out, open(os.path.join(ROOT, 'docs/sources/data/B008-kanben-juan4.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
txt = [out['book'], out['mark'], f"文件：{out['file']}（{out['bytes']} 字节，sha256 {out['sha256']}）", out['layout'], out['base'], '', '一、逐页覆盖（PDF 页｜半页｜状态｜H｜段｜首 6 字…末 6 字｜备注）']
for p in pages:
    for h in p['halves']:
        txt.append(f"{p['pdf']:>2}｜{h['img']}｜{h['state']}｜{h.get('h', '')}｜{h.get('seg_text', '')}｜{h.get('head6', '')}…{h.get('tail6', '')}｜{h.get('note', '')}")
txt += ['', f'二、异文 {len(variants)} 条（编号｜位置｜段｜刻本作｜转录本作｜类别｜结论）']
for v in variants:
    txt.append(f"{v['no']}｜{v['where']}｜{v['seg']}｜{v['kanben']}｜{v['zhuanlu']}｜{v['lei']}｜{v['jielun']}")
open(os.path.join(ROOT, 'docs/sources/data/B008-kanben-juan4.txt'), 'w', encoding='utf8').write('\n'.join(txt) + '\n')
print('pages', len(pages), 'halves', len(halves), 'variants', len(variants))
