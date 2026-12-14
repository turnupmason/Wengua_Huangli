# B043 对勘：把四个子任务（按「对勘子任务说明.md」逐页看图对勘）写出的 p001-030 / p031-056 / p057-083 / p084-110 四个 JSON
# 合并成仓库里的 docs/sources/data/B043-duikan.json（之后 build.py 只读这一份，草稿区不留唯一副本）。
# 运行（仓库根目录）：python -X utf8 -P -E "docs/sources/scripts/B043-禽星易见/merge_collate.py" <草稿区 collate 目录>
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import json, sys, glob, os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
src = sys.argv[1]
out = {'pages': [], 'variants': [], 'missing_text': [], 'figures': [], 'tables': []}
for f in sorted(glob.glob(os.path.join(src, 'p*.json'))):
    d = json.load(open(f, encoding='utf8'))
    for k in out:
        out[k] += d[k]
out['pages'].sort(key=lambda p: p['pdf'])
assert [p['pdf'] for p in out['pages']] == list(range(1, 111)), '页数不是 1–110'
out['variants'].sort(key=lambda v: (v['pdf'], v['line']))
for i, v in enumerate(out['variants'], 1):
    v['id'] = f'B043-V{i:02d}'
meta = {
    'ledger': 'B043',
    'what': '底本 禽星易见.docx（281 段）与《四库全书珍本初集》影印文渊阁本（NTUT-9910016158_禽星易見.pdf，110 页）逐页对勘',
    'by': 'Claude（AI），2026-12-14；四个子任务分页段看图（1.5 倍整页，小字 2.5–9 倍放大），主任务抽核 p19、p42、p65',
    'review': 'AI 录入整理；创始人 2026-12-06 授权默认审定',
    'rule': '不记纯繁简与通行异体（断/㫁、凶/㐫、於/于等）；宿名写法、误脱衍倒、小注大字混、表格格子一律记',
    'locator': 'pdf = PDF 页（1 起）；正文叶 n 前半＝PDF 2n+7、后半＝PDF 2n+8（叶一＝PDF 9–10，叶五十＝PDF 107–108）；提要叶一＝PDF 5–6、叶二＝PDF 7–8；line＝该半叶从右数第几行；seg＝docx 段号（同 books/B043.md）',
}
json.dump({'meta': meta, **out}, open(ROOT / 'docs/sources/data/B043-duikan.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print({k: len(v) for k, v in out.items()})
