# 只建 B046《奇门遁甲统宗》的机读表与人读 .txt，不动 B047 的文件（build_data.py 的 main 两书一起写，B047 另有人在改）。
# 用法：python3 -X utf8 -P -E b046_build.py <奇门遁甲统宗.docx> [输出目录，默认 docs/sources/data]
# 写：B046-qiju/geju/xiongshi/wangxiang/nianyueri/bingzhan/lipan/yiwu.json，并为全部 B046-*.json（含旧有 qimen-tables、qimen-1080ju）写同名 .txt。
# AI 编写；创始人 2026-12-06 授权默认审定。
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_data as BD
import lipan_data, yiwu_data
from b046_txt import write_txt


def lipan_checked(B):
    """build_data.lipan 把「原文核对」一律记作照录；B046 这里逐条核引文（「……」分开的每节都须在该段原文里）。"""
    obj = BD.lipan(B, lipan_data.B046, 'B046《奇门遁甲统宗》')
    for r in obj['例盘']:
        parts = [s for s in r['引'].split('……') if s]
        assert all(s in B.p(r['段']) for s in parts), (r['id'], r['引'])
        r['原文核对'] = f'引文 {len(parts)} 节逐字见于段 {r["段"]}（b046_build.py 核）'
    return obj


if __name__ == '__main__':
    if len(sys.argv) > 2:
        BD.DATA = os.path.abspath(sys.argv[2])
    B = BD.Book(sys.argv[1], '奇门遁甲统宗', 'B046')
    BD.dump('B046-qiju.json', BD.b046_qiju(B))
    BD.dump('B046-geju.json', BD.b046_geju(B))
    BD.dump('B046-xiongshi.json', BD.b046_xiongshi(B))
    BD.dump('B046-wangxiang.json', BD.b046_wangxiang(B))
    BD.dump('B046-nianyueri.json', BD.b046_nianyueri(B))
    BD.dump('B046-bingzhan.json', BD.b046_bingzhan(B))
    BD.dump('B046-lipan.json', lipan_checked(B))
    BD.dump('B046-yiwu.json', BD.yiwu(B, yiwu_data.B046, 'B046《奇门遁甲统宗》'))
    for fn in sorted(os.listdir(BD.DATA)):
        if fn.startswith('B046-') and fn.endswith('.json'):
            write_txt(os.path.join(BD.DATA, fn))
