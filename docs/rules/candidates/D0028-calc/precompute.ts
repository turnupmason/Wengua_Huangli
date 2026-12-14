// 预先算好共用的基准等级缓存（out/base-*.txt）：婚嫁十二生肖（只填女方）、竖造（修造起房）24 山（zhu.shan）、安葬 24 坟山（zhu.fen）。
import { DAYS, baseOf, BRIDES, SHAN } from './lib';
const which = process.argv[2];
if (which === 'jiaqu') for (const c of BRIDES) baseOf('jiaqu', DAYS[0], c);
if (which === 'xiuzao') for (const s of SHAN) baseOf('xiuzao', DAYS[0], undefined, { shan: s } as any);
if (which === 'anzang') for (const s of SHAN) baseOf('anzang', DAYS[0], undefined, { fen: s } as any);
console.log('done', which);
