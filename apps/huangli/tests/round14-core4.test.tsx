/** 第七轮试用中途先修（fix14，core4 算法与资料错）：C2–C13。C1（海外时区等级按北京）见 tests/round6-gz.test.ts。都不改等级。 */
import { readFileSync } from 'node:fs';
import { setImmediate as yieldToRunner } from 'node:timers/promises';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { answerFree, answerMember, basisOf, eventMonth, handleAlmanacRequest, leafAnswer, leafOf, oftenOf, teaserOf, tzFnOf } from '../server/almanac';
import { canUse, compareZonghe, isGood, noHourDay, tierOf, tzDiffSay, URGENT_SANG, type AlmanacEventAnswer, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { fetchTeaser, zhuWire } from '../src/services/api';
import { pickDefaults } from '../src/services/pickArgs';
import { baziOf, hehun, type HehunTables } from '../src/domain/hehun';
import { birthGz } from '../src/domain/lichun';
import { allYes, plainLead, plainVotes, slotBook, softJi, tierTrace } from '../src/domain/plain';
import { cnNums, fenOf, mainName, newCommission, sheetFile, sheetTitle, upWhoOf } from '../src/domain/pro';
import { rankMonth } from '../src/domain/rank';
import { shareText } from '../src/domain/share';
import { taishenHeed, taishenMonthWarn, taishenWarn } from '../src/domain/taishen';
import { chongFamily, chongPartners, LICHUN_NOTE, moveForWho, type Jia } from '../src/services/jia';
import { JiaCard } from '../src/ui/JiaCard';
import { partnerSay } from '../src/ui/common';
import Tools from '../src/ui/dianji/Tools';
import { toolSaved } from '../src/domain/dianji';

const src = (f: string) => readFileSync(resolve(f), 'utf8');

describe('C2（x13、x5）：一个人选了「女」再点已婚／准备结婚，生日进妻子／新娘那一行', () => {
  it('moveForWho：挪过去、挪回来', () => {
    const me: Jia = { sex: '女', birth: '1994-03-20', time: '08:30', tz: '', nanName: '小雅' };
    const w = moveForWho(me, true);
    expect(w).toMatchObject({ nvBirth: '1994-03-20', nvTime: '08:30', nvTz: '', nvName: '小雅' });
    expect(w.birth).toBeUndefined();
    expect(w.sex).toBeUndefined();
    expect(moveForWho(w, false)).toMatchObject({ sex: '女', birth: '1994-03-20', time: '08:30', nanName: '小雅' });
    // 男的、没选性别的、妻子已填的不挪
    expect(moveForWho({ sex: '男', birth: '1990-01-01' }, true)).toEqual({ sex: '男', birth: '1990-01-01' });
    expect(moveForWho({ birth: '1990-01-01' }, true)).toEqual({ birth: '1990-01-01' });
    expect(moveForWho({ sex: '女', birth: '1994-03-20', nvBirth: '1993-01-01' }, true).birth).toBe('1994-03-20');
  });
  for (const w of ['已婚', '准备结婚'] as const)
    it(`今日页「填生日」：点「女」、填生日，再点「${w}」`, () => {
      localStorage.clear(); sessionStorage.clear(); // 没存的现在切页也留着（盲审二 s25），上一条的别带进来
      render(<JiaCard lite />);
      fireEvent.click(screen.getByRole('button', { name: '女' }));
      fireEvent.change(document.querySelector('input[name="birth"]')!, { target: { value: '1994-03-20' } });
      fireEvent.click(screen.getByRole('button', { name: w }));
      expect((document.querySelector('input[name="nvBirth"]') as HTMLInputElement).value).toBe('1994-03-20');
      expect((document.querySelector('input[name="birth"]') as HTMLInputElement).value).toBe('');
      // 改回一个人，生日回到本人那一行，「女」仍选着
      fireEvent.click(screen.getByRole('button', { name: '一个人' }));
      expect((document.querySelector('input[name="birth"]') as HTMLInputElement).value).toBe('1994-03-20');
      expect(screen.getByRole('button', { name: '女' }).getAttribute('aria-pressed')).toBe('true');
    });
});

describe('C3（x14、x5）：正冲写这个人自己的生年干支', () => {
  it('合伙人 1992（壬申）：丙寅日冲申、水克火，正冲，gz 是壬申', () => {
    const j: Jia = { places: [{ name: '二店', shan: '子', shop: true, partner: { name: '老刘', year: 1992 } }] };
    expect(chongPartners(j, '?申', '', '丙寅')).toEqual([{ name: '老刘', gz: '壬申', zheng: true }]);
    // 合伙人 1988 戊辰：甲戌日天克地冲
    const k: Jia = { places: [{ name: '店', shan: '子', shop: true, partner: { name: '阿杰', year: 1988 } }] };
    expect(chongPartners(k, '?辰', '', '甲戌')[0]).toMatchObject({ gz: '戊辰', zheng: true });
    expect(chongFamily({ single: true, birth: '1988-06-12' }, '?辰', '2026-12-11', '甲戌')[0]).toMatchObject({ gz: '戊辰', zheng: true });
  });
  it('k13：张哥 1982 壬戌，2027-02-06 正冲写壬戌，口气同今日页「古书说最要避开」', () => {
    const f = leafOf('2027-02-06');
    const j: Jia = { nanName: '张哥', nvName: '张嫂', birth: '1982-05-10', nvBirth: '1984-08-20', lead: '丈夫', elders: [{ name: '张大爷', year: 1958 }] };
    const hit = chongFamily(j, f.chongGanzhi, '2026-12-11', f.ganzhi);
    const zg = hit.find((h) => h.name === '张哥')!;
    expect(zg).toMatchObject({ gz: '壬戌', zheng: true });
    expect(f.chongGanzhi).not.toBe('壬戌');
    expect(partnerSay([zg], '狗', '这天')).toBe('这天正冲合伙人张哥（壬戌年生，属狗）：要一起出面的，可以另挑日子。'); /* 第八轮 T3.3（组 E）＋R5-2：不说「不影响日子的等级」 */
    expect(src('src/ui/common.tsx') + '\n' + src('src/ui/AlmanacLeaf.tsx')).not.toMatch(/正冲` : ''\}：办大事宜谨慎/);
  });
  it('页面那两句不再用当天冲的干支当这个人的生年', () => {
    const c = src('src/ui/common.tsx') + '\n' + src('src/ui/AlmanacLeaf.tsx');
    expect(c).not.toMatch(/是\$\{f\.chongGanzhi\}年生的/);
  });
});

describe('C4（x19）：《鳌头通书》专门名单和逐日表各算一票，部数不重算（等级不变）', () => {
  const d0 = eventMonth('2026-12', 'manyue').days.find((x) => x.date === '2026-12-14')!;
  it('1.28.0（D-0024 第 1 点）起两票合一：满月酒 2026-12-14 只记专门名单那一票，叫《鳌头通书》', () => {
    expect(d0.zonghe!.slot).toBe('鳌头通书');
    expect([...d0.zonghe!.yes, ...d0.zonghe!.no]).not.toContain('鳌头通书');
    expect(slotBook(d0.zonghe!, '玉匣记')).toBe('《鳌头通书》');
    expect(plainVotes(d0.zonghe!)).not.toContain('各算一票');
  });
  // 1.27.0 的定稿快照两票都在：重印照旧按书数说、注明共几票
  const d = { ...d0, zonghe: { ...d0.zonghe!, tier: '上吉' as const, base: '上吉' as const, yes: ['玉匣记', '协纪辨方书', '鳌头通书', '臞仙（地和）', '历学会通'], no: [], unvoted: undefined, why: d0.zonghe!.why.slice(1) } };
  it('旧快照（1.27.0）满月酒 2026-12-14：上吉，「说到的 4 部古书」，注明共 5 票', () => {
    expect(tierOf(d)).toBe('上吉');
    expect(d.zonghe!.slot).toBe('鳌头通书');
    expect(d.zonghe!.yes).toHaveLength(5);
    const say = '说到的 4 部古书都说可以'; // 2026-12-17：票怎么算不给用户看
    expect(plainVotes(d.zonghe!)).toBe(say);
    expect(plainLead(d.zonghe!, '上吉')).toContain(say);
    expect(tierTrace(d).text).toContain(say);
    expect(tierTrace(d).text).not.toContain('5 部');
    expect(slotBook(d.zonghe!, '玉匣记')).toBe('《鳌头通书》专门名单');
    expect(slotBook(d.zonghe!, '鳌头通书')).toBe('《鳌头通书》逐日表');
    // 分享文字同一句
    const t = shareText({ date: d.date, judged: d, eventLabel: '满月酒', ev: 'manyue' });
    expect(t).toContain(say);
    expect(t).not.toContain('5 部');
  });
  it('有专篇的事照旧（搬家）；只有一票是《鳌头》名单的叫《鳌头通书》', () => {
    const b = [...eventMonth('2026-12', 'banjia').days, ...eventMonth('2027-01', 'banjia').days].find((x) => !x.zonghe!.no.length && x.zonghe!.yes.length >= 2)!;
    expect(b.zonghe!.slot).toBeUndefined();
    expect(plainVotes(b.zonghe!)).toBe(allYes(b.zonghe!.yes.length));
    expect(slotBook({ slot: '鳌头通书', yes: ['玉匣记'], no: [] }, '玉匣记')).toBe('《鳌头通书》');
  });
});

describe('C5（x12）：推算的输入先校验，再算、再记免费次数', () => {
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });
  it('古书论年：2027.5、2.027e3 拦下，不记次数', () => {
    render(<Tools id="nianjing" trial />);
    const input = document.querySelector('input[inputmode="numeric"]')!;
    for (const v of ['2027.5', '2.027e3']) {
      fireEvent.change(input, { target: { value: v } });
      fireEvent.click(screen.getByRole('button', { name: '看结果' }));
      // 第三十三批：年份框只收数字（小数点、e 打不进去），几项同一句错话；整页只说一次
      // 2026-12-14：错话移到年份框下、经 tidy() 防段尾单字（拆成几段文字），按整句数
      expect([...document.querySelectorAll('[role=alert]')].filter((e) => /年份请填 1901 到 2099/.test(e.textContent!)).length).toBe(1);
      expect(document.body.textContent!.match(/年份请填/g)!.length).toBe(1);
      expect(toolSaved('nianjing')).toBeUndefined();
    }
    fireEvent.change(input, { target: { value: '1800' } });
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    expect([...document.querySelectorAll('[role=alert]')].filter((e) => /年份请填 1901 到 2099/.test(e.textContent!)).length).toBe(1);
  });
  it('做七排期：过世的日子晚于今天拦下，不记次数', () => {
    render(<Tools id="zuoqi" trial />);
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: '2099-01-01' } });
    fireEvent.click(screen.getByRole('button', { name: '排日期' }));
    expect(document.body.textContent).toMatch(/过世的日子不能晚于今天/); // 第九轮 iOS 终版：「日子」整词不拆，包了不断行的 span，按整段文字找
    expect(toolSaved('zuoqi')).toBeUndefined();
    expect(document.body.textContent).not.toMatch(/头七 2099/);
  });
});

describe('C6（x17）：合婚、起名不填时刻的立春当天生日，和「我家」同一口径（当天就算新的一年）', () => {
  it('1995-02-04（立春在下午）：不填时刻乙亥（猪），填中午甲戌（狗）', () => {
    expect(birthGz('1995-02-04')).toBe('乙亥');
    expect(baziOf({ y: 1995, m: 2, d: 4 }).year).toBe('乙亥');
    expect(baziOf({ y: 1995, m: 2, d: 4 }).month).toBe('戊寅');
    expect(baziOf({ y: 1995, m: 2, d: 4 }).day).toBe(baziOf({ y: 1995, m: 2, d: 4, hh: 12 }).day);
    expect(baziOf({ y: 1995, m: 2, d: 4, hh: 12 }).year).toBe('甲戌');
    // 不是立春那天的照旧按中午
    expect(baziOf({ y: 1995, m: 2, d: 5 }).year).toBe('乙亥');
    expect(baziOf({ y: 1995, m: 2, d: 3 }).year).toBe('甲戌');
  });
  it('提醒一句与「我家」同一句', () => {
    expect(LICHUN_NOTE('女方')).toBe('女方的生日正好是立春那天：几点出生会影响属相，请填出生时刻（不填按当天就算新的一年）。');
  });
});

describe('C7（x16）：合婚总括写出各几项', () => {
  const json = (f: string) => JSON.parse(readFileSync(resolve('../../docs/sources/data', f), 'utf8'));
  const tables: HehunTables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json') };
  it('男 2002-03-10、女 2001-08-15：4 项半吉、2 项留意，不说成坏的占多', () => {
    const r = hehun({ y: 2002, m: 3, d: 10 }, { y: 2001, m: 8, d: 15 }, tables, 2026, '2026-12-11', { engaged: true });
    expect(r.summary).toContain('合起来看：没有特别好的一项（4 项半吉、2 项留意）。');
    expect(r.summary).not.toContain('要留意的比好的多一些');
  });
});

describe('C8（x16）：建房安葬「退一步」升等写清是和谁相合', () => {
  it('只有坟的坐山相合：和坟的坐山；人和山都有：两个都写', () => {
    expect(upWhoOf(['当日申日与房子坐向（壬山）三合'], '亡者', '坟的坐山')).toBe('坟的坐山');
    expect(upWhoOf(['当日申日与本命（戊寅）三合'], '亡者', '坟的坐山')).toBe('亡者');
    expect(upWhoOf(['当日申日与本命（戊寅）三合', '当日子日与房子坐向（壬山）同气'], '主事人', '房子坐山')).toBe('主事人、房子坐山');
    expect(src('src/ui/ProView.tsx')).not.toContain("'和主事人'}相合升一等");
  });
});

describe('C9（x15）、C10（x17）、C11（x20）：建房安葬日课', () => {
  it('C9：新建的坟的坐山是「不知道」，不随房子坐山', () => {
    const c = { ...newCommission('zaozang', '2027-01'), items: ['shuzao', 'anzang'], shan: { shan: '午', jian: '' } };
    expect(fenOf(c)).toBeNull();
    expect(fenOf({ shan: { shan: '午', jian: '' } })).toEqual({ shan: '午', jian: '' }); // 旧委托只有一个坐山照旧
  });
  it('C10：新建的安葬默认亡者（算法本来按亡者），单子印「亡者」', () => {
    expect(mainName(newCommission('zaozang', '2027-01'), 'anzang')).toBe('亡者');
  });
  it('C11：竖排备注的日期写「十二月十四日」，前面留空；只勾安葬的标题叫安葬日课', () => {
    expect(cnNums('頭七 12/14、三七 12/28')).toBe('頭七　十二月十四日、三七　十二月二十八日');
    expect(cnNums('出殡2027/2/23')).toBe('出殡二〇二七年二月二十三日');
    expect(cnNums('巳时 9:00')).toBe('巳时九点整');
    expect(sheetTitle('zaozang', ['anzang'])).toBe('安葬日课');
    expect(sheetTitle('zaozang', ['shuzao'])).toBe('建房日课');
    expect(sheetTitle('zaozang', ['shuzao', 'anzang'])).toBe('建房安葬日课');
    expect(sheetTitle('ruzhai', ['banjia'])).toBe('入宅日课');
    expect(sheetFile({ id: 'K1', type: 'zaozang' }, { office: '', version: 1, home: true, items: [{ itemId: 'anzang' }] as never }, '竖排单')).toBe('安葬日课-竖排单-第1版.png');
  });
});

describe('C12（x5）：家有孕妇，选日子安床、搬家跟日课单同一句胎神提醒', () => {
  it('一句话：月胎神、日胎神（癸巳占房床）、安灶说灶、搬家说床先不动', () => {
    expect(taishenMonthWarn('腊月初七', 'anchuang')).not.toBe('');
    expect(taishenHeed('腊月初七', '癸巳', 'anchuang')).toBe('农历腊月、正月胎神在床，这天胎神也正在床，安床能等的过了农历正月再办，等不了的另挑一天');
    expect(taishenHeed('腊月初八', '甲午', 'anchuang')).toBe('农历腊月、正月胎神在床、这天不在，安床能等的过了农历正月再办，等不了的这天可以办');
    expect(taishenHeed('二月初八', '癸巳', 'anchuang')).toBe('这天胎神正在床，介意的安床另挑一天（老说法，只提醒，等级不变）');
    expect(taishenHeed('腊月初七', '甲午', 'banjia')).toBe('农历腊月、正月胎神在床、这天不在：搬家时床先不动，安床可提前或延后');
    expect(taishenHeed('冬月初七', '甲午', 'anzao')).toBe('农历冬月胎神在灶、这天不在，安灶能等的过了农历冬月再办，等不了的这天可以办'); // 1.28.0（D-0024 第 13 点）安灶胎神月同安床排后
    expect(taishenHeed('二月初八', '甲午', 'chuxing')).toBe('');
    expect(taishenWarn('腊月初七', '癸巳', 'anchuang')).toContain('这天胎神也正在床');
  });
  it('2027-01 安床：免费预告与会员最吉同一天（胎神在床的同级排后），并带同一句', () => {
    const days = eventMonth('2027-01', 'anchuang').days.filter((d) => d.date >= '2027-01-01');
    const prefer = { of: (d: (typeof days)[number]) => (taishenMonthWarn(d.lunarLabel, 'anchuang') ? 0 : 1), loss: '这个月胎神在床（家有孕妇，安床排后）', notTop: true };
    const r = rankMonth(days.filter((d) => isGood(d) && !noHourDay(d)), false, prefer);
    const best = r.best[0];
    const t = teaserOf('2027-01', 'anchuang', undefined, '2027-01-01', undefined, undefined, true);
    expect(t.best!.date).toBe(best.date);
    expect(t.best!.ts ?? '').toBe(taishenHeed(best.lunarLabel, best.ganzhi, 'anchuang'));
    expect(teaserOf('2027-01', 'anchuang', undefined, '2027-01-01').best!.ts).toBeUndefined();
  });
  it('D-0023 第 10 点「同级排后、不当最吉」：有别的好日子时，胎神在床月份的安床不当最吉（k1：1/23 上吉在腊月）', () => {
    const zhu = { gz: '癸酉', nv: '乙亥', shan: '卯' };
    for (const z of [undefined, zhu]) {
      const days = [...eventMonth('2027-01', 'anchuang', undefined, z).days, ...eventMonth('2027-02', 'anchuang', undefined, z).days].filter((d) => d.date >= '2026-12-11');
      const good = days.filter((d) => isGood(d) && !noHourDay(d));
      const prefer = { of: (d: (typeof days)[number]) => (taishenMonthWarn(d.lunarLabel, 'anchuang') ? 0 : 1), loss: '这个月胎神在床（家有孕妇，安床排后）', notTop: true };
      const r = rankMonth(good, false, prefer);
      // 有不在胎神月的好日子（上吉、次吉）就不拿胎神月的当最吉；只有「平」的不顶
      const alt = good.find((d) => prefer.of(d) && tierOf(d) !== '平');
      if (alt) expect(taishenMonthWarn(r.best[0].lunarLabel, 'anchuang')).toBe('');
      else expect(tierOf(r.best[0])).not.toBe('平');
      // 等级更高的胎神日，说明里写「不当最吉」
      if (alt && good.some((d) => !prefer.of(d) && tierOf(d) !== tierOf(r.best[0]))) expect(r.behind.some((x) => /不当最吉|就先选别的/.test(x.why))).toBe(true); // D-0037 Q2：说「有别的日子时不当第一张」
      // 不带 notTop（安葬《永吉》同级排前那种）照旧按等级取第一
      const rank = (t: string) => ['上吉', '次吉', '平'].indexOf(t);
      expect(rank(tierOf(rankMonth(good, false, { ...prefer, notTop: undefined }).best[0]))).toBe(Math.min(...good.map((d) => rank(tierOf(d)))));
    }
  });
});

describe('C13（x5）：宝宝日课核对单不同时说「不算忌」和「诸事不宜」', () => {
  it('月忌日这件事不算忌的，那一条 ji 不再打 ✕', () => {
    const j = { zonghe: { why: ['月忌日：《协纪辨方书》卷十说月忌日宜这件事，不算忌（只提醒）'] } };
    expect(softJi(j, '月忌日')).toBe(true);
    expect(softJi({ zonghe: { why: [] } }, '月忌日')).toBe(false);
    expect(softJi(j, '受死日')).toBe(false);
    expect(src('src/ui/ProView.tsx')).toContain("j.ji.filter((x) => !softJi(j, x))");
  });
});

describe('C14（k1）：免费预告与会员同一套资料、同一等级与天数（免费只是看得少）', () => {
  const K1: Jia = { name: '我們倆', engaged: true, nanName: '阿宏', nvName: '小雯', birth: '1993-03-02', tz: 'Asia/Taipei', nvBirth: '1995-06-18', nvTz: 'Asia/Taipei', lead: '妻子', shan: '卯', places: [{ name: '新房', shan: '乾', newHome: true }], elders: [{ name: '婆婆', year: 1966 }] };
  const ONE: Jia = { name: '我', single: true, sex: '男', birth: '1998-08-16', time: '09:30' };
  const WED: Jia = { name: '我们家', birth: '1991-11-02', nvBirth: '1993-07-18', shan: '子', lead: '丈夫' };
  const TODAY = '2026-12-11';
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(`${TODAY}T10:00:00+08:00`));
    // 按北京时间比（海外按当地钟点判时段里能用的时辰，O-06；那一路见 round6-gz 第七轮 C1）
    vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(-480);
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(u, 'http://x');
      const a = await handleAlmanacRequest(
        { method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) },
        { supabaseUrl: '', supabaseAnonKey: '', member: async () => true },
      );
      return new Response(JSON.stringify(a.body), { status: a.status });
    }));
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  const cnt = (ds: AlmanacJudgedData[]) => ({ top: ds.filter((d) => tierOf(d) !== '平').length, flat: ds.filter((d) => tierOf(d) === '平').length });
  for (const [jn, jia] of [['k1 准备结婚以妻子为主', K1], ['一个人', ONE], ['已婚', WED], ['不填', {} as Jia]] as const)
    it(jn, async () => {
      const off: string[] = [];
      for (const ev of ['jiaqu', 'dinghun', 'banjia', 'kaiye', 'chuxing'] as const)
        for (const month of ['2026-12', '2027-01', '2027-02', '2027-03']) {
          const a = pickDefaults(ev, jia, TODAY);
          if (ev === 'jiaqu' && !a.couple) continue;
          const from = TODAY; // 选日子页免费预告的 from 是今天（满月等另算）
          const t = await fetchTeaser(month, ev, from, a.couple, a.zhu);
          const m = (answerMember(JSON.parse(JSON.stringify({ kind: 'event', month, event: ev, ...(a.couple ? { couple: a.couple } : {}), ...(zhuWire(a.zhu) ? { zhu: zhuWire(a.zhu) } : {}) }))).body as AlmanacEventAnswer).days;
          const good = m.filter((d) => d.date >= from && isGood(d) && canUse(ev, d));
          const c = cnt(good);
          if (t.top !== c.top || t.flat !== c.flat) off.push(`${ev} ${month} 天数 免费 ${t.top}+${t.flat} 会员 ${c.top}+${c.flat}`);
          if (t.best) {
            const best = good.find((d) => d.date === t.best!.date);
            const topTier = tierOf([...good].sort(compareZonghe)[0]); // D-0037 Q1：喜事逢初一、赤狗这类跨档排后，最好的一天按同一排法
            if (!best || tierOf(best) !== t.best.tier || (!URGENT_SANG.has(ev) && t.best.tier !== topTier)) off.push(`${ev} ${month} 最好 免费 ${t.best.date} ${t.best.tier} 会员 ${best ? tierOf(best) : '无'}/${topTier}`);
          }
          if (t.year) {
            const y = (answerMember(JSON.parse(JSON.stringify({ kind: 'year', month, event: ev, ...(a.couple ? { couple: a.couple } : {}), ...(zhuWire(a.zhu) ? { zhu: zhuWire(a.zhu) } : {}) }))).body as { days: AlmanacJudgedData[] }).days.filter((d) => d.date >= from && canUse(ev, d));
            const yc = cnt(y);
            if (t.year.top !== yc.top || t.year.flat !== yc.flat) off.push(`${ev} ${month} 全年 免费 ${t.year.top}+${t.year.flat} 会员 ${yc.top}+${yc.flat}`);
          }
        }
      expect(off).toEqual([]);
    });
  // 1.34.0（D-0031）曾叠到次吉；1.40.0（D-0035 F01 ③）婚嫁不再叠加，回到上吉，仍是这个月最好的一天
  it('k1 婚嫁 2027-02-21：免费与会员都是上吉', async () => {
    const a = pickDefaults('jiaqu', K1, TODAY);
    expect(a.couple?.brideGz && a.couple?.groomGz).toBeTruthy();
    const t = await fetchTeaser('2027-02', 'jiaqu', TODAY, a.couple, a.zhu);
    expect(t.best).toMatchObject({ date: '2027-02-21', tier: '上吉' });
  });
});

describe('C1（x18、x16，O-06 不变）：海外等级按当地钟点；宜忌照书按北京日期；不同的那天才说一句', () => {
  const ZONES = { 洛杉矶: 'America/Los_Angeles', 伦敦: 'Europe/London', 东京: 'Asia/Tokyo', 北京: 'Asia/Shanghai' } as const;
  it('等级符合 O-06：小寒 2027-01-05 开业——洛杉矶上吉、北京与东京平；平常日各地相同', () => {
    const t = (z: string, d: string, e: 'kaiye' | 'banjia' = 'kaiye') => eventMonth(d.slice(0, 7), e, undefined, undefined, tzFnOf(z)!).days.find((x) => x.date === d)!;
    expect(tierOf(t(ZONES.洛杉矶, '2027-01-05'))).toBe('上吉');
    expect(tierOf(t(ZONES.东京, '2027-01-05'))).toBe('平');
    expect(tierOf(t(ZONES.北京, '2027-01-05'))).toBe('平');
    for (const z of Object.values(ZONES)) expect(tierOf(t(z, '2027-01-16'))).toBe(tierOf(t(ZONES.北京, '2027-01-16')));
  });
  it('说明只在和北京不同的那天出现（2027-01、2027-02 × 开业、搬家、出行 × 四地）', () => {
    for (const [zn, z] of Object.entries(ZONES))
      for (const e of ['kaiye', 'banjia', 'chuxing'] as const)
        for (const m of ['2027-01', '2027-02']) {
          const bj = eventMonth(m, e).days;
          for (const d of eventMonth(m, e, undefined, undefined, tzFnOf(z)!).days) {
            const b = bj.find((x) => x.date === d.date)!;
            const diff = tierOf(d) !== tierOf(b);
            expect(!!d.tzDiff, `${zn} ${e} ${d.date}`).toBe(diff);
            expect(!!tzDiffSay(tierOf(d), d.tzDiff), `${zn} ${e} ${d.date}`).toBe(diff);
            if (diff) expect(d.tzDiff!.bj).toBe(tierOf(b));
          }
        }
  });
  it('洛杉矶 1/5 开业：详情、常看、分享同一句；改按北京就没有', () => {
    const la = basisOf('2027-01-05', 'kaiye', undefined, undefined, -960).judged!;
    const say = '这是按你所在地的钟点算的（7–11 点有能用的时辰）；在国内办（按北京时间）只算「平」';
    expect(tzDiffSay(tierOf(la), la.tzDiff)).toBe(say);
    const often = oftenOf('2027-01-05', 1, [{ e: 'kaiye' }], tzFnOf(ZONES.洛杉矶)!).days[0].tiers[0];
    expect(tzDiffSay(often.tier, often.tzDiff)).toBe(say);
    expect(shareText({ date: la.date, judged: la, eventLabel: '开业开张', ev: 'kaiye' })).toContain('这是按分享人所在地的钟点算的（7–11 点有能用的时辰）');
    expect(basisOf('2027-01-05', 'kaiye').judged!.tzDiff).toBeUndefined();
    // 东京反过来：当地 23:10 才交节
    const tk = eventMonth('2027-01', 'kaiye', undefined, undefined, tzFnOf(ZONES.东京)!).days.find((x) => x.date === '2027-01-05')!;
    expect(tk.tzDiff).toBeUndefined(); // 东京和北京都「平」，不说
  });
  it('宜忌照书按北京日期，不随时区变（今日页撕页、会员按我家的撕页）', () => {
    for (const d of ['2027-01-05', '2027-02-04', '2027-01-16'])
      for (const z of Object.values(ZONES)) {
        // 第八轮三 today#6：接口给的撕页另带 smallWhy（leafAnswer＝leafOf＋说明），比的仍是不随时区变
        expect(answerFree('/api/almanac/day', new URLSearchParams({ d, tzn: z })).body).toEqual(leafAnswer(d));
        expect(answerMember({ kind: 'leaf', date: d, zhu: { gz: '戊寅' }, tzn: z }).body).toEqual(leafAnswer(d, { gz: '戊寅' }));
      }
    // 1.36.0：祈福还愿按合看（凶）不进宜栏，这天北京宜栏空
    expect(leafOf('2027-01-05').yi).toEqual([]);
  });
});

// 连续计算整组月份可能超过一分钟，逐例让出事件循环，避免进度消息超时。
afterEach(async () => { await yieldToRunner(); });
