/**
 * 第六轮 E 区（分享）与 P-05、P-09（链接部分）、D-0023 第 25 点。
 * 一致性：分享文字、分享图、落地页与详情对同一天同一件事的等级、升降原因、提醒一致（规则组改了等级后照样要过）。
 */
import { StrictMode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { basisOf, eventMonth } from '../server/almanac';
import { signShare, verifyShare, DEV_SHARE_KEY } from '../server/shareSign';
import { isGood, tierWord, tierOf, yearWide, type AlmanacJudgedData, type Couple, type EventId, type Zhu } from '../src/domain/almanacShared';
import { ALL_SEVEN, plainVotes, tierTrace } from '../src/domain/plain';
import { HEED_CODE, HUN_TERM, YEAR_SLOW, sayYear, ZANG_EV, fixedDay, goAnyway, heedPlain, isOldTip, zangTerm, chongLine, dayShareLines, detailCautions, heedFromCodes, heedItems, onlyHeed, hourHeed, jiBody, saidInTier, shareText, tierLine, todayShare, type DayShareOpts, noDownSay, niceWith, noTianSi } from '../src/domain/share';
import { say, sayLite } from '../src/domain/say';
import { NOTE_MAX, sealOf, shareImageContent } from '../src/domain/shareImage';
import { PickView, type PickRoute } from '../src/ui/PickView';
import { SharePreview, ShareButtons } from '../src/ui/ShareButtons';
import { whole } from './whole';
import { byText } from './textMatch';

const MONTHS = new Map<string, AlmanacJudgedData[]>();
const day = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu) => {
  const k = `${d.slice(0, 7)}|${ev}|${JSON.stringify(couple ?? '')}|${JSON.stringify(zhu ?? '')}`;
  if (!MONTHS.has(k)) MONTHS.set(k, eventMonth(d.slice(0, 7), ev, couple, zhu).days as AlmanacJudgedData[]);
  return MONTHS.get(k)!.find((x) => x.date === d)!;
};
const opts = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu, extra: Partial<Omit<DayShareOpts, 'judged'>> = {}): DayShareOpts & { judged: AlmanacJudgedData; eventLabel: string } => {
  const j = day(ev, d, couple, zhu);
  return { date: d, eventLabel: ev, judged: j, hours: basisOf(d, ev, couple, zhu).hours, ev, shan: zhu?.shan, couple, owners: Object.fromEntries([...(zhu?.gz ?? '')].map((c) => [c, '我'])), jiaWord: couple ? '新人' : '我', single: true, ...extra };
};
const STEP_UP = /，升一等成「/;
const STEP_DOWN = /降一等成「|最多只算「/;

describe('一致性：分享文字、分享图、落地页与详情同一份结论（第六轮根因④）', () => {
  const cases: [EventId, string, Couple | undefined, Zhu | undefined][] = [];
  const ZHU: Zhu = { gz: '丙子', shan: '癸' };
  const COUPLE: Couple = { bride: '卯', groom: '戌', brideGz: '己卯', groomGz: '甲戌' };
  for (const m of ['2026-12', '2027-01', '2027-02', '2027-05']) {
    for (const ev of ['banjia', 'chuxing', 'dongtu', 'kaiye', 'titou', 'anzang'] as EventId[]) for (const d of eventMonth(m, ev, undefined, ZHU).days) cases.push([ev, d.date, undefined, ZHU]);
    for (const ev of ['jiaqu', 'dinghun'] as EventId[]) for (const d of eventMonth(m, ev, COUPLE).days) cases.push([ev, d.date, COUPLE, undefined]);
  }
  it(`逐日比对（${cases.length} 天次）`, () => {
    for (const [ev, d, c, z] of cases) {
      const o = opts(ev, d, c, z, { grave: ev === 'anzang' });
      const j = noTianSi(o.judged); // D-0037 Q5：天嗣不进分享，比对按去掉天嗣的那一份
      const text = shareText(o);
      const img = shareImageContent(o);
      const s = dayShareLines(o);
      const at = `${ev} ${d}`;
      // 等级：文字第一行、图上印章、详情（judged）同一等
      // D-0037 Q7 B：正月初四到初八开业开张这类日子定了的，第一行先说照常办，等级放括号「（另外择日办的：X）」
      // 第十一轮 D-0039（r06-2）：出行不宜的日子第一行只说照常去
      expect(text.split('\n')[0], at).toContain(goAnyway(ev) && !isGood(j) && !fixedDay(j.cautions) ? `还能挑日子的：这天${tierOf(j)}` : fixedDay(j.cautions) ? `照常办（另外择日办的：${tierOf(j)}）` : tierWord(tierOf(j), ev) !== tierOf(j) ? '日，不宜，改天就行' /* 第十一轮 r02-5：小事不写「凶」 */ : `日，${tierOf(j)}（`);
      expect(img.tier, at).toBe(tierOf(j));
      // 图上的每一行，文字里都有（同一份）
      for (const l of img.lines) expect(text, at).toContain(l);
      // 升降原因：详情「为什么」里每一次升、降，分享里都有，最后一等对得上
      const items = heedItems(j, s.why, { ev, shan: o.shan, owners: o.owners, single: true, grave: o.grave, couple: c });
      const steps = tierTrace(j, { jiaWord: o.jiaWord, owners: o.owners, single: true }).steps.filter((x) => !/不再往上升/.test(x)), nice = c ? niceWith(noTianSi(j).zonghe?.xz?.good ?? [], c) : '';
      const line = sayYear(noDownSay(tierLine(j, { jiaWord: o.jiaWord, owners: o.owners, single: true, grave: o.grave })), d); // 第十轮 p11-10：分享写明哪一年，不写「今年」 // 2026-12-17：分享不说「不再往下降」
      if (steps.some((x) => STEP_UP.test(x) || STEP_DOWN.test(x))) {
        expect(text.replace('（老讲究，不讲究的照常办）' /* 凶的那天另接的半句（r14h-1） */, ''), at).toContain(onlyHeed(nice ? line.replace(/和新人(?=很合|的生肖[六三]合)/g, `和${nice}`) : line, items)); /* 相合的只在一位身上，写是哪一位（盲审六 x48m-3） */ // 第十轮 p12-6：「要留意」已说的名目，升降一句不再说
        // 第八轮 T1：不再逐级报等级（原断言「最后一条写到这天的等级」「升了几次写几次」）；升过的说「更好」，降过的说「差一些」或「好坏相抵」
        expect(line, at).not.toMatch(/(?:降成|升成|升回|最多只算|已是|最后是)「/);
        if (steps.some((x) => STEP_UP.test(x))) expect(line, at).toMatch(/更好|好坏相抵|好一些|所以不宜|出发可以/); // 第九轮 S1：收尾按最终结论说
      }
      // 提醒：详情「留意」各条都进分享（认得的写成短句）
      // fix15 T13（m5）：「要留意」多于三条时分享只留三条，其余写「另有 N 条小提醒，打开链接能看到」（链接短码照带，落地页照写）
      const kept = items.map((i) => i.text).filter(Boolean);
      const cut = kept.length > 3 && /另有 \d+ 条小提醒/.test(text); // D-0029：带只提醒条数时说「小提醒和旧俗讲究」；第八轮 S6：旧俗讲究只数详情折叠那几条，总数不再等于 kept.length - 3（原断言按它算）
      for (const x0 of detailCautions(j, ev, o.shan)) {
        const x = { ...x0, text: sayYear(x0.text, d) };
        // 第十轮 p11-N1：婚凶年、太岁冲新人合成一句缓的；羊刃、三杀这类名目并进「另有 N 条」
        if (ev === 'jiaqu' && YEAR_SLOW.test(x.text)) { expect(text, at).toMatch(/\d{4}年有老讲究说新人宜缓/); continue; }
        if (ev === 'jiaqu' && HUN_TERM.test(x.text)) { expect(text, at).toMatch(/另有 \d+ 条/); continue; }
        // 第二次回归 s4 新发现 4：「日冲属×」并进冲煞一句（chongRule），同一个冲只说一次
        if (/^日冲属(.)：过世的人/.test(x.raw)) { const a = x.raw[3]; expect(s.chong, at).toContain(`这天冲属${a}、`); expect(s.chong, at).toContain(`属${a}的子女当天留意即可`); expect(text.split(`冲属${a}`).length - 1, at).toBe(1); continue; }
        const want = items.find((i) => i.code && HEED_CODE[i.code] && i.text === HEED_CODE[i.code] && (x.raw.match(/^归忌日/) ? ['gj', 'gb', 'gb0'].includes(i.code) : true)); // 1.27.0：搬家逢归忌另有短码 gb（忌搬家、已降一等）；第二次回归 F 新 2：已是凶降不下去的是 gb0
        // 第三次回归 t2 新发现 2、3：升降一句已说的降等原因（归忌、妨翁姑、刑新人等）不在「要留意」再说一遍
        expect(/* D-0029：只提醒的不进分享文字，末尾说条数；第八轮 S3⑤：闽台通书说法同（isOldTip） */ isOldTip(x.text) || yearWide(x.text) || (/和上面的黄道黑道是两套说法/.test(x.text) && /老办法是让新人穿黄鞋化解/.test(text) && !/和上面的/.test(text)) /* 图上、字里没有「上面」（盲审五 w48m-9） */ || text.includes(sayLite(x.text).replace(/（填了过世的人的生日会自动算进去）/, '').replace(/^(?!《[^》]+》：)([^：（]*)：/, '$1，') /* 第二十轮 L12：括号后的冒号不改；第十二轮回归 j1-8：「《剋择讲义》：」不改逗号 */.replace(/（[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]?）/g, '')) || text.includes(heedPlain(x.text.replace(/^(?!《[^》]+》：)([^：（]*)：/, '$1，').replace(/（[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]?）/g, ''))) /* 第九轮 S3：分享里名目说白话（heedPlain） */ || (/没有能用的时辰/.test(x.text) && /没有好时辰/.test(text)) /* 第九轮 S3（w7-R6）：好时辰一行已说 */ || !!want || saidInTier(x.raw, s.why) || cut || /* 第十轮 p19-11、z9-T4：没说是哪几种生年的回避提醒、底本考据的「并列两说」不进分享（日课单、详情照说） */ /当天有几种生年|并列两说/.test(x.text) || /* 第八轮二 share#9（x20-W4、X9-3）：丧事带书名、名目的几条并进「另有 N 条」 */ ((!!o.grave || ZANG_EV.has(ev)) && zangTerm(x.text)) /* 第九轮回归（x20-T1）：丧事分享不再接「另有 N 条」 */ || /* 第八轮 S3⑤：按《剋择讲义》看新娘出生年的「时辰不要选」不进分享（推荐的时辰已避开，原断言要求合成一句照写） */ /时辰不要选\S时/.test(x.text), `${at} ${x.text}`).toBe(true);
      }
      // 落地页：照链接短码写出的「要留意」每一句，分享文字里都有
      expect(s.heedCodes, at).toMatch(/^[\x20-\x7e]*$/);
      expect(s.heedCodes.length, at).toBeLessThan(40);
      // 「有 N 部古书说不宜」：分享文字上面已写「只有《X》说不宜」时不再说第二遍（第五轮 E-31），落地页照写
      // 第三次回归 t2 新发现 2：归忌、往亡已在升降一句说了的，分享文字不再说第二遍，落地页（没有升降那一句）照短码说
      for (const h0 of heedFromCodes(s.heedCodes, c)) { const h = h0.replace(/^这一年有老讲究/, `${/(\d{4})年有老讲究/.exec(text)?.[1]}年有老讲究`); const k = /归忌|气往亡|往亡/.exec(h)?.[0]; if (/^另有 \d+ 条/.test(h)) continue; /* 第十一轮 r12-6：没有短码的几句落地页算进条数，条数可能比文字多 */ if (/部古书(都)?说不宜/.test(h)) expect(text, at).toMatch(/说不宜/); else if (/^这天是(月破|亥)日/.test(h)) expect(text, at).toContain(h.slice(3, 5)); /* 第九轮 S2（v4-T3）：凶日落地页带月破、亥日，文字里升降一句已说 */ else expect(text.includes(h) || text.includes(h.replace(/（属.）/, '').replace(/，已降一等$/, '')) /* fix16 B2-06a：新人降等的码，落地页另带属相与「已降一等」 */ || (!!k && s.why.join('').includes(k)) || cut || (/没有能用的时辰/.test(h) && /没有好时辰/.test(text)) /* 第九轮 S3（w7-R6） */ || isOldTip(h) /* 第八轮 S3⑤：闽台通书的说法收进「另有 N 条旧俗讲究」，落地页照短码写 */ || (/^这天交节，只有北京时间/.test(h) && /交节以前的时辰仍属上个月/.test(text)) /* 第八轮 S3②：凶日交节一句和详情同一句，落地页照短码写 */, `${at} ${h}`).toBe(true); }
      expect(text, at).not.toMatch(/\$|undefined|NaN|\[object|[{}]/);
      expect(text, at).not.toContain('不再往下降'); // 2026-12-17 创始人「去掉」
      expect(text, at).not.toMatch(/；；|：；|；\n/); // 第六轮回归：空的一条不留下多余的分号
      // 不出内部说法、家里人出生年的干支
      expect(text, at).not.toMatch(/排序参考|yuxiaji|规则集|（[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]）/);
    }
  }, 300_000);
});

describe('分享文字（E 区）', () => {
  it('E-03 今日诸事不宜：先说大结论，书上单列的放后面，不套括号', () => {
    const t = todayShare({ date: '2026-12-22', lunarLabel: '冬月十四', ganzhi: '庚午', huangHei: '黄道', yi: [], ji: ['诸事不宜', '月忌日', '月破（破日）', '祈福还愿'] });
    expect(jiBody(t)).toBe('搬家、签约、开业等大事（逢月忌日、破日）；另忌祈福还愿'); // 盲审七 y48f：「忌 大事另挑日子」听反了；第三十一批乙：没有宜办的大事那天，图上写「大事另挑日子」，复制的字同一句（原「大事都不宜」）
  });
  it('E-06 升降一句：先几部书合看，再升、再降，最后给结论；「已是上吉不再升」不写', () => {
    const j = day('dongtu', '2027-03-06', undefined, { gz: '壬戌', nv: '甲子', shan: '子', who: ['张哥', '张嫂'] });
    const line = tierLine(j, { jiaWord: '张哥家' });
    // 1.34.0（D-0031）：这天另有小犯土日、白虎日等三条说忌的旧书讲究叠到降一等，多一步；2027 年别的日子没有单逢年克又从上吉降的，照实改期望
    expect(line).toBe('房子朝向今年被年份五行所克；还有几条旧讲究说这天不太好，所以差一些；不看家里的情况时是「次吉」'); // 第八轮 T1、T7.4：不逐级报等级、不列旧讲究名目（原断言「几部古书合看本是「上吉」；……降成「次吉」；另有 3 条……降成「平」」）；第六轮 A-36：不写「年运克」
    expect(shareText({ ...opts('dongtu', '2027-03-06', undefined, { gz: '壬戌', nv: '甲子', shan: '子' }), jiaWord: '张哥家' })).not.toMatch(/不再往上升/);
  });
  it('E-26 婚嫁的羊刃降等不被截掉；E-10 婚嫁不写新娘称呼、套名', () => {
    const t = shareText(opts('jiaqu', '2027-02-21', { bride: '卯', groom: '戌', brideGz: '己卯', groomGz: '甲戌' }, undefined, { owners: { 己: '新人', 卯: '新人', 甲: '新人', 戌: '新人' } }));
    expect(t).toContain('这天是新人的羊刃日'); // 第八轮 T1：说成一句人话（原断言「和新人的配合：羊刃日」）
    expect(t).not.toMatch(/小林|我们俩|（己卯）/);
  });
  it('E-37 「对新娘自己不利」说成「不是新娘的大利月」', () => {
    const j = { level: '吉', ganzhi: '甲子', lunarLabel: '四月初一', reasons: [], ji: [], cautions: [], zonghe: { tier: '次吉', yes: ['a', 'b', 'c'], no: [], why: ['综合', '这个月（节气月四月）对新娘自己不利，降一等'], key: [] } } as unknown as AlmanacJudgedData;
    expect(tierLine(j, { jiaWord: '新人' })).toBe('这个月不是新娘的大利月，所以差一些'); // r14h-1（9ca441b2）：外面不写对谁不利（原断言「这个月对新娘稍有不利」）； 第八轮 T1（原断言「几部古书合看本是「上吉」；……降成「次吉」」）
  });
  it('P-05 家里人的出生年细节不写：「爸爸出生年的禄日」→「和我家很合」', () => {
    const j = { level: '吉', ganzhi: '甲申', lunarLabel: '初一', reasons: [], ji: [], cautions: [], zonghe: { tier: '上吉', yes: ['a', 'b'], no: [], why: ['综合'], key: [], xz: { veto: [], minor: [], good: ['本命丙禄在巳日'], notes: ['月建寅冲本命申'] } } } as unknown as AlmanacJudgedData;
    const t = shareText({ date: '2027-01-01', eventLabel: '理发剃头', judged: j, owners: { 丙: '爸爸', 申: '爸爸' }, jiaWord: '我家' });
    expect(t).toContain('和我家很合，所以更好'); // 第八轮 T1：不报「升成」（原断言「和我家很合，升成「」）
    // fix16 B2-09（r2·x5）：这个月冲谁直说（称呼＋属相，同 fix15 T25 冲煞、时辰一句；不写生年、禄日这类出生年细节）
    expect(t).not.toContain('旧俗讲究'); // D-0029：只提醒的那句（这个月冲爸爸的生肖）不进分享；第八轮 S6：配合栏那几条不算进「另有 N 条旧俗讲究」（原断言「另有 1 条旧俗讲究」）
    expect(t).not.toMatch(/禄」日|（丙|丙申/);
  });
  it('E-27、P-09 整年的太岁提醒不进分享，链接短码里没有生肖', () => {
    const j = day('titou', '2026-12-17', undefined, { gz: '甲子' });
    const s = dayShareLines({ date: j.date, judged: j, owners: { 甲: '我', 子: '我' }, ev: 'titou' });
    expect(s.heed).not.toMatch(/太岁/);
    expect(s.heedCodes).toBe('');
  });
  it('E-05 链接只带短码，落地页照码写回同一句', () => {
    const o = opts('chuxing', '2026-12-18', undefined, { gz: '甲戌' });
    const s = dayShareLines(o);
    expect(s.heedCodes).toMatch(/^gj(\.o\d)?$/); // 第十一轮 r12-6：「另有 N 条」也带短码
    expect(heedFromCodes('gj.cg.mt.J2210.J.n1.xbp', { bride: '卯' })).toEqual([HEED_CODE.gj, HEED_CODE.cg, say(HEED_CODE.mt), '这天交节，只有北京时间 22:10 以后能用', '这天交节，前后都没有能用的时辰', '有 1 部古书说不宜（说可以的更多）', '和新娘（属兔）相破（只提醒）']);
    expect(heedFromCodes('zz.x')).toEqual([]);
  });
  it('E-23 赤狗日写明意思；E-36 不再两个冒号连着', () => {
    expect(HEED_CODE.cg).toContain('台湾、闽南习俗这天不访客、不办喜事');
    const t = shareText(opts('dinghun', '2027-02-08', { bride: '卯', groom: '辰' }));
    expect(t).toContain(`要留意：${HEED_CODE.cg}`);
    // 第三次回归 t2 新发现 2：升降一句已说归忌（降一等），「要留意」不再说第二遍；不出现两个冒号
    const cx = shareText(opts('chuxing', '2026-12-18', undefined, { gz: '甲戌' }));
    expect(cx).toMatch(/逢归忌（《协纪》忌远回、归家），出发可以，回老家、回程的另挑日子/); // 第九轮 S1（x10-B2） // 第八轮 T1：不报降成哪一等（原断言「降成「X」」）；B3-11 归忌白话、回程另挑
    expect(cx.split('归忌').length - 1).toBe(1);
    expect(cx).not.toMatch(/：[^\n]{0,4}：/);
  });
  it('E-24 和新人相刑破害（只提醒）进分享，也进链接短码', () => {
    const o = opts('dinghun', '2027-02-08', { bride: '卯', groom: '辰' }, undefined, { xph: ['和新娘（属兔）相破'] });
    const s = dayShareLines(o);
    expect(s.heed).not.toContain('相破'); // D-0029：只提醒的不进分享文字，末尾说条数；第十一轮 r12-6：落地页和文字同几条，短码也只带条数（原断言带 xbp）
    expect(s.heed).toMatch(/另有 \d+ 条旧俗讲究/);
    expect(s.heedCodes.split('.')).not.toContain('xbp');
    expect(heedFromCodes(s.heedCodes).at(-1)).toBe(/另有 \d+ 条旧俗讲究/.exec(s.heed)![0]);
    // fix15 T25（w8，主会话）：家里人的点名是谁（称呼、属相；不写生年），和冲煞一句「冲到爸爸（属马）」一样
    expect(heedItems(o.judged, [], { xph: ['和爸爸（属马）相刑'] }).map((x) => x.text)).toContain('和爸爸（属马）相刑（只提醒）');
  });
  it('E-28 胎神：详情提醒了的，分享也带同一句', () => {
    const s = dayShareLines({ ...opts('banjia', '2026-12-24'), taishen: '这天在仓库、炉子一带、屋外西南方。' });
    expect(s.taishen).toBe('胎神：这天在仓库、炉子一带、屋外西南方（家有孕妇留意）');
    expect(shareImageContent({ ...opts('banjia', '2026-12-24'), taishen: '仓库。' }).lines).toContain('胎神：仓库（家有孕妇留意）');
  });
  it('E-29 推荐时辰和房子朝向相刑的，紧跟着说（不写坐山）', () => {
    const hours = [{ zhi: '戌', range: '19–21', verdict: '大吉', notes: ['刑破害注意：戌时与房子坐向（癸山）相刑（只提醒，不改等级）'] }] as never;
    expect(hourHeed(hours)).toBe('戌时和房子朝向相刑');
    // 1.28.0：2027-01-14 董公细判记票后不宜，换同一家上吉的 2026-12-08；1.29.0：12-08 逢《剋择讲义》入宅周堂值凶（《永吉》同说）不宜，换同一家次吉的 2026-12-17
    expect(shareText({ date: '2026-12-17', eventLabel: '搬家入宅', judged: day('banjia', '2026-12-17', undefined, { gz: '丙子', shan: '癸' }), hours })).not.toContain('戌时和房子朝向相刑'); /* 第八轮 T1.4：分享的好时辰只列时辰，相刑破害留在详情（原断言「；戌时和房子朝向相刑，不碍事」）；hourHeed 本身照旧（上一行） */ // fix15（w8 文字 12）：不再两层括号 // 第二次回归 C-15：推荐的好时辰不再叫人避开
  });
  it('E-31 「排序参考」不进分享', () => {
    expect(shareText(opts('kaoshi', '2026-12-09', undefined, { gz: '丙子' }))).not.toContain('排序参考');
  });
  it('E-15 书数说法：页面、分享同一句', () => {
    expect(plainVotes({ yes: ['a', 'b', 'c', 'd', 'e', 'f'], no: [] })).toBe(ALL_SEVEN);
    expect(plainVotes({ yes: ['a', 'b', 'c', 'd'], no: [] })).toBe('说到的 4 部古书都说可以'); // 第六轮回归 E-15：全站一种说法
  });
  it('E-32 为孩子办时，冲到的另一个孩子写「家里另一个孩子」', () => {
    expect(chongLine('辛未', { names: ['家里另一个孩子'] })).toBe('这天冲属牛、煞西；冲到家里另一个孩子（属牛）：当天留意即可' /* fix15 T20；fix16 A01a：不再叠「要去的可以另挑」；第八轮 R5：不说「不主事」 */);
  });
  it('E-09 v0：去掉家里的配合后的等级（归忌这类日子本身的降等算在里面）', () => {
    const j = day('chuxing', '2026-12-18', undefined, { gz: '甲戌' });
    expect(tierTrace({ ...j, zonghe: { ...j.zonghe!, xz: undefined } }).final).toBe(tierOf(j));
  });
});

describe('分享图（E 区）', () => {
  it('E-25 丧事素色，不盖红章「好日子」', () => {
    expect(sealOf('上吉', false, '', { sang: true })).toEqual({ text: '可以办', color: '#4a4a46', sub: '等级：上吉', hollow: false });
    expect(sealOf('上吉').text).toBe('好日子');
    expect(shareImageContent({ ...opts('anzang', '2026-12-12'), grave: true }).sang).toBe(true);
  });
  it('E-30 交节当天前后都没有能用的时辰：印章下直说', () => {
    expect(sealOf('平', true, '', { noHour: '这天交节，前后都没有能用的时辰' }).sub).toBe('古书说可以，但这天交节，前后都没有能用的时辰（平）');
  });
  it('E-34 加一行字最多 NOTE_MAX 个字（第九轮 S6：40 字两行），图上不超', () => {
    const x = shareImageContent({ ...opts('kaiye', '2026-12-18'), note: '小美美甲 · 开业大吉 · 欢迎新老顾客光临 · 地址某某路某号 · 电话 000-0000 1234' });
    expect(x.note!.length).toBe(NOTE_MAX);
  });
});

describe('签名（E-40）', () => {
  it('改了等级就核对不上，原样核对得上', async () => {
    const q = new URLSearchParams('e=banjia&d=2026-12-24&v=平&hs=辰巳未&h=n1');
    q.set('s', await signShare(DEV_SHARE_KEY, q));
    expect(await verifyShare(DEV_SHARE_KEY, q)).toBe(true);
    for (const [k, v] of [['v', '大吉'], ['v', '上吉'], ['h', 'gj'], ['hs', '辰']]) {
      const t = new URLSearchParams(q);
      t.set(k, v);
      expect(await verifyShare(DEV_SHARE_KEY, t)).toBe(false);
    }
  });
});

// ---------------------------------------------------------------- 落地页（组件）
const route = (r: Partial<PickRoute>): PickRoute => ({ event: 'banjia', month: '2026-12', date: '2026-12-24', bride: '', groom: '', ...r });
let verifyOk = true;
beforeEach(() => {
  localStorage.clear();
  verifyOk = true;
  vi.stubGlobal('fetch', vi.fn((u: string) => (String(u).includes('/verify') ? Promise.resolve(new Response(JSON.stringify({ ok: verifyOk }), { headers: { 'content-type': 'application/json' } })) : new Promise(() => {}))));
});
afterEach(() => {
  vi.unstubAllGlobals();
  history.replaceState(null, '', '#/');
});
const open = (hash: string, r: Partial<PickRoute>, ent: 'free' | 'member' | 'checking' = 'free', onRoute = vi.fn()) => {
  history.replaceState(null, '', hash);
  render(<StrictMode><PickView entitlement={ent} onRetryEntitlement={() => {}} initial={route(r)} onRoute={onRoute} /></StrictMode>);
  return onRoute;
};

describe('落地页（E 区）', () => {
  it('E-02 等级改成不存在的值：照样出分享卡，说「分享内容未通过核对」', async () => {
    open('#/pick?e=banjia&m=2026-12&d=2026-12-24&v=%E5%A4%A7%E5%90%89&s=abc', {});
    expect(await screen.findByText(/分享内容未通过核对，暂不显示原结论/)).toBeTruthy();
    expect(screen.getByText(whole('有人分享给你的日子'))).toBeTruthy();
  });
  it('E-21、根因①：还停在分享的那天就不改写地址（刷新后分享卡还在）', async () => {
    const hash = '#/pick?e=banjia&m=2026-12&d=2026-12-24&v=%E5%B9%B3&hs=%E8%BE%B0&h=n1&s=abc';
    const onRoute = open(hash, {});
    await waitFor(() => expect(document.body.textContent).toMatch(/要留意：有 1 部古书说不宜/));
    expect(location.hash).toBe(hash);
    expect(onRoute).not.toHaveBeenCalled();
  });
  it('E-08（y3）：链接、书签里的新人生肖打开后还在（开发模式副作用跑两遍也不清）', () => {
    const onRoute = open('#/pick?e=jiaqu&m=2027-05&d=2027-05-24&b=%E4%B8%91&g=%E4%BA%A5', { event: 'jiaqu', month: '2027-05', date: '2027-05-24', bride: '丑', groom: '亥' }, 'checking');
    expect((screen.getByLabelText('新郎生肖') as HTMLSelectElement).value).toBe('亥');
    expect((screen.getByLabelText('新娘生肖') as HTMLSelectElement).value).toBe('丑');
    expect(onRoute.mock.calls.at(-1)?.[0]).toMatchObject({ bride: '丑', groom: '亥' });
  });
  it('E-13、E-07、E-14：说明只一句，婚嫁写双方生肖；不再写「分享人是按他家」「几点办」', async () => {
    open('#/pick?e=jiaqu&m=2027-05&d=2027-05-24&b=%E4%B8%91&g=%E4%BA%A5&v=%E6%AC%A1%E5%90%89&h=mt&s=abc', { event: 'jiaqu', month: '2027-05', date: '2027-05-24', bride: '丑', groom: '亥' });
    expect(await screen.findByText(whole(/这是分享的人按新郎属猪、新娘属牛算的（不看房子朝向）。/))).toBeTruthy();
    expect(screen.getByText(whole(`要留意：${sayLite(HEED_CODE.mt)}`))).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/分享人是按他家|为什么、几点办|这是分享人那边算好的结果/);
  });
  it('E-13 丧事写过世的人和坟的坐山；E-35 坐山、生日收成一行，不推会员', async () => {
    open('#/pick?e=anzang&m=2026-12&d=2026-12-12&v=%E5%B9%B3&fz=1&s=abc', { event: 'anzang', date: '2026-12-12' });
    expect(await screen.findByText(whole(/这是分享的人按过世的人（或主祭的人）的出生年和坟背靠的方向（坐山）算的/))).toBeTruthy();
    expect(screen.getByRole('button', { name: '填一下' })).toBeTruthy();
    expect(screen.queryByText(/想按你自己家再看一遍/)).toBeNull();
  });
  it('E-16、E-19：链接里的孩子没有生日，不说「和会员看到的一样」；说明按孩子的生肖', async () => {
    open('#/pick?e=manyue&m=2026-12&d=2026-12-30&v=%E6%AC%A1%E5%90%89&v0=%E4%B8%8A%E5%90%89&w=%E5%8D%88&s=abc', { event: 'manyue', date: '2026-12-30', who: '午' });
    expect(await screen.findByText(byText(/这是分享的人按孩子（属马）的生肖算的，差了一些：不看孩子的生肖时是「上吉」/))).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/按链接里孩子的出生年算，和会员看到的一样/);
  });
  it('E-20：同生肖两个孩子，链接带同生肖序号（甲午、丙午都属马）', () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ single: true, birth: '1990-06-15', kids: [{ name: '大宝', birth: '2026-11-20' }, { name: '小宝', birth: '2026-11-21' }] }] })); // 第八轮 D15（k11）：剃胎头只列一岁以内的孩子；同一天生的双胞胎合成一个来办（D-0045），这里差一天
    const onRoute = open('#/pick?e=titai&m=2027-02&w=%E5%8D%882', { event: 'titai', month: '2027-02', date: null, who: '午2' }, 'checking');
    expect(screen.getByRole('button', { name: '小宝' }).getAttribute('aria-pressed')).toBe('true');
    expect(onRoute.mock.calls.at(-1)?.[0].who).toBe('午2');
  });
  it('E-22：从分享链接进来选了生肖，仍停在分享的那天', async () => {
    const onRoute = open('#/pick?e=dinghun&m=2027-02&d=2027-02-08&b=%E5%8D%AF&g=%E8%BE%B0&v=%E4%B8%8A%E5%90%89&s=abc', { event: 'dinghun', month: '2027-02', date: '2027-02-08', bride: '卯', groom: '辰' });
    fireEvent.change(screen.getByLabelText('新郎生肖'), { target: { value: '巳' } });
    await waitFor(() => expect(onRoute.mock.calls.at(-1)?.[0]).toMatchObject({ groom: '巳', date: '2027-02-08' }));
  });
  it('根因⑥：分享的是今天，不说「已经过去了」（按打开的人这里的日期）', async () => {
    const t = new Date();
    const today = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    open(`#/pick?e=chuxing&m=${today.slice(0, 7)}&d=${today}&v=%E5%B9%B3&s=abc`, { event: 'chuxing', month: today.slice(0, 7), date: today });
    await screen.findByText(whole('有人分享给你的日子'));
    expect(screen.queryByText(/这一天已经过去了/)).toBeNull();
  });
});

describe('分享图预览（E-11）', () => {
  it('点「分享图片」先出预览，再选保存或关闭', async () => {
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} }));
    render(<><ShareButtons image={async () => file} text={() => 'x'} /><SharePreview /></>);
    fireEvent.click(screen.getByRole('button', { name: '分享图片' }));
    expect(await screen.findByRole('dialog', { name: '分享图片预览' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '存成图片' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
