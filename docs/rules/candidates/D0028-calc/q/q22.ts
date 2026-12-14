// Q22 赤口（B012-B12-05 排法，B012 数据）：A 宴客降一等；B 宴客、签约都降一等
import { diff, show, down } from '../lib';
import { chikou } from './b012data';
const h = { post: (x: any) => (chikou(x.f) ? down(x.tier) : undefined) };
show('Q22 宴客降一等', diff(h, ['yanke'], chikou));
show('Q22 签约降一等', diff(h, ['qiyue'], chikou));
