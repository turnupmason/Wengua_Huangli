r"""B083 附录机读表复核改正（2026-12-14，可重复跑）：
门光星（PDF 317，书 294）：2026-12-06 录作 29 格，复核 4 倍放大图（render.py 4 倍 PDF 317）：圈行实有 30 圈
（○○●●●○○●●●○○○●●●○○○●●●○○●●●○○○），字行只印 29 字（第 25–27 组只印两个「丫」），与 B007 卷三十五 p357 印本
30 字「白白丫丫丫白白人人人白白白丫丫丫白白白人人人白白丫丫丫白白白」相合；据本书圈行与 B007 改作 30 格。
改后小月第 n 日落第 n 格、大月第 n 日落第 31−n 格，白格日与现行 yuxiaji.ts MENGUANG_SMALL／MENGUANG_BIG 逐日相同（check.py C12）。
用法：python -X utf8 -P -E fix-fulu.py   之后重跑 txt.py。"""
import json
from pathlib import Path
P = Path(__file__).resolve().parents[2] / 'data' / 'B083-xieji-fulu.json'
d = json.loads(P.read_text(encoding='utf-8'))
k = next(x for x in d['sections'] if x.startswith('3.15'))
CIRC = '○○●●●○○●●●○○○●●●○○○●●●○○●●●○○○'
CHAR = '白白丫丫丫白白人人人白白白丫丫丫白白白人人人白白丫丫丫白白白'
assert len(CIRC) == len(CHAR) == 30 and all((c == '○') == (z == '白') for c, z in zip(CIRC, CHAR))
d['sections'][k] = {
    'tables': [[['格'] + [str(i) for i in range(1, 16)], ['圈'] + list(CIRC[:15]), ['字'] + list(CHAR[:15])],
               [['格'] + [str(i) for i in range(16, 31)], ['圈'] + list(CIRC[15:]), ['字'] + list(CHAR[15:])]],
    'text': ['图：一行圆圈（○=白、●=黑），下对一行字。圈行 30 圈；字行印本只 29 字（第 25–27 格只印两个「丫」，漏一字），据本书圈行与 B007《协纪辨方书》卷三十五门光星（印本 30 字）补足为 30 格（2026-12-14 看 4 倍放大图复核，改正 12-06「印本 29 格」之说）。',
             '用法：大月从下（末格）数至上，逆行；小月从上（首格）数至下，顺行。落「白」字大吉，「丫」字损畜，「人」字损人。',
             '程序化：小月第 n 日 → 第 n 格；大月第 n 日 → 第 31−n 格。白格日：小月 1、2、6、7、11、12、13、17、18、19、23、24、28、29；大月 1、2、3、7、8、12、13、14、18、19、20、24、25、29、30——与现行规则门光星大小月两表逐日相同。']}
d['note'] = d['note'].replace('门光星印本 29 格，大月 30 日无格。', '门光星圈行 30 圈、字行漏印一字，已据圈行与 B007 卷三十五补足 30 格（2026-12-14 复核，见 docs/sources/scripts/B083-择吉术/fix-fulu.py）。')
P.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
print('门光星改为 30 格：', P.name)
