// Q17 竖造（修造起房）傍冲（日支冲本命而非天克地冲）：现降一等；B 改只提醒（B089-R401）；C 改否决（B068-10）。60 生年合计。
// Q18 安葬日支冲亡命：现降一等；A 改不选（否决，B089-R406）。60 亡命合计。
import { diffT, showT, veto, JIAZI, chong } from './f3';
const m = process.argv[2];
if (m === '17') {
  const zhus = JIAZI.map((gz) => ({ gz }));
  const t = (f: any, _e: any, z: any) => chong(f.zhi, z.gz[1]);
  showT('Q17-B 只提醒', diffT(null, { bang: 'note', bangEv: ['xiuzao'] }, ['xiuzao'], t, { zhus }), '生年×日');
  showT('Q17-C 否决', diffT(null, { bang: 'veto', bangEv: ['xiuzao'] }, ['xiuzao'], t, { zhus }), '生年×日');
} else {
  const zhus = JIAZI.map((wang) => ({ wang }));
  showT('Q18-A 不选', diffT({ post: (x: any) => veto(x.tier) }, null, ['anzang'], (f: any, _e: any, z: any) => chong(f.zhi, z.wang[1]), { zhus }), '亡命×日');
}
