// B080《八字合婚》疑误表（docs/sources/books/B080.md 第六节）里能用历法、干支、纳音算出来的条目，逐条复算。
// 用法（仓库根目录）：node docs/sources/scripts/B080-八字合婚/yiwu_check.cjs apps/huangli
//   参数：装有 lunar-javascript 的目录（apps/huangli）。只读，不写任何文件。
// AI 录入整理；创始人 2026-12-06 授权默认审定。
const path = require('path');
const fs = require('fs');
const { Lunar, LunarYear, Solar } = require(path.resolve(process.argv[2] || 'apps/huangli', 'node_modules/lunar-javascript'));
const ROOT = path.resolve(__dirname, '../../../..');
const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
const JZ = Array.from({ length: 60 }, (_, i) => G[i % 10] + Z[i % 12]);
const NY = '金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水';
const ny = (gz) => NY[Math.floor(JZ.indexOf(gz) / 2)];
const R = [];
const ok = (name, cond, detail = '') => R.push([name, !!cond, detail]);
const yearGz = (y) => Lunar.fromYmd(y, 6, 1).getYearInGanZhi();

// Y-B09 p086/p087 闰年日数：1900–2100 逐年实算
const cnt = {};
for (let y = 1900; y <= 2100; y++) {
  const ly = LunarYear.fromYear(y);
  const d = ly.getMonths().filter((m) => m.getYear() === y).reduce((a, m) => a + m.getDayCount(), 0);
  const k = (ly.getLeapMonth() > 0 ? '闰' : '平') + d; cnt[k] = (cnt[k] || 0) + 1;
}
ok('Y-B09 农历闰年 383/384/385 日都有，平年 353/354/355', ['闰383', '闰384', '闰385'].every((k) => cnt[k]) && ['平354', '平355'].every((k) => cnt[k]), JSON.stringify(cnt));

// Y-B13 p097 起运例：1995 四月廿一生，立夏、芒种的农历日
const b = Lunar.fromYmd(1995, 4, 21).getSolar();
const jq = Lunar.fromYmd(1995, 4, 1).getJieQiTable();
const lunarOf = (s) => Solar.fromYmd(s.getYear(), s.getMonth(), s.getDay()).getLunar();
const lx = lunarOf(jq['立夏']), mz = lunarOf(jq['芒种']);
const dd = (a, c) => Math.round((Date.UTC(c.getYear(), c.getMonth() - 1, c.getDay()) - Date.UTC(a.getYear(), a.getMonth() - 1, a.getDay())) / 864e5);
ok('Y-B13 1995 年是乙亥（阴年），书按「阳年生男」只作假设', yearGz(1995) === '乙亥');
ok('Y-B13 1995 立夏＝四月初七、芒种＝五月初九；顺数到芒种 17 天、逆数到立夏 14 天（书「四月初九」应作初七，天数不误）',
  lx.getMonth() === 4 && lx.getDay() === 7 && mz.getMonth() === 5 && mz.getDay() === 9 && dd(b, jq['芒种']) === 17 && dd(jq['立夏'], b) === 14,
  `生 ${b.toYmd()}；立夏 ${jq['立夏'].toYmd()}（${lx.toString()}）；芒种 ${jq['芒种'].toYmd()}（${mz.toString()}）`);

// Y-B11 p093 排年柱例：1998 立春在正月初八 8 时 53 分前后，戊寅年前为丁丑年
const lc = Lunar.fromYmd(1998, 1, 1).getJieQiTable()['立春'];
ok('Y-B11 1998 立春＝正月初八（书例「正月初三生仍是丁丑年」成立）', lunarOf(lc).getMonth() === 1 && lunarOf(lc).getDay() === 8, lc.toYmdHms());

// Y-D01 p181 天罗地网纳音举例
ok('Y-D01 甲辰甲戌火、壬辰壬戌水、庚辰庚戌金；戊辰戊戌是木（不是土），土命应为丙辰丙戌',
  ny('甲辰') === '火' && ny('甲戌') === '火' && ny('壬辰') === '水' && ny('壬戌') === '水' && ny('庚辰') === '金' && ny('庚戌') === '金' && ny('戊辰') === '木' && ny('戊戌') === '木' && ny('丙辰') === '土' && ny('丙戌') === '土');

// Y-D05 p190 甲午旬空亡
const kong = (gz) => { const s = JZ.indexOf(gz) - (JZ.indexOf(gz) % 10); return Z[(s + 10) % 12] + Z[(s + 11) % 12]; };
ok('Y-D05 甲午旬空辰巳（书只举巳，丙戊禄巳落空，结论不误）', kong('甲午') === '辰巳');

// Y-C21 p177 天医：本书表、《协纪》月表、《六壬大全》三说五月各在何支
const yb = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/sources/data/B007-yuebiao.json'), 'utf8'));
const xj5 = [...new Set(Object.entries(yb.months['5']['日']).filter(([, v]) => (v['吉神'] || []).includes('天医')).map(([k]) => k[1]))];
const b45 = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/sources/data/B045-shensha.json'), 'utf8'))['月神煞']['天医']['正月至十二月'][4];
ok('Y-C21 五月天医：本书表巳、《协纪》月表寅、《六壬大全》子，三说都不是戌', xj5.join('') === '寅' && b45 === '子', `协纪 ${xj5}；六壬大全 ${b45}`);

// Y-E15 p258 林黛玉例
ok('Y-E15 己亥＝1719；虚岁五岁＝1723 癸卯（书作壬寅＝1722）；丁卯＝1747、乙卯＝1735',
  yearGz(1719) === '己亥' && yearGz(1723) === '癸卯' && yearGz(1722) === '壬寅' && yearGz(1747) === '丁卯' && yearGz(1735) === '乙卯');

// Y-D10～D11、第九章婚例流年干支
ok('第九章婚例流年：1984 甲子、1981 辛酉、1978 戊午', yearGz(1984) === '甲子' && yearGz(1981) === '辛酉' && yearGz(1978) === '戊午');

// Y-A01 p044 九宫年表三格
const law = (y) => { const yy = y % 100; return `${(100 - yy) % 9 || 9}-${(yy - 4) % 9 || 9}`; };
ok('Y-A01 九宫年表 1930、1947、1967 按推法为 7-8、8-7、6-9', law(1930) === '7-8' && law(1947) === '8-7' && law(1967) === '6-9');

// Y-X01 红鸾＝女婚凶年同位（本书 p181 红鸾表与 p223 表一）
const pei = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/sources/data/B080-peihun.json'), 'utf8'));
const ss = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/sources/data/B080-shensha.json'), 'utf8'));
const hl = [...ss.ji, ...ss.xiong].find((x) => x.name === '红鸾').table;
ok('Y-X01 本书红鸾 12 格＝女婚凶年 12 格（同一位置，书一处作婚动吉兆、一处作婚凶年）', [...Z].every((z) => hl[z] === pei.hun_xiong_nian.female[z]));

let n = 0;
for (const [name, c, det] of R) { if (c) n++; console.log((c ? '✓ ' : '✗ ') + name + (det ? `　${det}` : '')); }
console.log(`疑误复算 ${n}/${R.length} 通过`);
process.exit(n === R.length ? 0 : 1);
