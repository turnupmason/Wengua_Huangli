/**
 * 第二十轮回归（docs/feedback/2026-12-15-第二十轮回归问题.md，2 高 8 中 12 低）与 D-0029 提醒折叠。
 * 页面上的改前改后另用开发服务器走过一遍；这里锁住各条的判别与说法。
 */
import { pickSource } from './pickSource';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { answerSign, eventMonth, listQuoteOf } from '../server/almanac';
import { jianpoYear, shangmaYear } from '../server/xiangzhu';
import { DEV_SHARE_KEY } from '../server/shareSign';
import { livingYears, shangmaAge, shangmaFix, shangmaSay } from '../src/domain/shangma';
import { kzShort, oneNoDown, plainXz, suDup, tierTrace } from '../src/domain/plain';
import { cleanText } from '../src/domain/dianjiClean';
import { detailCautions, heedItems, shortHeed } from '../src/domain/share';
import { xzGoodTail } from '../src/domain/pro';
import { EVENT_LIST, tierOf, tipOnly, yearWide, type AlmanacJudgedData } from '../src/domain/almanacShared';

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
const day = (m: string, ev: Parameters<typeof eventMonth>[1], d: string, couple?: Parameters<typeof eventMonth>[2], zhu?: Parameters<typeof eventMonth>[3]) =>
  (eventMonth(m, ev, couple, zhu).days as AlmanacJudgedData[]).find((x) => x.date === d)!;
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JZ = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + ZHI[i % 12]);

describe('H1 做寿材上马杀日在前端统一封顶凶', () => {
  const zhu = { gz: '辛未', shan: '子' };
  const days = eventMonth('2026-12', 'shoumu', undefined, zhu).days as AlmanacJudgedData[];
  it('12-18 服务器次吉（仍可用），按生日 1991-06-06 是上马杀日 → 凶，记一条不宜；别的日子不动', () => {
    // 1.34.0（D-0031）时三条说忌的旧书讲究叠到平；1.40.0（D-0035 F03 B）做寿材不动土，只排序不降等，回到次吉；上马杀照样压到凶
    expect(tierOf(days.find((d) => d.date === '2026-12-18')!)).toBe('次吉');
    const fixed = shangmaFix(days, '1991-06-06', '辛未');
    const d = fixed.find((x) => x.date === '2026-12-18')!;
    expect(tierOf(d)).toBe('凶');
    expect(d.zonghe!.xz!.veto[0]).toBe('上马杀日（36岁，辛未年生）');
    expect(d.zonghe!.unYear).toBeUndefined();
    fixed.forEach((x, i) => { if (!shangmaAge('1991-06-06', x.date)) expect(x).toBe(days[i]); });
    // 已是大凶的不往上抬
    expect(fixed.every((x, i) => ['凶', '大凶'].includes(tierOf(x)) || tierOf(x) === tierOf(days[i]))).toBe(true);
  });
  it('白话按「我家」的称呼说，等级说明说最多只算凶；详情另一句只说生日没上传', () => {
    expect(plainXz('上马杀日（36岁，辛未年生）', true, true, { 未: '你' })).toBe('这天是你（36 岁）的上马杀日，《剋择讲义》说大忌做寿材，不能用');
    const d = shangmaFix(days, '1991-06-06', '辛未').find((x) => x.date === '2026-12-18')!;
    expect(tierTrace(d, { single: true, owners: { 未: '你' } }).text).toMatch(/上马杀日.*最多只算「凶」/);
    expect(shangmaSay('shoumu', '1991-06-06', '2026-12-18')).toMatch(/^上马杀日的岁数按「我家」存的生日在这台手机上算，生日没有上传/);
    expect(shangmaSay('shengji', '1991-06-06', '2026-12-18')).toBe('');
  });
  it('分享签名：sm=1 只许把做寿材压到凶，不许抬，也不许别的事', async () => {
    const sign = (q: string) => answerSign({ link: q, zhu }, DEV_SHARE_KEY);
    expect((await sign('e=shoumu&d=2026-12-18&v=凶&sm=1')).status).toBe(200);
    expect((await sign('e=shoumu&d=2026-12-18&v=凶')).status).toBe(409);
    expect((await sign('e=shoumu&d=2026-12-18&v=上吉&sm=1')).status).toBe(409);
    // 别的事带 sm=1 不起作用：和不带一样
    expect((await sign('e=shengji&d=2026-12-18&v=凶&sm=1')).status).toBe((await sign('e=shengji&d=2026-12-18&v=凶')).status);
    expect((await sign('e=shengji&d=2026-12-18&v=上吉&sm=1')).status).toBe((await sign('e=shengji&d=2026-12-18&v=上吉')).status);
  });
  it('页面接线：等级、排序、本月最好、全年列表、最近好日子都从修过的那份来', () => {
    const p = pickSource;
    expect(p).toMatch(/const eventData = \{ \.\.\.eventRaw, data: evFixed \}/);
    expect(p).toMatch(/smFix\(yearNear\.data\.days\)/);
    expect(p).toMatch(/fix\(r\.data\.days\)\.filter\(\(d\) => isGood\(d\)/);
    expect(p).toMatch(/q\.set\('sm', '1'\)/);
  });
});

describe('M3 做寿材、修生基整年不宜的年份（与服务器同一算法）', () => {
  it('60 个生年 × 2025–2036 和 server/xiangzhu 逐年一致', () => {
    for (const gz of JZ)
      for (let y = 2025; y <= 2036; y++) {
        const ygz = JZ[(y - 4) % 60];
        const want = jianpoYear(gz, ygz[1]) || shangmaYear(gz, ygz);
        expect(livingYears('shoumu', gz, [y]).length > 0, `${gz} ${y}`).toBe(want);
        expect(livingYears('shengji', gz, [y]).length > 0, `${gz} ${y} 修生基`).toBe(jianpoYear(gz, ygz[1]));
      }
  });
  it('辛未生：2027 遊魂、2028 上马杀年', () => {
    expect(livingYears('shoumu', '辛未', [2026, 2027, 2028, 2029])).toEqual(['2027年（丁未年）逢老书说的凶年「遊魂」', '2028年（戊申年）逢上马杀年'] /* 第八轮三 G1：去术语 */);
  });
});

describe('H2 页面不出书页、期号；沿用别的日表的不说「另按」', () => {
  const q = '日表（安灵另按《剋择讲义注解》第九期「安灵忌例」，书页 577、579）';
  it('listQuoteOf', () => {
    expect(listQuoteOf(q, 'anling')).toBe('日表（安灵另按《剋择讲义注解》「安灵忌例」）');
    expect(listQuoteOf(q, 'hulingcuo')).toBe('日表');
    expect(listQuoteOf('凶。（修生基另按《剋择讲义注解》第八期「开生坟忌例」，书页 602–606）', 'shoumu')).toBe('凶。');
    expect(listQuoteOf('《剋择讲义注解》书页 592：「立碑，宜忌与安葬同参」', 'libei')).toBe('《剋择讲义注解》：「立碑，宜忌与安葬同参」');
    expect(listQuoteOf('（忌例见《剋择讲义注解》第九期「破土启攒忌例」，书页 592–594）', 'shigu')).toBe('（忌例见《剋择讲义注解》「破土启攒忌例」）');
  });
});

describe('M1、L6 《剋择讲义》那句：首句等处一句白话，出处只在依据里', () => {
  it('kzShort', () => {
    expect(kzShort('《剋择讲义》：这天逢天火日（俗忌不用，《永吉通书》《鳌头通书》也这么说）；真灭没日（上弦逢虚宿）（俗忌勿用，《象吉通书》也这么说），不宜')).toBe('老通书说这天逢「天火日」「真灭没日」，诸事难成，不宜');
    expect(kzShort('《剋择讲义》（只这一部书说）：这天逢瘟出日（从俗不用），降一等')).toBe('老通书说这天逢「瘟出日」，稍有不利，降一等');
    expect(kzShort('《剋择讲义》：这天逢月偏食（北京能看见）（从俗勿用）')).toBe('这天有月偏食，当地能看见；老通书说日月食当天不宜办事');
    expect(kzShort('别的句子')).toBe('别的句子');
    expect(kzShort('《剋择讲义》：这天逢亥日（彭祖百忌「亥不嫁娶」）（俗忌大凶，《玉匣记》也这么说），不宜')).toBe('老通书说这天逢「亥日」（彭祖百忌「亥不嫁娶」），诸事难成，不宜');
    expect(kzShort('《剋择讲义》：这天逢男方辛未命正冲天官（壬寅日），不宜')).toBe('男方辛未命正冲天官（壬寅日），不宜');
  });
  it('彭祖忌按当天地支说（原写死「午日」）', () => {
    const d = day('2026-12', 'jiaqu', '2026-12-03', { bride: '卯', groom: '戌', brideGz: '己卯', groomGz: '甲戌' });
    expect(d.zonghe!.why.some((w) => w.includes('亥日（彭祖百忌「亥不嫁娶」）'))).toBe(true);
    expect(JSON.stringify(d)).not.toContain('午不苫盖');
  });
  it('服务器不再说「本书」', () => {
    const d = day('2027-02', 'banjia', '2027-02-14');
    expect(JSON.stringify(d)).not.toMatch(/本书/);
    expect(d.zonghe!.why.some((w) => w.includes('天火日（俗忌不用，《永吉通书》《鳌头通书》也这么说）'))).toBe(true);
  });
  it('今日页：看不见的日月食不说，看得见的说对办事的影响', () => {
    const c = src('src/ui/common.tsx') + '\n' + src('src/ui/AlmanacLeaf.tsx');
    expect(c).toMatch(/!\/看不见）\$\/\.test\(f\.eclipse\)/);
    expect(c).toMatch(/不宜办大事/);
  });
});

describe('M2、M4、L10 做寿材、烧灵屋的口吻', () => {
  it('做寿材寅日不说下葬除灵；不说「未计」', () => {
    const d = day('2026-12', 'shoumu', '2026-12-18');
    const y = d.cautions.find((c) => c.startsWith('寅日：'))!;
    expect(y).toMatch(/介意的另挑一天（只提醒，等级不变）$/);
    expect(y).not.toMatch(/下葬|除灵/);
    expect(JSON.stringify(d)).not.toMatch(/未计/);
    expect(detailCautions(d, 'shoumu').map((c) => c.raw)).toContain(y);
  });
  it('安葬的寅日照旧', () => {
    expect(day('2026-12', 'anzang', '2026-12-18').cautions.some((c) => /下葬、除灵当天一般都要祭拜/.test(c))).toBe(true);
  });
  it('烧灵屋、入灵屋不带安灵的那句；安灵照带', () => {
    for (const ev of ['hulingcuo', 'rulingcuo'] as const) expect(eventMonth('2027-02', ev).days.some((d) => d.cautions.some((c) => c.startsWith('安灵（安神主')))).toBe(false);
    expect(eventMonth('2027-02', 'anling').days.some((d) => d.cautions.some((c) => c.startsWith('安灵（安神主')))).toBe(true);
  });
  it('配合小标题：做寿材按本人；烧灵屋不说「安葬降一等」', () => {
    const p = pickSource;
    expect(p).toMatch(/做寿材、修生基是给在世的人办的，按\$\{jiaWord\}本人的生年看/);
    // 第八轮 R11-1（z9）：只有安葬、出殡降等（server/xiangzhu.ts WANG_DOWN），烧灵屋、入殓等写「只提醒、不降等」，仍不说「安葬降一等」
    expect(p).toMatch(/只冲生肖的\$\{ev === 'anzang' \|\| ev === 'chubin' \? `\$\{eventLabel\(ev\)\.replace\(\/（\.\*\$\/, ''\)\}降一等` : '当天留意即可'/);  // 第九轮 X11（z9-A1）：原「只提醒、不降等」
  });
});

describe('M5 括号里的顿号不拆', () => {
  it('坐山另有', () => {
    expect(plainXz('坐山另有正阴符（月、日）、飞吊还家：只提醒', false, true)).toMatch(/「正阴符（月、日）」「飞吊还家」/);
  });
});

describe('M6、M7 典籍', () => {
  it('表格栏名「上栏」「下栏」保留，别的内部字样照删', () => {
    expect(cleanText('上栏')).toBe('上栏');
    expect(cleanText('下栏')).toBe('下栏');
    expect(cleanText('这页在下栏。')).toBe('');
  });
  it('年代整块不拆行；tidy 不拆数字', () => {
    expect(src('src/ui/dianji/DianjiView.tsx')).toMatch(/b\.era\.length <= 16 \? <span className="alm-nw">\{b\.era\}<\/span>/);
    expect(src('src/ui/tidy.tsx')).toMatch(/数字、英文词整个带上/);
  });
});

describe('M8 相合不升又有不利降等的，说清相抵后是几等', () => {
  it('xzGoodTail', () => {
    const j = { level: '上吉', ji: [], zonghe: { tier: '次吉', base: '上吉', key: [], yes: ['玉匣记', '协纪辨方书', '鳌头通书'], no: [], dengdi: null, why: ['说宜：玉匣记、协纪辨方书、鳌头通书；说忌：无'], xz: { cls: '命重', veto: [], minor: ['日逢事主空亡（戌亥）'], good: ['日支午与事主本命寅三合'], notes: [] } } } as unknown as AlmanacJudgedData;
    const t = xzGoodTail(j);
    if (t.includes('不再往上升')) expect(t).toMatch(/相抵后是「次吉」/);
  });
});

describe('L1、L3、L4 重复的说法只说一次', () => {
  it('oneNoDown：不再往下降只留最后一条', () => {
    expect(oneNoDown(['甲（这天已经是「大凶」，不再往下降）', '乙', '丙，这天已经是「大凶」，不再往下降'])).toEqual(['甲', '乙', '丙，这天已经是「大凶」，不再往下降']);
  });
  it('柳宿：婚嫁歌诀已说的，值日星宿那条不再说', () => {
    expect(suDup('值日的柳宿，老说法不吉', { cautions: ['柳土獐值日，宿歌于婚姻不利'] })).toBe(true);
    expect(suDup('值日的牛宿，老说法不吉', { cautions: ['柳土獐值日，宿歌于婚姻不利'] })).toBe(false);
  });
  it('纳采 2027-01-23：槟榔杀日并成一句', () => {
    const d = day('2027-01', 'dinghun', '2027-01-23', { groom: '戌', bride: '子' });
    const b = d.cautions.filter((c) => /槟榔杀日/.test(c));
    expect(b).toHaveLength(1);
    expect(b[0]).toMatch(/女方（属鼠）的槟榔杀日.*按日子干支（壬寅）也是槟榔杀日/);
  });
});

describe('L2、L5、L7–L9、L11、L12 说法', () => {
  const p = pickSource;
  it('L2 最近的好日子逢俗忌（鬼月）时改挑不逢的', () => expect(p).toMatch(/const ngAlt = .*ngRec \? \(sujiSkip\(ngRec\.cautions\) \? nearGood/));
  it('L5 两套都是黑道时依据只说一次', () => expect(p).toMatch(/c === '黑道日' && !!j\.zonghe\?\.why\.some\(\(w\) => \/\^黑道，\/\.test\(w\)\)/));
  it('L7 L8 L9', () => {
    const c = src('src/ui/common.tsx') + '\n' + src('src/ui/AlmanacLeaf.tsx');
    expect(c).toMatch(/\{lun && '，'\}<\/span>\{lun && <span className="alm-nw">农历/); // 走查 2026-12-20：「·」改逗号；2026-12-23 逗号跟着「周几」走，不单独落行
    expect(c).toMatch(/tidy\('金符九星、日家紫白、旺相（老说法）'\)/);
    expect(src('src/ui/TodayView.tsx')).toMatch(/你的设备按\$\{/);
  });
  it('L11 修房子一方', () => expect(EVENT_LIST.find((e) => e.id === 'xiufang')!.label).toBe('修房子一方'));
  it('L12 分享不把括号里的「名目：」改成逗号', () => {
    const d = day('2027-09', 'jiaqu', '2027-09-11', { groom: '戌', bride: '子' });
    const t = heedItems(d, []).map((x) => x.text).join('；');
    if (t.includes('名目')) expect(t).toMatch(/名目：/);
  });
});

describe('D-0029 只提醒类折叠', () => {
  const couple = { groom: '戌', bride: '子' };
  const days = eventMonth('2027-03', 'jiaqu', couple).days as AlmanacJudgedData[];
  const all = days.map((d) => detailCautions(d, 'jiaqu').map((c) => c.text));
  it('婚嫁 2027-03 每天直接显示的提醒明显变少；折叠里的条数＝少掉的条数', () => {
    const before = all.reduce((n, xs) => n + xs.length, 0) / days.length;
    const shown = all.map((xs) => xs.filter((c) => !tipOnly(c) && !yearWide(c)));
    const folded = all.map((xs) => xs.filter((c) => !yearWide(c) && tipOnly(c)));
    const after = shown.reduce((n, xs) => n + xs.length, 0) / days.length;
    expect(after).toBeLessThan(before / 2 + 0.5);
    all.forEach((xs, i) => expect(shown[i].length + folded[i].length + xs.filter(yearWide).length).toBe(xs.length));
  });
  it('送亲的人整年一样：页顶说一次', () => {
    expect(new Set(all.flat().filter(yearWide)).size).toBeLessThanOrEqual(2);
    expect(pickSource).toMatch(/const songqin = /);
  });
  it('分享：只提醒的不带，末尾说还有几条旧俗讲究', () => {
    expect(shortHeed(['甲'], 3, 2)).toBe('甲；另有 2 条旧俗讲究，不影响等级');
    expect(shortHeed([], 3, 1)).toBe('另有 1 条旧俗讲究，不影响等级');
    expect(shortHeed(['甲', '乙', '丙', '丁'], 3, 2)).toMatch(/另有 3 条小提醒和旧俗讲究/);
    expect(shortHeed(['甲'], 3)).toBe('甲');
  });
  it('日课单、核对单不用这几个判别（照样全列）', () => {
    for (const f of ['src/ui/ProView.tsx', 'src/domain/pro.ts']) expect(src(f)).not.toMatch(/tipOnly|yearWide|shortHeed|dayShareLines/);
  });
});
