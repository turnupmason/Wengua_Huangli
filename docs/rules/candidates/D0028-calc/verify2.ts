import { DAYS, tierWith, TIERS } from './lib';
import { readFileSync } from 'node:fs';
const BL = JSON.parse(readFileSync('/Users/masonliu/Documents/wh-r1300/apps/huangli/tests/fixtures/baseline-yuxiaji-compat-1.31.0.json', 'utf8'));
let bad = 0, n = 0;
for (const cp of ['子寅', '卯酉', '未辰']) for (const d of DAYS) { n++; const b = TIERS['ABPXZ'.indexOf(BL.zongheJiaqu[cp][d.slice(0, 7)][Number(d.slice(8)) - 1])]; const a = tierWith(null, 'jiaqu', d, { bride: cp[0], groom: cp[1] }); if (a !== b) { bad++; if (bad < 5) console.log(cp, d, a, b); } }
console.log({ n, bad });
