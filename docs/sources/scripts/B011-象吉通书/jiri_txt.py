# -*- coding: utf-8 -*-
"""B011-jiri.json → 同名 .txt 人读版，并做格式自检（干支合法、月份键齐、不重表）。

AI 录入整理；创始人 2026-12-06 授权默认审定。
用法：python3 -X utf8 -P -E jiri_txt.py <仓库根>
"""
import json
import sys
from pathlib import Path

GZ = {a + b for a, b in zip('甲乙丙丁戊己庚辛壬癸' * 6, '子丑寅卯辰巳午未申酉戌亥' * 5)}
MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']


def main():
    root = Path(sys.argv[1])
    src = root / 'docs/sources/data/B011-jiri.json'
    d = json.loads(src.read_text(encoding='utf-8'))
    out, bad, cells, seen = [], [], 0, set()
    out.append(f'# B011《象吉通书》逐月吉日表（{len(d["表"])} 张；由 B011-jiri.json 生成，AI 录入整理；创始人 2026-12-06 授权默认审定）')
    out.append(f'# {d["说明"]}；字形校正：{d["字形校正"]}；段号：{d["段号"]}')
    for t in d['表']:
        key = (t['册'], t['段'])
        assert key not in seen, key
        seen.add(key)
        assert set(t['months']) <= set(MON), key
        out.append(f'\n## {t["册"]} {t["段"]} 卷{t["卷"]} {t["篇名"]}' + ('' if t['月份齐全'] else '（月份不全）'))
        for m in MON:
            main_ = t['months'].get(m, [])
            ext = t['extra'].get(m, [])
            for g in main_ + ext:
                cells += 1
                if g not in GZ:
                    bad.append((key, m, g))
            if main_ or ext:
                out.append(f'  {m}月：{" ".join(main_)}' + (f'　外：{" ".join(ext)}' if ext else ''))
        if t['通用']:
            out.append('  通用：' + ' '.join(t['通用']))
            bad += [(key, '通用', g) for g in t['通用'] if g not in GZ]
        for z in t['宜忌注']:
            out.append('  注：' + z)
    (root / 'docs/sources/data/B011-jiri.txt').write_text('\n'.join(out) + '\n', encoding='utf-8')
    print('表', len(d['表']), '月日格', cells, '不合法干支', len(bad), bad[:5])
    assert not bad


if __name__ == '__main__':
    main()
