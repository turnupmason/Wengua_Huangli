# B050 上册 s1 段（PDF 1–150）：把五个页段的看图录文（B050-s1-gen/P1…P5 生成的 tables.json）并成 docs/sources/data/B050-s1-*.json。
# usage: python B050-s1-merge.py OUTDIR   （OUTDIR 下有 P1/ … P5/tables.json）
# 之后运行 B050-s1-check.py 自检并生成同名 .txt。
import json, sys
from pathlib import Path

OUT = Path(sys.argv[1])
DATA = Path(__file__).resolve().parents[2] / 'data'
REVIEW = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
SRC = '天星居士《剋择讲义注解》上册（进源书局；台账 B050），PDF 1–150（目录、第一期书页 1–126）'
NOTE = ('逐格看图录入（PyMuPDF 2.2 倍整页、3.2 倍半页、4.5 倍裁图）；cells 照原印，一格多值以「、」分隔，空格为 ""；'
        'monthly 表 cols 为正月（寅月）至十二月；printed 记原印疑误：printed＝原印、read＝应读作、why＝依据；note 为表下注语概括。')

FILES = {
    'mulu': ('目录（全书十一期篇名与书页）', ['mulu']),
    'jichu': ('第一期基础表：干支、五行、纳音、遁法、节气、合、禄马贵人、长生、冲刑杀、回头贡杀、箭刃（书页 1–59）', None),
    'dingju': ('吉凶神定局 60 命×17 栏（书页 59–65）', ['dingju']),
    'hunyin': ('婚姻全章：六礼与嫁娶乾坤二造忌例、纳采周堂、嫁娶便例要诀、阳气阴胎、六礼忌例、明星、协纪二十条、女命十二支日、槟榔杀、人隔（书页 66–90）', [
        'liuli-qiankun-68', 'liuli-qiankun-70', 'liuli-qiankun-72', 'liuli-qiankun-74', 'liuli-qiankun-75', 'jiaqu-qiankun-76',
        'nacai-zhoutang-da', 'nacai-zhoutang-xiao', 'bianli-nan-gan', 'bianli-nan-zhi', 'bianli-nv-gan', 'bianli-nv-zhi',
        'yangqi-yintai', 'liuli-ji-80', 'loujingou-shi', 'mingxing-qili', 'mingxing-jishi', 'liuli-ji-83', 'liuli-ji-84',
        'liuli-ji-84-list', 'xieji-20', 'nvming-zhi-ri', 'binlang-ri', 'binlang-yue', 'renge-ri']),
    'jili': ('裁衣合帐、冠笄、整容剃头、安床各忌例与周堂、埋儿、安床凶方、阳气阴胎日冲、男女宫、天嗣（书页 91–116）', [
        'caiyi-qiankun', 'caiyi-28xiu', 'caiyi-jili', 'caiyi-jili-2', 'huoxing-caiyi', 'guanji-qiankun', 'guanji-jili',
        'zhengrong-qiankun', 'zhengrong-jili', 'anchuang-qiankun', 'maier-xiu', 'maier-shi', 'anchuang-xiongfang',
        'yangqi-yintai-richong', 'jianv-mingpan', 'tiansi-fanchong', 'anchuang-jili-1', 'anchuang-jili-2', 'anchuang-jili-3',
        'anchuang-jili-4', 'anchuang-jili-5', 'anchuang-zhoutang']),
    'liushen': ('女命六神：偏印制化、起六神对照表、例课、五合不论（书页 102、117–126）', [
        'nvming-liushen', 'jiaqu-liushen-like', 'wuhe-bulun']),
}
SKIP = {'taishen-recheck'}  # 胎神已有 B050-taishen.json，复核结论记在 books/B050/s1.md，不重复建表

tabs, seen = {}, set()
for p in ['P1', 'P2', 'P3', 'P4', 'P5']:
    for t in json.loads((OUT / p / 'tables.json').read_text(encoding='utf-8'))['tables']:
        tid = t['id'].removeprefix('p5-')
        if tid == 'nvming-liushen' and p == 'P5':
            tid = 'nvming-liushen-duizhao'
        if tid in SKIP or (p == 'P2' and tid in ('luyuan', 'jinlu')):  # 书页 32 两表 P1 为本段，P2 越界补看，以 P1 为准
            continue
        assert tid not in tabs, tid
        t['id'] = tid; t['segment'] = p
        tabs[tid] = t
FILES['liushen'][1].insert(1, 'nvming-liushen-duizhao')

used = set()
for name, (title, ids) in FILES.items():
    if ids is None:
        ids = [i for i, t in tabs.items() if t['segment'] in ('P1', 'P2') and i not in ('mulu', 'dingju')]
    used |= set(ids)
    doc = {'_source': SRC, '_title': title, '_review': REVIEW, '_note': NOTE,
           'tables': [{k: v for k, v in tabs[i].items() if k != 'segment'} for i in ids]}
    (DATA / f'B050-s1-{name}.json').write_text(json.dumps(doc, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(name, len(ids))
left = set(tabs) - used
assert not left, left
