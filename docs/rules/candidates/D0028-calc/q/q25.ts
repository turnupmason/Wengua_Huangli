// Q25 建醮不宜日（B079-Q11，数据 r14 docs/sources/data/B079-baohe.json「建延生醮吉日」）：A 不宜日降一等（宜日只排序，等级 0）
import { diff, show, down } from '../lib';
import BH from '/Users/masonliu/Documents/Wengua_Huangli_r14/docs/sources/data/B079-baohe.json';
const jz = (BH as any)['建延生醮吉日'];
const bad = (f: any) => ['不宜凶', '伤人', '天火百事凶', '忌斋主', '遭贼'].some((k) => jz[k].includes(f.ganzhi));
const h = { post: (x: any) => (bad(x.f) ? down(x.tier) : undefined) };
show('Q25-A 设斋建醮', diff(h, ['shezhai'], bad));
show('Q25-A 祈福还愿（B079 原口径）', diff(h, ['qifu'], bad));
