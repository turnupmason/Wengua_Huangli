/**
 * 第八轮第二轮修复组 jia2（今日页、我家、推算、分享图、典籍）：独立回归 reg/today.md、share.md、pick.md、pro.md 归本组的各条。
 * 等级、规则集不变（yuxiaji-compat@1.40.0）；只改显示与本机资料。
 */
import { cardRows } from '../src/domain/pickCard';
import { todayHoursShort } from './hours-help';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { eventMonth, teaserOf } from '../server/almanac';
import { isGood, sameTimeNote, tierOf, type AlmanacJudgedData, type AlmanacLeafData, type ZiliaoHour } from '../src/domain/almanacShared';
import { cleanText } from '../src/domain/dianjiClean';
import { plainXz, smallOwn, smallSay } from '../src/domain/plain';
import { APPROX_NOTE } from '../src/domain/products';
import { dayShareLines, todayHoursLine, todayShare } from '../src/domain/share';
import { zuoqi, zuoqiCalendar } from '../src/domain/zuoqi';
import { cleanJia, exportJia, importJia, putJia, type JiaStore } from '../src/services/jia';
import { jieDayTail, mineWhysFor } from '../src/ui/common';
import { toolsSrc } from './toolsSrc';

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
const BOOK = /《|卷[一二三四五六七八九十]|降一等/;

describe('today#1（N1）、Kelly：做寿材专用的理由不拿来说别的事；做寿材的理由说白话', () => {
  const mine = { xzWhyBy: { shoumu: ['上马杀年（今年岁数逢上马杀，《剋择讲义》大忌合寿木，修生基不拘）', '寿生坟寿木年全忌：日冲本命（寅日）、箭刃双全（年月日见子、午）（《剋择讲义》按做的那位的生年，只这一部书说，降一等）'], kaiye: ['寿生坟寿木年全忌：日冲本命（寅日）（《剋择讲义》按做的那位的生年，只这一部书说，降一等）', '日支寅冲事主本命申'] } } as Pick<AlmanacLeafData, 'xzWhyBy'>;
  it('开业这类事只取自己的原因（原来 20 项都「主要因为寿生坟寿木年全忌」）', () => {
    expect(mineWhysFor(mine, ['开业开张'])).toEqual(['日支寅冲事主本命申']);
  });
  it('做寿材（合寿木）照取做寿材的原因', () => {
    expect(mineWhysFor(mine, ['合寿木'])).toHaveLength(2);
  });
  it('上马杀年、寿生坟寿木年全忌、寿命建破魁罡年说白话，不露书名、不说「降一等」', () => {
    const o = { 事主: '小美' };
    const a = plainXz(mine.xzWhyBy!.shoumu![0], true, false, o);
    const b = plainXz(mine.xzWhyBy!.shoumu![1], true, false, o);
    const c = plainXz('寿命建破魁罡年（今年午年逢本命起「黄泉」，《剋择讲义》大忌开生坟、合寿木）', true, false, o);
    expect(a).toBe('今年小美的岁数逢「上马杀」，老书说大忌做寿材');
    expect(b).toBe('这天犯做寿材的老忌讳（和小美的出生年相冲、箭刃），只一部老书这样说，所以差一些');
    expect(c).toBe('今年对小美来说是老书说的凶年（叫「黄泉」），大忌做寿材、修生基'); // 第八轮三 G1：去术语
    for (const t of [a, b, c]) expect(t).not.toMatch(BOOK);
  });
  it('今日页「我家」那一行列事用 showLabel（同顶上「做寿材」，today#8 N2）', () => {
    expect(src('src/ui/AlmanacLeaf.tsx')).toMatch(/exampleOf\(xs\)\.map\(showLabel\)\.join\('、'\)}等 \$\{xs\.length\} 项`;\r?\n {4}return /); // 合并后（第八轮第二轮）：Windows 检出是 CRLF，换行两种都认
  });
});

describe('today#2（D8-1／F22）：冲到主事人那天，分享第一句和页面同一句', () => {
  const leaf = { date: '2026-12-18', lunarLabel: '冬月初十', ganzhi: '丙寅', huangHei: '黑道', yi: ['满月酒', '百日宴', '开业开张'], ji: [], tiers: { manyue: '上吉', bairi: '上吉', kaiye: '凶' } } as unknown as AlmanacLeafData;
  it('原来「今天宜满月酒、百日宴」，现在「这天冲Kelly，没有特别宜Kelly办的事」', () => {
    expect(todayShare(leaf, undefined, undefined, true, undefined, { me: 'Kelly' }).summary).toMatch(/^这天冲Kelly，没有特别宜Kelly办的事/);
  });
  it('没冲到主事人的照旧', () => {
    expect(todayShare(leaf, undefined, undefined, true).summary).toMatch(/宜满月酒、百日宴/); // D-0042：没有常办的事，先说一件小事，宜的照举
  });
});

describe('today#3（F49 B）：港澳台的设备，「北京时间…」后注同一时间', () => {
  it('台北、香港、澳门注；北京、洛杉矶不注；已带括号的不再套', () => {
    expect(sameTimeNote('北京时间 22:10 交小寒', 'Asia/Taipei')).toBe('北京时间 22:10（台湾同一时间）交小寒');
    expect(sameTimeNote('北京时间 22:10 交小寒', 'Asia/Hong_Kong')).toBe('北京时间 22:10（香港同一时间）交小寒');
    expect(sameTimeNote('北京时间 22:10 交小寒', 'Asia/Macau')).toBe('北京时间 22:10（澳门同一时间）交小寒');
    expect(sameTimeNote('北京时间 22:10 交小寒', 'Asia/Shanghai')).toBe('北京时间 22:10 交小寒');
    expect(sameTimeNote('北京时间 22:10 交小寒', 'America/Los_Angeles')).toBe('北京时间 22:10 交小寒');
    expect(sameTimeNote('北京时间 22:10（当地同一时间）', 'Asia/Taipei')).toBe('北京时间 22:10（当地同一时间）');
  });
  it('今日分享的交节那句也过 sameTimeNote', () => {
    expect(src('src/ui/TodayView.tsx')).toMatch(/jiaojie: sameTimeNote\(/);
  });
});

const H = (zhi: string, range: string, verdict: ZiliaoHour['verdict']) => ({ zhi, range, verdict, dao: '', huang: false, yiBy: [], jiBy: [], yi: '', good: [], bad: [], notes: [], ref: [], other: [] }) as ZiliaoHour;
describe('today#4（D2-1，k22 爸妈家 12-19）：白天没有能推荐的，先说白天没有合适的', () => {
  const hours = [H('寅', '3–5 点', '大吉'), H('辰', '7–9 点', '大凶'), H('未', '13–15 点', '凶'), H('亥', '21–23 点', '次吉')];
  it('首屏不直接「好时辰：3–5 点（寅时）」', () => {
    // 第十四轮（N12-5）：半夜、凌晨的不推荐了，白天没有就是不用挑
    expect(todayHoursShort(hours)).toBeUndefined();
    expect(todayHoursLine(hours)).toBeUndefined();
  });
  it('白天有的照旧', () => {
    expect(todayHoursShort([...hours, H('巳', '9–11 点', '吉')])).toBe('好时辰：巳时（9–11 点，吉）'); // 第九轮 RF5：首屏短写时辰在前、字数同原来，不带时段词 // 第九轮 RF5（D-0037 追加）：时辰一律带时段词、等级进时辰括号 // 2026-12-19 钟点统一：原断言「9–11点（巳时）」
  });
});

describe('today#5（D5-3）：四煞那句不写书名卷数', () => {
  it('「四煞日；《协纪辨方书》卷三十三：…」→ 不写卷数（书名照 F-71 留着）', () => {
    const t = plainXz('本命天罡四煞（巳命忌辰日）', true, false, { 巳: '小美' });
    expect(t).toBe('这天对小美（属蛇）出生年小有不利（四煞日；《协纪辨方书》：属蛇、鸡、牛的忌辰日）');
  });
});

describe('today#6（D7-1，x2 阿凯）：按我家才不宜的小事单说是按谁的出生年', () => {
  it('月忌日理发通用照常、按阿凯不宜：「理发按阿凯的出生年不宜」，不并进「别的古书另说」', () => {
    const own = smallOwn({ titou: '平', muyu: '凶', qiuyi: '凶', kaoshi: '凶' }, { titou: '凶', muyu: '凶', qiuyi: '凶', kaoshi: '凶' }, '阿凯');
    expect(own).toEqual({ ids: ['titou'], who: '阿凯' });
    const t = smallSay({ titou: '凶', muyu: '凶', qiuyi: '凶', kaoshi: '凶' }, { yueji: true, own });
    expect(t).toBe('理发按阿凯的出生年不宜；看病、考试照常去'/* D-0042（L02-6）：洗澡不说 */); // 第八轮三 today#6
  });
  it('没有按人另算的照旧', () => {
    expect(smallOwn({ titou: '凶' }, { titou: '凶' }, '阿凯')).toBeUndefined();
    expect(smallSay({ titou: '凶', muyu: '凶', qiuyi: '凶', kaoshi: '凶' }, { yueji: true })).toBe('小事也都不宜（另有老书说不宜）；真有病照常看医生'); // 第八轮三 today#6；第九轮 D3：前半句已说「大事逢月忌」，不再括号「不是月忌」
  });
  it('页面总评照我家；分享照大家的算（D-0045 第十二节）', () => {
    expect(src('src/ui/AlmanacLeaf.tsx')).toMatch(/own: zhuFor\(jia\) \? smallOwn\(f\.tiers, tg,/); // 第九轮：选日子「不论办什么事」那一句也按同一份（和今日页同一句）
  });
});

describe('today#7（F23 A）、today#9、today#14、today#16：页面接线', () => {
  it('丙日修厨房挂「丙不修灶」提醒；还能用一行和上一行同一写法；翻日防抖 0.3 秒；合婚测算时说「正在算」', () => {
    expect(src('src/ui/AlmanacLeaf.tsx')).toMatch(/x === '修厨房' && f\.ganzhi\[0\] === '丙' \? '丙日：老说法「丙不修灶」/);
    // 2026-12-19 钟点全站统一「7–9 点」：首屏好时辰一行改写「13–15 点」，「还能用」不再去掉空格（原断言要 replace(/(\d) 点/, '$1点')）
    expect(src('src/ui/TodayView.tsx')).toMatch(/今天还能用：/); // 第十四轮：挑法全在 goodHours.ts
    expect(src('src/ui/TodayView.tsx')).toMatch(/goodHours\(z\.hours/);
    expect(src('src/ui/TodayView.tsx')).not.toMatch(/'\$1点'/);
    expect(src('src/ui/shell.tsx')).toMatch(/quick \? setTimeout\(go, 300\)/); // 2026-12-24：隔一会儿翻一下的马上取，连着翻的才等（round35）
    // 第三十批：合婚自己那句「正在算…几秒就好」收掉——第十一轮起表单按钮下面已有一句（toolKit BusySay：「正在查，几秒就好」，久了改口「网络有点慢」），两句叠着、久了互相打架
    expect(src('src/ui/dianji/tools/HehunTool.tsx')).toMatch(/<Form title="双方生辰" onRun=\{\(\) => void run\(\)\} busy=\{busy\}/);
    expect(src('src/ui/dianji/tools/HehunTool.tsx')).not.toMatch(/<p className="alm-state" role="status">\{tidy\("正在算/);
    expect(src('src/ui/dianji/toolKit.tsx')).toMatch(/slow \? '网络有点慢，还在查，可以接着等' : '正在查，几秒就好'/);
  });
});

describe('today#10（x20-B5）：导出带过世的人生日、坟坐山，导入认得', () => {
  const store: JiaStore = { cur: 0, sets: [{ name: '我们家', birth: '1980-08-08' }] };
  it('导出带 wang、fen；导入收回来，格式不对的丢掉', () => {
    const text = exportJia(store, { wang: '1956-03-10', fen: '午' });
    expect(JSON.parse(text)).toMatchObject({ wang: '1956-03-10', fen: '午' });
    const r = importJia(text, { cur: 0, sets: [] })!;
    expect(r).toMatchObject({ added: 1, wang: '1956-03-10', fen: '午' });
    const bad = importJia(JSON.stringify({ kind: 'jia', sets: store.sets, wang: '1956/3/10', fen: '东' }), { cur: 0, sets: [] })!;
    expect(bad.wang).toBeUndefined();
    expect(bad.fen).toBeUndefined();
  });
  it('没填的不带', () => {
    expect(JSON.parse(exportJia(store))).not.toHaveProperty('wang');
  });
});

describe('today#11（y1-B3、y3-B2）：两个没称呼的孩子按排行叫', () => {
  it('两个「宝宝」→ 大宝、二宝；只有一个的仍叫宝宝；起了名的不动', () => {
    expect(cleanJia({ kids: [{ name: '宝宝', birth: '2027-04-15' }, { name: '', birth: '2027-10-01' }] }).kids!.map((k) => k.name)).toEqual(['大宝', '二宝']);
    expect(cleanJia({ kids: [{ name: '宝宝', birth: '2027-04-15' }] }).kids!.map((k) => k.name)).toEqual(['宝宝']);
    expect(cleanJia({ kids: [{ name: '二宝', birth: '2020-01-01' }, { name: '宝宝', birth: '2027-04-15' }, { name: '宝宝', birth: '2027-10-01' }] }).kids!.map((k) => k.name)).toEqual(['二宝', '大宝', '三宝']);
  });
});

describe('today#12（y3-RB5）：没起名的一个人那套不叫「第4套」', () => {
  const base: JiaStore = { cur: 3, sets: [{ name: '我们家' }, { name: '爸妈家' }, { name: '我', single: true }, { name: '第4套' }] };
  it('有称呼用称呼；没有的按出生年叫（不叫「我」，免得被当成本人）', () => {
    expect(putJia(base, { name: '第4套', single: true, birth: '1995-06-06', sex: '女' }).sets[3].name).toBe('1995年生的她');
    expect(putJia(base, { name: '第4套', single: true, birth: '1995-06-06', nanName: '阿芳' }).sets[3].name).toBe('阿芳');
    expect(putJia({ ...base, sets: base.sets.filter((x) => x.name !== '我'), cur: 2 }, { name: '第3套', single: true, birth: '1995-06-06' }).sets[2].name).toBe('1995年生的那位');
    expect(putJia(base, { name: '第4套', single: true }).sets[3].name).toBe('第4套'); // 生日都没填的照旧
  });
  it('两个人的、自己起了名的不动', () => {
    expect(putJia(base, { name: '第4套', birth: '1995-06-06' }).sets[3].name).toBe('第4套');
    expect(putJia(base, { name: '表姐', single: true, birth: '1995-06-06' }).sets[3].name).toBe('表姐');
  });
});

describe('today#13（D3-3，伦敦 1/5 当地 14:10 交节）：交节落在白天的补一句', () => {
  it('当地白天交节的说「交节以后的几个时辰也都不好」；国内 22:10 交节的不说', () => {
    expect(jieDayTail('北京时间 22:10（当地 1月5日 14:10）交小寒：…', '2027-01-05')).toBe('（14 点多交节，交节以后的时辰对这几件也不合适）'); // 第九轮 D4（ios17-2、x17-B1）：下一行还推夜里亥时、海外巳时后段能用，不说「也都不好」
    expect(jieDayTail('北京时间 22:10 交小寒：…', '2027-01-05')).toBe('');
    expect(jieDayTail('北京时间 22:10（当地 1月5日 6:10）交小寒', '2027-01-05')).toBe('');
    expect(smallSay({ titou: '平' }, { night: ['titou'], jieTail: '（14点多交节，交节以后的几个时辰也都不好）' })).toMatch(/^理发白天没有能用的时辰（14点多交节/);
  });
});

describe('share#3：满月酒免费预告和会员同一天；推算月名；做七繁体', () => {
  it('S7-2：满月 12-19 起，免费另给「满月后最近的好日子」，和会员页顶列表第一天同一天；「最好的一天」仍按等级（fix14 K20）', () => {
    const zhu = { gz: '乙未', nv: '丙子', shan: '子' };
    const t = teaserOf('2026-12', 'manyue', undefined, '2026-12-19', zhu, undefined, false, '2026-12-18');
    const all = eventMonth('2026-12', 'manyue', undefined, zhu).days.filter((d: AlmanacJudgedData) => d.date >= '2026-12-19' && isGood(d));
    const near = [...all].sort((a, b) => Number(tierOf(a) === '平') - Number(tierOf(b) === '平') || (a.date < b.date ? -1 : 1));
    expect(t.near?.date).toBe(near[0].date);
    expect(t.best?.date).not.toBe(t.near?.date);
    expect(t.weekend?.date).not.toBe(t.near?.date); // 最近的周末好日子就是这天时不说第二遍
    // 第十一轮结论卡：这一行写「满月后最近的好日子」
    const rows = cardRows({ ...t, year: undefined } as never, { month: '2026-12', today: '2026-12-18', kidMark: '满月', weekend: () => false });
    expect(rows.find((r) => r.day.date === near[0].date)?.tags.join()).toContain('最近的好日子');
  });
  it('T11.1：动工、修房的节气月简体叫冬月、腊月（繁体由字表换回）；x20-B7：做七的农历月整段走字表', () => {
    expect(src('src/ui/dianji/tools/DonggongTool.tsx')).toMatch(/i === 10 \? follow\('冬月'\) : i === 11 \? follow\('腊月'\)/);
    expect(src('src/ui/dianji/tools/XiufangTool.tsx')).toMatch(/res\.m === 11 \? follow\('冬月'\)/);
    expect(toolsSrc()).toMatch(/<small className="alm-nw" style=\{\{ display: 'block' \}\}>\{lunar\(x\.date\)/);
  });
});

describe('share#5（S4-1）：赤狗日总评、分享首句不举喜事', () => {
  const leaf = { date: '2027-02-08', lunarLabel: '正月初三', ganzhi: '戊午', huangHei: '黑道', yi: ['理发剃头', '祭祀拜神', '订婚定亲', '上书陈情'], ji: [], tiers: { titou: '上吉', jisi: '上吉', dinghun: '上吉', shangshu: '次吉' } } as unknown as AlmanacLeafData;
  it('原来「不算吉日，但宜理发剃头、祭祀拜神、订婚定亲等」', () => {
    const s = todayShare(leaf, undefined, undefined, true).summary;
    expect(s).not.toMatch(/订婚/);
    expect(s).toMatch(/理发/);
  });
  it('页面：赤狗日提示挂在显示出来的第一件喜事后（按我家调过的宜栏）；总评不举喜事', () => {
    const c = src('src/ui/common.tsx') + '\n' + src('src/ui/AlmanacLeaf.tsx');
    expect(c).toMatch(/chigou && x === yiOrder\(yiList\.filter\(shownItem\)\)\.find/);
    expect(c).toMatch(/\.\.\.\(chigou \? f\.yi\.filter\(\(x\) => XI_SHI\.has\(x\)\) : \[\]\)/);
  });
});

describe('share#9（x20-W4、X9-3、x20-T5）：丧事分享只说白话；开通卡说手续费', () => {
  const zhu = { gz: '戊辰', wang: '丙申', fen: '午' };
  const j = (m: string, ev: 'anzang' | 'rulian', d: string) => eventMonth(m, ev, undefined, zhu).days.find((x: AlmanacJudgedData) => x.date === d)!;
  it('安葬 2027-02-23：要留意不印勾绞、土禁、八座冰消、暗建；并进「另有 N 条」', () => {
    const s = dayShareLines({ judged: j('2027-02', 'anzang', '2027-02-23'), date: '2027-02-23', ev: 'anzang', grave: true, jiaWord: '过世的人', shan: '午' });
    expect(s.heed).not.toMatch(/勾绞|土禁|八座|暗建|《/);
    expect(s.heed).not.toMatch(/另有 \d+ 条/); // 第九轮回归（x20-T1）：丧事分享不再接「另有 N 条旧俗讲究」（原断言要有）
  });
  it('入殓 2026-12-18：不印天兵时、《协纪辨方书》卷三十五', () => {
    const s = dayShareLines({ judged: j('2026-12', 'rulian', '2026-12-18'), date: '2026-12-18', ev: 'rulian', jiaWord: '过世的人' });
    expect(s.heed).not.toMatch(/天兵|《|卷三十五/);
  });
  it('「约合」说明：按美元扣款；手续费那句去掉（第十轮复测 p04）', () => {
    expect(APPROX_NOTE).toMatch(/按美元扣款。$/);
  });
});

describe('pick#14、#15（R11-8、x20-W5、x20-RT4）：做七导出文件名、称呼', () => {
  it('日历条目带称呼；文件名不叫 huangli.ics；表单有称呼栏，排好后不再「即 …」', () => {
    const cal = zuoqiCalendar(zuoqi('2026-12-08'), new Date('2026-12-18T00:00:00Z'), '奶奶;');
    expect(cal).toMatch(/SUMMARY:奶奶头七\r\n/);
    const t = toolsSrc();
    expect(t).not.toMatch(/'huangli\.ics'/);
    expect(t).toMatch(/deliverIcs\(calc\.now!\.zuoqiIcs\(coming, who\), `.*做七排期`\)/);
    expect(t).toMatch(/<label>称呼（选填）<input \{\.\.\.box\} type="text"/);
    expect(t).toMatch(/\{ran !== date && <ZhDate value=\{date\} \/>/);
    // 第九轮 T7（x9-RUI1）：称呼后用「：」，两行时在这里断，不从年份中间断
    expect(t).toMatch(/big: `\$\{who \? `\$\{who\}：` : ''\}过世/);
  });
});

describe('pick#23（U13-1）：典籍整理稿的繁体内部话也滤掉', () => {
  it('「表中剩下的「□」都無從核定。」整句不显示', () => {
    expect(cleanText('上表各格已逐格核定；表中剩下的「□」都無從核定。正文一句。', {}, true)).not.toMatch(/無從核定/);
    expect(cleanText('正文一句。', {}, true)).toBe('正文一句。');
  });
});

describe('pro#2（P3-2）、z1：朝向配日子降等不说「所以更好」；文昌位开口不只说孩子', () => {
  it('ZuoxiangTool 按前后等级说「差一些／更好」，不写会被 say 改成「所以更好」的「所以算「X」」', () => {
    const t = toolsSrc();
    expect(t).not.toMatch(/，所以算「\$\{lv\}」`/);
    expect(t).toMatch(/TIERS\.indexOf\(lv as ZongTier\) > TIERS\.indexOf\(base as ZongTier\) \? '差一些' : '更好'/);
  });
  it('文昌位第一句、怎么用都说「学生」，学生本人用也顺', () => {
    const t = src('src/ui/dianji/tools/WenchangIntro.ts');
    expect(t).toMatch(/use: '自己或家里孩子读书、考试/);
    expect(t).toMatch(/填学生的生日（自己考的填自己的/);
  });
});

afterEach(() => localStorage.clear());
