// B050 上册 s1（书页 1–126）候选影响天数实算（2026-12-01～2027-12-31）。
// 用法：复制到 apps/huangli/.s1tmp/ 下，./node_modules/.bin/vite-node .s1tmp/impact.ts，跑完删除 .s1tmp。
// 只数《玉匣记》专项「现可用日」（上吉／吉且无忌）里会变不能用(veto)／降一等(down)／加提醒(note)的天数；同一天按最重的一档只记一次。
// 真灭没的弦、望按农历日粗算（上弦初八、下弦廿三、望十五十六），D-0026 第 3 条要按天文月相，实施时以那套为准。
import { judge, dayFacts } from '../server/yuxiaji';

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const m0 = (f: any) => f.monthNo - 1;
const ssn = (f: any) => Math.floor(m0(f) / 3);
const SHOUSI = (f: any) => '戌辰亥巳子午丑未寅申卯酉'[m0(f)] === f.zhi;
const SIFEI = (f: any) => [['庚申', '辛酉'], ['壬子', '癸亥'], ['甲寅', '乙卯'], ['丙午', '丁巳']][ssn(f)].includes(f.ganzhi);
const HUOXING = ['乙丑甲戌癸未壬辰辛丑庚戌己未', '甲子癸酉壬午辛卯庚子己酉戊午', '壬申辛巳庚寅己亥戊申丁巳'];
const huoxing = (f: any) => HUOXING[m0(f) % 3].match(/../g)!.includes(f.ganzhi);
const LIJUE = (f: any) => !!f.siLiJue;
const tail = (f: any) => f.lunarDay === f.lunarMonthDays;
// 真灭没（粗算）：朔角、盈(十五)牛、上下弦虚、望亢、月尾鬼娄（大月廿九不算——月尾按本月最后一天）
const MIEMO = (f: any) =>
  (f.lunarDay === 1 && f.xiu === '角') || (f.lunarDay === 15 && f.xiu === '牛') || ([8, 23].includes(f.lunarDay) && f.xiu === '虚') ||
  ([15, 16].includes(f.lunarDay) && f.xiu === '亢') || (tail(f) && (f.xiu === '鬼' || f.xiu === '娄'));
const RENMINLI6 = (f: any) => f.ganzhi === '戊申' || f.ganzhi === '己酉';
const RENMINLI_AC = (f: any) => f.ganzhi === '己酉';
const CHIYOU = (f: any) => '寅辰午申戌子'[m0(f) % 6] === f.zhi;
const TIANWEN = (f: any) => '未戌辰寅午子酉申巳亥丑卯'[m0(f)] === f.zhi;
const RENSHEN = (f: any) => f.lunarDay === 12;
const WOSHI_ZZ = (f: any) => '酉申未午巳辰卯寅丑子亥戌'[m0(f)] === f.zhi;
const WOSHI_QZ = (f: any) => '子酉未申巳辰卯寅丑午戌亥'[m0(f)] === f.zhi;
const YANGCHA = ['庚戌', '乙卯', '甲辰', '丁未', '丙午', '丁巳', '甲辰', '乙卯', '甲寅', '癸亥', '壬子', '癸亥'];
const YINCUO = ['甲寅', '辛酉', '庚申', '丁巳', '丙午', '丁未', '庚申', '辛酉', '庚戌', '癸丑', '壬子', '癸丑'];
const CHA_CUO = (f: any) => YANGCHA[m0(f)] === f.ganzhi || YINCUO[m0(f)] === f.ganzhi;
const ZT_AC = (f: any) => (f.lunarMonthDays === 30 ? [2, 3, 5, 7] : [1, 2, 5, 7]).includes((f.lunarDay - 1) % 8);
const ZT_NC = (f: any) => (f.lunarMonthDays === 30 ? [3, 7] : [2, 6]).includes((f.lunarDay - 1) % 8);
const KAIXING = (f: any) => ZHI[m0(f)] === f.zhi;
const MUMA = (f: any) => '巳未酉申戌子亥丑卯寅辰午'[m0(f)] === f.zhi;
const FUTOU = (f: any) => '辰未戌丑'[ssn(f)] === f.zhi;
const LUBAN = (f: any) => ['亥子', '寅卯', '巳午', '申酉'][ssn(f)].includes(f.zhi);
// 可制（只提醒）：白虎、白虎中、朱雀、朱雀中、朱雀乾、天贼（安床）、死别、离巢、人隔、荒芜季月、离别、四忌四穷
const BAIHU = (f: any) => '午申戌子寅辰'[m0(f) % 6] === f.zhi;
const ZHUQUE = (f: any) => '卯巳未酉亥丑'[m0(f) % 6] === f.zhi;
const BHZ = ['戊辰', '丁丑', '丙戌', '乙未', '甲辰', '癸丑', '壬戌'];
const ZQZ = ['丙寅', '乙亥', '甲申', '癸巳', '壬寅', '辛亥', '庚申'];
const ZQQ = ['丁卯', '丙子', '乙酉', '甲午', '癸卯', '壬子', '辛酉'];
const TIANZEI = (f: any) => '辰酉寅未子巳戌卯申丑午亥'[m0(f)] === f.zhi;
const SIBIE = (f: any) => '戌丑辰未'[ssn(f)] === f.zhi;
const LICHAO = (f: any) => '辰丑戌未卯子酉午寅亥申巳'[m0(f)] === f.zhi;
const RENGE = (f: any) => '酉未巳卯丑亥'[m0(f) % 6] === f.zhi;
const HUANGWU = (f: any) => f.monthNo % 3 === 0 && ['丑', '辰', '未', '戌'][ssn(f)] === f.zhi;
const LIBIE = ['丙子', '癸丑', '丙寅', '丙辰', '丁巳', '丁巳', '丙子', '庚辰', '辛未', '丙午', '丙午', '癸巳'];
const SJSQ = (f: any) => [['甲子', '乙亥'], ['丙子', '丁亥'], ['庚子', '辛亥'], ['壬子', '癸亥']][ssn(f)].includes(f.ganzhi);
const LIULI_ZHI = (f: any) => SIBIE(f) || TIANZEI(f) || HUANGWU(f) || RENGE(f) || BAIHU(f) || BHZ.includes(f.ganzhi) || ZHUQUE(f) || ZQZ.includes(f.ganzhi) || LIBIE[m0(f)] === f.ganzhi || SJSQ(f);

type Act = 'veto' | 'down' | 'note';
type It = [string, Act, (f: any) => boolean];
// 按 D-0025 第 1 条三级（同说未逐对核，俗忌先按只本书→降一等）
const ITEMS: Record<string, It[]> = {
  dinghun: [
    ['正四废', 'veto', SIFEI], ['四离四绝', 'veto', LIJUE], ['真灭没', 'veto', MIEMO],
    ['受死', 'down', SHOUSI], ['人民离', 'down', RENMINLI6], ['纳采周堂值杀', 'down', ZT_NC], ['可制诸项', 'note', LIULI_ZHI],
  ],
  caiyi: [
    ['四离四绝', 'veto', LIJUE],
    ['受死', 'down', SHOUSI], ['正四废', 'down', SIFEI], ['真灭没', 'down', MIEMO],
    ['开星(只忌合帐)', 'note', KAIXING], ['白虎朱雀', 'note', (f) => BAIHU(f) || ZHUQUE(f)],
  ],
  guanji: [
    ['受死', 'down', SHOUSI], ['蚩尤', 'down', CHIYOU], ['正四废', 'down', SIFEI], ['火星', 'down', huoxing], ['真灭没', 'down', MIEMO],
    ['白虎朱雀', 'note', (f) => BAIHU(f) || ZHUQUE(f)],
  ],
  titou: [
    ['受死', 'note', SHOUSI], ['天瘟', 'note', TIANWEN], ['正四废', 'note', SIFEI], ['人神十二', 'note', RENSHEN],
  ],
  anchuang: [
    ['正四废', 'veto', SIFEI], ['四离四绝', 'veto', LIJUE], ['真灭没', 'veto', MIEMO],
    ['受死', 'down', SHOUSI], ['阳差阴错', 'down', CHA_CUO], ['火星', 'down', huoxing], ['人民离(己酉)', 'down', RENMINLI_AC], ['安床周堂值凶', 'down', ZT_AC],
    ['卧尸(漳/泉两表)', 'note', (f) => WOSHI_ZZ(f) || WOSHI_QZ(f)],
    ['可制诸项', 'note', (f) => TIANZEI(f) || SIBIE(f) || LICHAO(f) || BAIHU(f) || BHZ.includes(f.ganzhi) || ZHUQUE(f) || ZQZ.includes(f.ganzhi) || ZQQ.includes(f.ganzhi)],
  ],
  zaochuang: [['木马杀', 'down', MUMA], ['斧头杀', 'down', FUTOU], ['鲁班刀砧', 'down', LUBAN]],
};
const RANK: Record<Act, number> = { veto: 3, down: 2, note: 1 };
const days: string[] = [];
for (let d = Date.UTC(2026, 11, 1); d <= Date.UTC(2027, 11, 31); d += 86400000) days.push(new Date(d).toISOString().slice(0, 10));
const usable = (id: string, ds: string, f: any, c?: any) => { const j = judge(id as any, ds, c, f); return j.ji.length === 0 && (j.level === '上吉' || j.level === '吉'); };

const out: any = {};
for (const [id, items] of Object.entries(ITEMS)) {
  const r: any = { usable: 0, veto: 0, down: 0, note: 0, byItem: {} as Record<string, number>, rawHit: {} as Record<string, number> };
  for (const ds of days) {
    const f = dayFacts(ds);
    for (const [n, , h] of items) if (h(f)) r.rawHit[n] = (r.rawHit[n] ?? 0) + 1;
    if (!usable(id, ds, f)) continue;
    r.usable++;
    let top: Act | null = null;
    for (const [n, a, h] of items) if (h(f)) { r.byItem[n] = (r.byItem[n] ?? 0) + 1; if (!top || RANK[a] > RANK[top]) top = a; }
    if (top) r[top]++;
  }
  out[id] = r;
}

// 需个人资料的：按 12 生肖平均（订婚现可用日）
const SANSHA: Record<string, string> = { 申: '未', 子: '未', 辰: '未', 巳: '辰', 酉: '辰', 丑: '辰', 寅: '丑', 午: '丑', 戌: '丑', 亥: '戌', 卯: '戌', 未: '戌' };
const SANHE = ['申子辰', '巳酉丑', '寅午戌', '亥卯未'];
const SIMUJUE: Record<string, string> = { 申子辰: '卯辰巳', 巳酉丑: '子丑寅', 寅午戌: '酉戌亥', 亥卯未: '午未申' };
const PANGE: Record<string, string> = { 申子辰: '寅申亥', 巳酉丑: '午酉戌', 寅午戌: '巳', 亥卯未: '卯亥' };
const CHONG = (a: string, b: string) => (ZHI.indexOf(a) + 6) % 12 === ZHI.indexOf(b);
const per: any = { 三杀_订婚现可用日均: 0, 槟榔杀_订婚现可用日均: 0, 槟榔杀分项: { 正槟榔杀: 0, 槟榔三杀: 0, 盘隔山杀: 0 } };
const dhUsable = days.filter((ds) => usable('dinghun', ds, dayFacts(ds)));
for (const z of ZHI) {
  const he = SANHE.find((g) => g.includes(z))!;
  for (const ds of dhUsable) {
    const f = dayFacts(ds);
    if (CHONG(z, f.zhi)) continue;
    if (SANSHA[z] === f.zhi) per.三杀_订婚现可用日均 += 1 / 12;
    const zb = SIMUJUE[he].includes(f.zhi), sb = SANSHA[z] === f.zhi, pg = PANGE[he].includes(f.zhi) && f.zhi !== z;
    if (zb || sb || pg) per.槟榔杀_订婚现可用日均 += 1 / 12;
    if (zb) per.槟榔杀分项.正槟榔杀 += 1 / 12; else if (sb) per.槟榔杀分项.槟榔三杀 += 1 / 12; else if (pg) per.槟榔杀分项.盘隔山杀 += 1 / 12;
  }
}
// 回头贡杀三字全（年月日）：辰戌丑未四命，全窗口原始天数
const HUITOU: Record<string, string> = { 丑: '寅午戌', 辰: '巳酉丑', 未: '申子辰', 戌: '亥卯未' };
per.回头贡杀三字全天数 = Object.fromEntries(Object.entries(HUITOU).map(([z, h]) => [z, days.filter((ds) => { const f = dayFacts(ds); return [...h].every((x) => [f.yearZhi, f.monthZhi, f.zhi].includes(x)); }).length]));
// 嫁娶（女鼠男虎）现可用日里回头贡杀不涉及（两人都非辰戌丑未）；改用女牛男狗
const cp = { bride: '丑', groom: '戌' };
const jqU = days.filter((ds) => usable('jiaqu', ds, dayFacts(ds), cp));
per.嫁娶女牛男狗 = { 现可用: jqU.length, 回头贡杀三字全: jqU.filter((ds) => { const f = dayFacts(ds); return ['丑', '戌'].some((z) => [...HUITOU[z]].every((x) => [f.yearZhi, f.monthZhi, f.zhi].includes(x))); }).length };
for (const k of Object.keys(per)) if (typeof per[k] === 'number') per[k] = Math.round(per[k] * 10) / 10;
for (const k of Object.keys(per.槟榔杀分项)) per.槟榔杀分项[k] = Math.round(per.槟榔杀分项[k] * 10) / 10;
console.log(JSON.stringify({ window: `${days[0]}~${days[days.length - 1]}（${days.length} 天）`, out, per }, null, 1));
