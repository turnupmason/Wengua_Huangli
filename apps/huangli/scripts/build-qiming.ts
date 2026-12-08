/**
 * 生成 docs/sources/data/qiming-app.json：起名工具一次取用的紧凑数据（第三轮试用 M-08：原来要取 11 个原始 JSON、约 1.7MB）。
 * 只摘起名、解梦繁转简实际用到的字段，内容照抄，不改任何值；原始表照旧保留、照旧是依据。
 * 解包：src/domain/qiming.ts 的 unpackQiming，还原成与原表同形（只少了没用到的字段）的对象。
 * 原始表改了要重新生成：npx vite-node scripts/build-qiming.ts（tests/qiming-pack.test.ts 会比对，没重做就不过）。
 */
import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../docs/sources/data');
const D = async (f: string): Promise<any> => JSON.parse(await readFile(path.join(dir, f), 'utf8'));
const pick = <T extends Record<string, unknown>>(o: T, ks: string[]) => Object.fromEntries(ks.map((k) => [k, o[k]]));

const zi = (await D('qiming-zi.json')).chars as { z: string; fan: string; kx: number; bu: number | null; fan_all?: { z: string; kx: number }[] }[];
// 每字一段：简体、繁体（同简体则省）、康熙笔画、「.」部首号，一简多繁时「:」后接各繁体及其笔画；段间「|」。字都是单个字符，数字是半角，不会混。
const ziStr = zi.map((e) => `${e.z}${e.fan === e.z ? '' : e.fan}${e.kx}.${e.bu ?? ''}${e.fan_all ? ':' + e.fan_all.map((x) => x.z + x.kx).join('') : ''}`).join('|');
const wuge = await D('qiming-wuge.json');
const yy = await D('B096-yinyun.json');
const nannv = await D('B096-nannv.json');
const yitizi = await D('B096-yitizi.json');
const b095 = await D('B095-zidian.json');
// 粤语读音：docs/sources/scripts/B092-B096-起名/build_yue.cjs 从 Unihan kCantonese 生成；还没生成就不带（第三轮 I-20②）
const yueFile = await access(path.join(dir, 'qiming-yue.json')).then(() => true, () => false);
const out = {
  note: '起名工具用的紧凑数据，由 apps/huangli/scripts/build-qiming.ts 从 qiming-zi、qiming-wuge、B096-yinyun、B096-nannv、B096-yitizi、B095-zidian、qiming-81-baihua、qiming-peizi、B095-sancai、B093-sancai、qiming-ziyi、B095-shengxiao-full、B094-shengxiao、qiming-yue（有才带）摘出用到的字段生成，勿手改。',
  zi: ziStr,
  shu81: (wuge.shu81.表 as Record<string, unknown>[]).map((r) => [r.数, r.B092等级]),
  yinyun: pick(yy, ['initial_groups', 'loud_finals', 'homophone_bad']),
  nannv: { male_frequency: pick(nannv.male_frequency, ['top50_double', 'top50_single']), chars: (nannv.chars as Record<string, unknown>[]).map((e) => [e.字, e.倾向]) },
  yitizi: (yitizi.groups as { 异体: string[] }[]).flatMap((g) => g.异体).join(''),
  b095wx: (b095.entries as { 字: string; 五行: string | null }[]).filter((e) => e.五行).map((e) => e.字 + e.五行).join('|'),
  baihua: (await D('qiming-81-baihua.json')).白话,
  peizi: ((await D('qiming-peizi.json')).zi as Record<string, unknown>[]).map((e) => [e.z, e.wx, e.wxs, e.sex, e.lei]),
  sancai95: ((await D('B095-sancai.json')).items as Record<string, unknown>[]).map((x) => [x.天, x.人, x.地, x.等级, x.要点]),
  sancai93: pick(await D('B093-sancai.json'), ['chenggong_tian_ren', 'jichu_ren_di']),
  ziyi: (await D('qiming-ziyi.json')).ziyi,
  // 生肖宜用部件（第三轮 I-17）：只摘宜用，不摘忌
  sx95: Object.fromEntries(((await D('B095-shengxiao-full.json')).items as Record<string, unknown>[]).map((x) => [x.生肖, x.宜用字根])),
  sx94: Object.fromEntries(((await D('B094-shengxiao.json')).items as Record<string, unknown>[]).map((x) => [x.生肖, x.宜用字根_书明言])),
  ...(yueFile ? { yue: (await D('qiming-yue.json')).chars } : {}),
};
// sancai93 只留 pair、jx、kw
for (const k of ['chenggong_tian_ren', 'jichu_ren_di'] as const) out.sancai93[k] = (out.sancai93[k] as Record<string, unknown>[]).map((x) => [x.pair, x.jx, x.kw]);
await writeFile(path.join(dir, 'qiming-app.json'), JSON.stringify(out));
console.log(`qiming-app.json ${(JSON.stringify(out).length / 1024).toFixed(1)}K 字符，${zi.length} 字`);
