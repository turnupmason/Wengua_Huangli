import { DAYS, F, baseOf } from '../lib';
import { duizhaoOf } from '../app/server/duizhao';
for (const d of DAYS) { const f = F(d);
  if (f.monthNo === 1 && f.ganzhi === '癸丑') console.log('嫁取', d, duizhaoOf(d, 'jiaqu', f).books.find((b) => b.id === 'aotou')!.verdict, ['子','丑','寅'].map((z) => baseOf('jiaqu', d, { bride: z })).join(','));
  if (f.monthNo === 6 && f.ganzhi === '壬子') console.log('壬子', d, duizhaoOf(d, 'banjia', f).books.find((b) => b.id === 'quxian')!.grade);
}
