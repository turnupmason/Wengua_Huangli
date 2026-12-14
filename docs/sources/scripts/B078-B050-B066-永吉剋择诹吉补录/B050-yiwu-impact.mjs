// B050-yiwu-apply.py 改动对 apps/huangli 判定与提醒的影响估算（只读）。2026-12-14，AI 录入整理；创始人 2026-12-06 授权默认审定。
// 用法：先把仓库拷一份到 PATCHED 并在那里跑 B050-yiwu-apply.py，再：
//   node B050-yiwu-impact.mjs <PATCHED 根目录> [本仓库根目录]
// 只比软件真正读的栏：60nv days（yuxiaji.ts nvNotes 提醒）、shi 埋儿时（shichen.ts）；24shan sha 里 zuoxiangNotes 读的八格；
// q89-jili 各事 items（b050.ts TABLE）；q89-zhoutang 移柩周堂（大月 30 日、小月 29 日）；q89-xianming 人命栏（xiangzhu.ts）。
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1'));
const PATCHED = process.argv[2];
const ROOT = process.argv[3] ?? path.resolve(here, '../../../..');
if (!PATCHED) { console.error('用法：node B050-yiwu-impact.mjs <PATCHED 根目录> [仓库根]'); process.exit(2); }
const J = (root, f) => JSON.parse(fs.readFileSync(path.join(root, 'apps/huangli/server/data', f), 'utf8'));
const { Solar } = createRequire(path.join(ROOT, 'apps/huangli/package.json'))('lunar-javascript');
const out = [];

// 2026–2027 两年里每个干支有几天（估「多/少提醒几天」）
const cnt = {};
for (let d = new Date(Date.UTC(2026, 0, 1)); d < new Date(Date.UTC(2028, 0, 1)); d.setUTCDate(d.getUTCDate() + 1)) {
  const gz = Solar.fromYmd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()).getLunar().getDayInGanZhi();
  cnt[gz] = (cnt[gz] ?? 0) + 1;
}

// 60nv
const [na, nb] = [J(ROOT, 'B050-60nv.json'), J(PATCHED, 'B050-60nv.json')];
const say = (gz, z, d) => (d && d.items.some((x) => x !== '逢清吉') ? `${gz}女逢${z}日${d.grade === '凶' ? '凶' : d.grade === '半' ? '半吉' : '吉'}——${d.items.join('、')}` : '（无提醒）');
const maier = (j) => Object.fromEntries(j.women.flatMap((w) => w.shi.map((s) => /^[●◐](.)时：犯埋儿杀大凶，俗忌勿用/.exec(s)).filter(Boolean).map((m) => [w.nv, m[1]])));
for (const wa of na.women) {
  const wb = nb.women.find((x) => x.nv === wa.nv);
  for (const z of Object.keys(wa.days)) if (JSON.stringify(wa.days[z]) !== JSON.stringify(wb.days[z]))
    out.push(`六十女提醒（婚嫁、填了女方生年 ${wa.nv}，${z}日，约每 12 天一次）：「${say(wa.nv, z, wa.days[z])}」→「${say(wa.nv, z, wb.days[z])}」；日子等级不变`);
  if (JSON.stringify(wa.ji) !== JSON.stringify(wb.ji)) out.push(`六十女 ${wa.nv} ji 栏变了（会改「年月日全」提醒）`);
}
if (JSON.stringify(maier(na)) !== JSON.stringify(maier(nb))) out.push('！！埋儿时表变了（会改时辰结论）');

// 24shan：zuoxiangNotes 读的格
const GZ = (s) => [...((s ?? '').split('（')[0].match(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/g) ?? [])];
const READ = ['冲丁杀', '山方杀', '星曜杀', '曜杀', '日流太岁', '剑锋杀', '刺穴杀', '丧坑'];
const [sa, sb] = [J(ROOT, 'B050-24shan.json'), J(PATCHED, 'B050-24shan.json')];
for (const x of sa.shan) {
  const y = sb.shan.find((t) => t.shan === x.shan);
  for (const k of READ) {
    if ((x.sha[k] ?? '') === (y.sha[k] ?? '')) continue;
    const [g0, g1] = [GZ(x.sha[k]), GZ(y.sha[k])];
    const add = g1.filter((g) => !g0.includes(g)), del = g0.filter((g) => !g1.includes(g));
    out.push(`坐向专忌 ${x.shan}山 ${k}：「${x.sha[k]}」→「${y.sha[k]}」；新增提醒日 ${add.map((g) => `${g}（两年 ${cnt[g]} 天）`).join('、') || '无'}，去掉 ${del.join('、') || '无'}（只提醒，等级不变；只在填了坐向${x.shan}山时）`);
  }
}
const showOnly = [];
for (const x of sa.shan) { const y = sb.shan.find((t) => t.shan === x.shan); if (JSON.stringify(x.sha) !== JSON.stringify(y.sha)) showOnly.push(x.shan); }
const yrs = Object.keys(sa.years).filter((k) => JSON.stringify(sa.years[k]) !== JSON.stringify(sb.years[k]));
out.push(`坐山资料页（只显示）：诸杀表变动的山 ${showOnly.join('') || '无'}；六十年表变动的年 ${yrs.join('、') || '无'}`);

// q89
const [qa, qb] = [J(ROOT, 'B050-q89-jili.json'), J(PATCHED, 'B050-q89-jili.json')];
const TABLE = ['破土', '修坟添葬', '合寿木', '开生坟', '除灵罢服', '安龙谢土', '成服', '破土启攒', '安灵', '入殓', '移柩'];
const RULE_HIT = /^(横天朱雀(十七)?|土王用.*|天牛守冢|大退日)$/;
for (const ev of TABLE) {
  const [ia, ib] = [qa.events[ev].items, qb.events[ev].items];
  ia.forEach((a, i) => {
    const b = ib[i];
    const key = (t) => JSON.stringify([t.name, t.grade, t.months, t.kind, t.rule]);
    if (key(a) === key(b)) return;
    const judged = a.months || RULE_HIT.test(a.name);
    out.push(`${ev}·${a.name}：${key(a)} → ${key(b)}${judged ? '（b050.ts 会判，需逐日比）' : '（b050.ts 不判此项：无逐月值、也不在按规则判的几样里 → 无影响）'}`);
  });
}
const [za, zb] = [J(ROOT, 'B050-q89-zhoutang.json'), J(PATCHED, 'B050-q89-zhoutang.json')];
const DAYS = Object.keys(za.移柩周堂.大月);
const used = (z) => JSON.stringify([DAYS.map((d) => z.移柩周堂.大月[d]), DAYS.slice(0, 29).map((d) => z.移柩周堂.小月[d])]);
out.push(`移柩周堂（b050.ts 按大月 30 日、小月 29 日查）：${used(za) === used(zb) ? '查得到的格全同 → 无影响' : '！！有变'}`);
const [xa, xb] = [J(ROOT, 'B050-q89-xianming.json'), J(PATCHED, 'B050-q89-xianming.json')];
const XF = ['寸土无光', '真三杀', '入地空亡', '三刑', '回头贡杀', '扫地空亡1', '扫地空亡2', 'nayin'];
const xd = Object.keys(xa.xianming).filter((m) => XF.some((f) => xa.xianming[m][f] !== xb.xianming[m][f]));
out.push(`亡命仙命表（xiangzhu.ts 读的栏）：${xd.length ? '！！有变 ' + xd.join('、') : '全同 → 无影响'}`);

console.log(out.join('\n'));
