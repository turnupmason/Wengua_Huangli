/**
 * 第二次回归后修复（第三轮修，fx3：分享文字与解梦）：regress7 s4 新发现 2–6、s2 新发现（安葬分享属虎）。
 * 分享文字、分享图、落地页共用一条检查 oneSay：同一结论只说一次（同一生肖的冲、同一降等原因、「不动工就不受影响」）。
 * 只改说法，不改等级。
 */
import { setImmediate as yieldToRunner } from 'node:timers/promises';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { basisOf, eventMonth } from '../server/almanac';
import { COUPLE_EVENTS, FOR_WHO, pickArgs } from '../src/services/pickArgs';
import { chongFamily, familyGz, shareFam, type Jia } from '../src/services/jia';
import { tierOf, type AlmanacJudgedData, type EventId } from '../src/domain/almanacShared';
import { bestWhy } from '../src/domain/rank';
import { withShu, xzOwners } from '../src/domain/plain';
import { chongOf, chongZhi, dayShareLines, detailCautions, heedFromCodes, shareText, snapChongLine, type DayShareOpts } from '../src/domain/share';
import { sealOf, shareImageContent } from '../src/domain/shareImage';
import { LOOSE, matchZhougong, type ZhougongEntry } from '../src/domain/dream';
import { oldSay } from './oldSay';

const TODAY = '2026-12-11';
const ANI = '鼠牛虎兔龙蛇马羊猴鸡狗猪';
const count = (t: string, s: string) => t.split(s).length - 1;

/** 同一结论只说一次（分享文字、分享图、落地页共用）。返回违反的几条，空＝过。 */
export function oneSay(t: string): string[] {
  const bad: string[] = [];
  for (const a of ANI) {
    if (count(t, `冲属${a}`) > 1) bad.push(`「冲属${a}」说了 ${count(t, `冲属${a}`)} 遍`);
    if (t.includes(`过世的人属${a}`) && t.includes(`属${a}的家人`)) bad.push(`过世的人属${a}又说属${a}的家人`);
    if (new RegExp(`属${a}的[^（，；。\\n]{0,8}（属${a}）`).test(t)) bad.push(`属${a}说两遍`);
  }
  if (count(t, '不动工就不受影响') > 1) bad.push('「不动工就不受影响」说了两遍');
  if (/最多只算「凶」/.test(t) && /已按降一等算/.test(t)) bad.push('封顶凶又说已按降一等算');
  if (/相冲，(最多只算|降一等)/.test(t) && /天比地冲，只提醒/.test(t)) bad.push('同一个冲又说成天比地冲只提醒');
  for (const m of t.match(/[^；\n]*当天留意即可/g) ?? []) if (count(t, m) > 1) bad.push(`「${m}」说了两遍`);
  if (count(t, '当天留意即可') > 1) bad.push('「当天留意即可」说了两遍');
  return bad;
}

/** 照 PickView 的拼法（pickArgs → 判语 → 分享口吻、冲到谁）组一份分享选项。 */
function build(ev: EventId, date: string, jia: Jia, x: { wang?: string; fen?: string; bride?: string; groom?: string; linkGz?: string } = {}): DayShareOpts & { judged: AlmanacJudgedData; eventLabel: string } {
  const a = pickArgs({ event: ev, jia, today: TODAY, bride: x.bride ?? '', groom: x.groom ?? '', whoSel: null, linkGz: x.linkGz, fen: x.fen, wangBirth: x.wang });
  const j = (eventMonth(date.slice(0, 7), ev, a.couple, a.zhu).days as AlmanacJudgedData[]).find((d) => d.date === date)!;
  const kidName = a.kid ? a.kid.name || '孩子' : a.linkGz ? `属${ANI['子丑寅卯辰巳午未申酉戌亥'.indexOf(a.linkGz[1])]}的孩子` : '';
  const owners = a.kidGz ? { [a.kidGz[0]]: kidName, [a.kidGz[1]]: kidName, 事主: kidName } : xzOwners(a.zhu, !!jia.single || FOR_WHO.has(ev) || !!a.wangGz);
  const coupleEv = COUPLE_EVENTS.has(ev);
  const shareOwners = Object.fromEntries(Object.entries(owners).map(([k, v]) => [k, a.kidGz ? '孩子' : coupleEv ? '新人' : v === '你' ? '我' : v === '你们俩' ? '我们俩' : v]));
  const jiaWord = a.kidGz ? '孩子' : coupleEv ? '新人' : a.zang ? (a.wangGz ? '过世的人' : '主祭的人') : jia.single ? '我' : shareFam(jia);
  const names = [...new Set(chongFamily(jia, `?${chongZhi(j.ganzhi)}`, TODAY).map((h) => (h.name === '你' ? '我' : h.name)))];
  return {
    date, eventLabel: ev, judged: j, hours: basisOf(date, ev, a.couple, a.zhu).hours, ev, shan: a.zhu?.shan, owners: shareOwners, jiaWord, single: jia.single, grave: a.zang, couple: a.couple,
    chong: { names, known: familyGz(jia, TODAY).length > 0, small: FOR_WHO.has(ev) || ev === 'chuxing' },
    fam: jia.single ? '我' : a.kidGz ? '孩子' : a.zang ? (a.wangGz ? '过世的人' : '主祭的人') : '家里人',
  };
}
/** 一份分享的三处：复制文字、图上的字、落地页（短码写回的「要留意」＋冲一句）。 */
const three = (o: ReturnType<typeof build>) => {
  const s = dayShareLines(o);
  const img = shareImageContent(o);
  const landing = [...heedFromCodes(s.heedCodes, o.couple ?? {}), snapChongLine(o.ev!, chongOf(o.judged.ganzhi))].join('\n');
  return { text: shareText(o), img: [sealOf(img.tier, img.flatDown, '', img).sub, ...img.lines].join('\n'), landing };
};

const NONE: Jia = {};
const K8: Jia = { name: '我们家', birth: '1991-05-20', nvBirth: '1993-08-14', lead: '妻子', shan: '子', places: [{ name: '婆婆家', shan: '酉' }], elders: [{ name: '婆婆', year: 1965 }] } as Jia;
const W8: Jia = { name: '爸妈家', birth: '1962-08-20', nvBirth: '1964-11-03', nanName: '爸爸', nvName: '妈妈', lead: '丈夫', shan: '子', elders: [{ name: '外婆', year: 1938 }] } as Jia;
const W6: Jia = { name: '我们家', birth: '1988-05-20', nvBirth: '1990-08-12', nanName: '张磊', nvName: '小芳', lead: '丈夫', shan: '子', kids: [{ name: '儿子', birth: '2016-03-10' }], elders: [{ name: '妈妈', year: 1960 }] } as Jia;
const K23: Jia = { name: '我', single: true, sex: '女', nanName: '蔡小姐', birth: '1990-07-15' } as Jia;
const WIFE: Jia = { name: '妻子为主', birth: '1990-02-10', nvBirth: '1992-06-18', lead: '妻子', shan: '子' } as Jia;
const ENGAGED: Jia = { name: '我们俩', birth: '1998-04-02', nvBirth: '2000-06-11', engaged: true } as Jia;
const KIDS: Jia = { name: '测试孩子', birth: '1988-03-15', nvBirth: '1990-07-05', lead: '丈夫', kids: [{ name: '甲宝', birth: '2027-01-18' }, { name: '乙宝', birth: '2026-12-20' }] } as Jia;

describe('s4 新发现 2：搬家「只搬进去、不动工就不受影响」只说一次', () => {
  it('k8 我家 12/24：岁破、坐三煞合成一句', () => {
    const t = shareText(build('banjia', '2026-12-24', K8));
    expect(count(t, '不动工就不受影响'), t).toBe(1);
    expect(t).toContain('房子朝向2026年逢岁破、2026年逢坐三煞，只搬进去、不动工就不受影响'); // 第十轮 W（p12-6）：分享里写明哪一年，不写「今年」
  });
  it('安床说「只安床」', () => {
    const t = shareText(build('anchuang', '2026-12-24', K8));
    if (/不动工就不受影响/.test(t)) expect(t).toContain('只安床、不动工就不受影响');
    expect(t).not.toContain('只搬进去');
  });
});

describe('换资料复走 w8 爸妈家：升降一句已按爸爸算的冲，不再列进「只作提醒」', () => {
  it('搬家 12/24：外婆照点名，爸爸不再说「只作提醒」，天比地冲不再另说', () => {
    const W8N: Jia = { ...W8, shan: '午', places: [{ name: '新房', shan: '子', newHome: true }] } as Jia;
    for (const jia of [W8, W8N]) {
      const t = shareText(build('banjia', '2026-12-24', jia));
      // 1.29.0（D-0025 第 14 点）：这天入宅周堂值刑（《剋择讲义》《永吉》同说）已封顶凶，相冲这一条照写、写明不再往下降
      expect(t).toMatch(/这天和爸爸的生肖相冲(?!；)/ /* 第八轮 T1：说成一句人话，不写「和爸妈家的配合：相冲」（原断言）；D-0037 Q8 a：不利的点名是谁（原「和家里人」） */);
      expect(t).toContain('这天冲属虎、煞南；冲到外婆（属虎）：当天留意即可'); /* 第八轮 R5：不再说「X不主事」（读着像说他不算数），统一「当天留意即可」 */
      expect(t).not.toMatch(/冲到爸爸|天比地冲/);
    }
  });
});

describe('s4 新发现 3：安葬封顶「凶」时不再说「已按降一等算」', () => {
  it('w6 坟子山、过世父亲 1955：12/12、1/6', () => {
    for (const d of ['2026-12-12', '2027-01-06']) {
      const o = build('anzang', d, W6, { wang: '1955-02-10', fen: '子' });
      const t = shareText(o);
      expect(tierOf(o.judged), d).toBe('凶'); // 等级不变
      expect(t, d).toContain('2026年逢岁破、2026年逢坐三煞，所以不宜'); // 1月6日还没立春，仍算丙午年（2026） // 第九轮 S1（y2-T3）：凶日收尾说「所以不宜」 // 第八轮 T1：分享不逐级报等级（原断言「最多只算「凶」」），原因照说
      expect(t, d).not.toMatch(/最多只算|降成「|升成「/);
      expect(t, d).not.toContain('已按降一等算');
    }
  });
  it('没有岁破、三煞封顶，只有年克、阴府降一等的，照说「已按降一等算」（或升降一句已说）', () => {
    let seen = 0;
    for (const fen of ['午', '卯', '酉', '坤', '乾']) for (const m of ['2026-12', '2027-03']) {
      for (const d of eventMonth(m, 'anzang', undefined, { fen }).days as AlmanacJudgedData[]) {
        const xz = d.zonghe?.xz;
        if (!xz || xz.veto.length || !xz.minor.some((x) => /年克|阴府/.test(x))) continue;
        const t = shareText({ ...build('anzang', d.date, NONE, { fen }) });
        expect(t, d.date).toMatch(/已按降一等算|202[67]年(被年份五行所克|逢阴府)/);
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('s2 新发现、s4 新发现 4：安葬的冲只说一次，不叫「家人」', () => {
  it('只填过世的人 1938（属虎）12/12：升降一句说相冲降一等，冲煞一句只说孝子', () => {
    const t = shareText(build('anzang', '2026-12-12', NONE, { wang: '1938-03-15' }));
    // 1.29.0（D-0025 第 11 点）：戊寅生的过世的人逢庚申日是「寸土无光」（冲命、纳音又相剋），安葬不选，升降一句先说这一条
    expect(t).toMatch(/和过世的人的配合：(相冲，所以差一些|寸土无光)/);
    expect(t).toContain('这天冲属虎、煞南；属虎的孝子当天留意即可');
    expect(t).not.toMatch(/属虎的家人|过世的人属虎的，安葬降一等/);
  });
  it('不填我家 1/6：冲属兔一句里孝子留意，不再另起一行；没填过世的人不出假设句（第九轮回归 n3-RT3，原断言要「过世的人属兔的，安葬差一些」）', () => {
    const t = shareText(build('anzang', '2027-01-06', NONE));
    expect(t).toContain('这天冲属兔、煞东；属兔的孝子当天留意即可');
    expect(t).not.toContain('过世的人属兔的');
    expect(count(t, '冲属兔')).toBe(1);
    expect(t).not.toContain('属兔的家人');
  });
  it('跨页对比：选日子详情「留意」里的冲一句，和分享冲煞一句、落地页同一说法（不填过世的人）', () => {
    for (const d of eventMonth('2027-01', 'anzang').days as AlmanacJudgedData[]) {
      const c = detailCautions(d, 'anzang').find((x) => /^日冲属/.test(x.raw));
      if (!c) continue;
      const a = c.raw[3];
      const share = dayShareLines(build('anzang', d.date, NONE)).chong;
      // 第九轮回归（n3-RT3）：没填过世的人，详情、分享都不出「过世的人属×的，安葬降一等」假设句（原断言要有），只说孝子
      for (const t of [c.text, share]) {
        expect(t, d.date).toContain(`属${a}的孝子当天留意即可`);
        expect(t, d.date).not.toMatch(/过世的人属.的/);
      }
      // 第九轮 S2（w6-B3、x3-B5）：落地页不写「过世的人属×的，安葬降一等」假设句（分享人按过世的人算过、真冲到的链接带 wc 码），只说孝子
      expect(snapChongLine('anzang', a), d.date).toContain(`属${a}的孝子当天留意即可`);
      expect(snapChongLine('anzang', a), d.date).not.toContain('降一等');
    }
  });
  it('落地页的冲一句和分享同一说法', () => {
    expect(snapChongLine('anzang', '兔')).toBe('这天冲属兔的人：属兔的孝子当天留意即可。'); // 第九轮 S2（w6-B3）
  });
});

describe('s4 新发现 5：「属马的孩子（属马）」不说两遍', () => {
  it('会员没填我家打开孩子的链接（w=午）：为什么一句', () => {
    const a = pickArgs({ event: 'titai', jia: NONE, today: TODAY, bride: '', groom: '', whoSel: null, linkGz: '丙午' });
    // 1.31.0：原用的 2027-02-21（辛未）逢天瘟日，剃胎头《剋择讲义》《鳌头》同说不能用，改用同样是未日、仍次吉的 2027-03-17（乙未）
    const j = (eventMonth('2027-03', 'titai', undefined, a.zhu).days as AlmanacJudgedData[]).find((d) => d.date === '2027-03-17')!;
    const k = '属马的孩子';
    const w = bestWhy(j, { owners: { 丙: k, 午: k, 事主: k }, jiaWord: k });
    expect(w).toContain('和属马的孩子六合');
    expect(w).not.toMatch(/属马的孩子（属马）/);
  });
  it('withShu：名字里已有同一生肖不再补；没有照补', () => {
    expect(withShu('属马的孩子', '马')).toBe('属马的孩子');
    expect(withShu('甲宝', '马')).toBe('甲宝（属马）');
  });
});

// ---------------------------------------------------------------- 第 7 条：共用检查，覆盖搬家、安葬、婚嫁、孩子的事，不填我家与填我家
describe('同一结论只说一次：分享文字、分享图、落地页（oneSay）', () => {
  const CASES: [string, EventId, string[], Jia, Parameters<typeof build>[3]][] = [
    ['搬家 不填我家', 'banjia', ['2026-12', '2027-01'], NONE, {}],
    ['搬家 k8（以妻子为主）', 'banjia', ['2026-12', '2027-01'], K8, {}],
    ['搬家 w8 爸妈家', 'banjia', ['2026-12'], W8, {}],
    ['搬家 妻子为主', 'banjia', ['2026-12'], WIFE, {}],
    ['搬家 一个人', 'banjia', ['2026-12'], K23, {}],
    ['安葬 不填我家', 'anzang', ['2026-12', '2027-01'], NONE, {}],
    ['安葬 只填过世的人（属虎）', 'anzang', ['2026-12', '2027-01'], NONE, { wang: '1938-03-15' }],
    ['安葬 w6 过世的人＋坟子山', 'anzang', ['2026-12', '2027-01'], W6, { wang: '1955-02-10', fen: '子' }],
    ['安葬 w6 不填过世的人', 'anzang', ['2026-12', '2027-01'], W6, {}],
    ['安葬 k23 一个人', 'anzang', ['2026-12'], K23, { wang: '1956-03-10', fen: '午' }],
    ['婚嫁 双方生肖', 'jiaqu', ['2027-02', '2027-05'], NONE, { bride: '卯', groom: '戌' }],
    ['婚嫁 准备结婚', 'jiaqu', ['2027-05'], ENGAGED, { bride: '辰', groom: '寅' }],
    ['剃胎头 我家孩子', 'titai', ['2027-02'], KIDS, {}],
    ['剃胎头 链接里的孩子', 'titai', ['2027-02'], NONE, { linkGz: '丙午' }],
    ['满月酒 我家孩子', 'manyue', ['2027-01'], KIDS, {}],
    ['上梁 我家', 'shangliang', ['2026-12'], W6, {}],
  ];
  for (const [nm, ev, months, jia, x] of CASES)
    it(nm, () => {
      let n = 0;
      for (const m of months)
        for (const d of eventMonth(m, 'banjia').days as AlmanacJudgedData[]) {
          const o = build(ev, d.date, jia, x);
          if (!o.judged) continue;
          const { text, img, landing } = three(o);
          for (const [where, t] of [['文字', text], ['图', img], ['落地页', landing]] as const) expect(oneSay(t), `${nm} ${d.date} ${where}\n${t}`).toEqual([]);
          n++;
        }
      expect(n).toBeGreaterThan(20);
    }, 120_000);
});

// ---------------------------------------------------------------- s4 新发现 6：解梦蚕飞
const zg: ZhougongEntry[] = JSON.parse(readFileSync(resolve(__dirname, '../../../docs/sources/data/B097-zhougong.json'), 'utf8')).entries;
describe('s4 新发现 6：「梦见蚕在飞」对上「蚤飞不茧」（蚕飞）算贴近；I-07 的误配不回来', () => {
  const close = (q: string) => matchZhougong(zg, q).filter((e) => !LOOSE.has(e)).map((e) => e.ju);
  it('先解「飞起来」再解「蚕在飞」（同一页连着解），蚕飞仍算贴近，总评不说「没有贴近的句子」', () => {
    expect(close('梦见自己飞起来')).not.toContain('蚤飞不茧主小吉');
    for (const q of ['梦见蚕在飞', '梦见蚕飞']) {
      const es = matchZhougong(zg, q);
      expect(es.filter((e) => !LOOSE.has(e)).map((e) => e.ju), q).toContain('蚤飞不茧主小吉');
    }
  });
  it('再解「飞起来」：蚕飞又算只沾到（I-07 不回来）；追猫、开车撞墙同前', () => {
    close('梦见蚕在飞');
    const es = matchZhougong(zg, '梦见自己飞起来');
    expect(es.filter((e) => !LOOSE.has(e)).map((e) => e.ju)).not.toContain('蚤飞不茧主小吉');
    expect(oldSay('梦见自己飞起来').tone).toBe('');
    const car = matchZhougong(zg, '梦见自己开新车撞到了墙，车没事');
    const he = car.find((e) => e.ju === '鹤驾车主征代事');
    if (he) expect(LOOSE.has(he)).toBe(true);
    const cat = matchZhougong(zg, '梦见追一只猫');
    const bu = cat.find((e) => /猫捕鼠/.test(e.ju));
    if (bu) expect(LOOSE.has(bu)).toBe(true);
  });
});

// 连续多个同步重算期间也要给 Vitest 回传进度的机会。
afterEach(async () => { await yieldToRunner(); });
