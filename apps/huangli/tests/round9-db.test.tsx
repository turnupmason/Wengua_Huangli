/**
 * 第九轮 DB 组：落实 D-0037（Q7 日子定死的事先说照常办、Q8 称呼、Q9 安门三煞说清、Q10 破土页指引、Q12 常看默认与「拿手机的是我」）
 * 与各组留下的几条（室内装修别书的动土提醒、五黄句语序、死规则、家用版「请懂行的人」等）。只改说法、默认，不改任何一天的等级。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { pickSource } from './pickSource';
import { basisOf, eventMonth, folkNotes } from '../server/almanac';
import { dayFacts } from '../server/yuxiaji';
import { folkFixedOf, tierOf } from '../src/domain/almanacShared';
import { elseSay, goAnyway } from '../src/domain/calendarShare';
import { fixedDay, fixedOf, jieLingOf, personOf, shareText, tierLine } from '../src/domain/share';
import { sealOf, shareImageContent } from '../src/domain/shareImage';
import { mergeNotes, shaWait } from '../src/domain/pro';
import { smallSay } from '../src/domain/plain';
import { aliasOf, chongFamily, famWho, jiaNames, realNames, setWho, type Jia } from '../src/services/jia';
import { toFanFor } from '../src/domain/fanti';
import { oftenDefault } from '../src/ui/TodayView';
import { toolsSrc } from './toolsSrc';

const src = (f: string) => readFileSync(resolve(__dirname, '../src', f), 'utf8');
const dayOf = (month: string, ev: Parameters<typeof eventMonth>[1], date: string, zhu?: Parameters<typeof eventMonth>[3]) => eventMonth(month, ev, undefined, zhu).days.find((d) => d.date === date)!;

describe('D-0037 Q7 B：日子定死的事先说照常办，等级放后（等级不变）', () => {
  it('小年祭灶：腊月廿三北方小年、廿四南方小年，逐日提醒第一句照节令认', () => {
    expect(folkFixedOf('jizao', 12, 23)).toBe('北方小年');
    expect(folkFixedOf('jizao', 12, 24)).toBe('南方小年');
    expect(folkFixedOf('jizao', 12, 22)).toBe('');
    const f = dayFacts('2027-01-30'); // 腊月廿三
    expect(f.lunarMonth).toBe(12);
    expect(f.lunarDay).toBe(23);
    const d = dayOf('2027-01', 'jizao', '2027-01-30');
    expect(jieLingOf(d.cautions)).toMatch(/^这天是北方小年：按节令祭灶、送灶君的，日子是定的，照常办，下面帮你挑时辰；下面的等级是给另外择日办的人看的$/);
    expect(fixedDay(d.cautions)).toBe('这天是北方小年');
  });
  it('正月初四到初八开市：开业开张照节令认，初三、初九不认；别的事不认', () => {
    expect(folkFixedOf('kaiye', 1, 8)).toBe('正月初八');
    expect(folkFixedOf('kaiye', 1, 3)).toBe('');
    expect(folkFixedOf('kaiye', 1, 9)).toBe('');
    expect(folkFixedOf('banjia', 1, 8)).toBe('');
    const d = dayOf('2027-02', 'kaiye', '2027-02-13'); // 正月初八（v6：大凶）
    expect(d.lunarLabel).toBe('正月初八');
    expect(fixedDay(d.cautions)).toBe('这天是正月初八');
    expect(folkNotes('kaiye', dayFacts('2027-02-13')).join()).toMatch(/按节令开市（民间正月初四到初八开工开市，各地不一）的，日子是定的，照常开门，下面帮你挑时辰/);
  });
  it('清明扫墓：照习俗当天办，也说下面帮你挑时辰', () => {
    expect(folkNotes('saomu', dayFacts('2027-04-05')).join()).toMatch(/这天是清明：按节令扫墓、上坟的，照习俗当天办，不必另挑日子，下面帮你挑时辰；/);
  });
  it('考试面试：分享第一行先说照常去考，等级放括号；不再说「这天不宜考试、面试」；印章写「照常去」', () => {
    const j = dayOf('2027-06', 'kaoshi', '2027-06-07'); // v1 高考第一天
    expect(tierOf(j)).toMatch(/凶/);
    expect(fixedOf('kaoshi', j)).toBe('考试、面试的日子是定的');
    expect(fixedOf('qiyue', j)).toBe('');
    const t = shareText({ date: j.date, eventLabel: '考试面试', judged: j, ev: 'kaoshi', own: true }); // 第三十三批第 11 组：别人定的只写「照定好的时间去」（D-0042），这一份是自己挑日子考的
    expect(t.split('\n')[0]).toMatch(new RegExp(`日，考试、面试的日子是定的，照常去考（还能挑日子的：这天${tierOf(j)}）$`) /* 2026-12-21：不用「 —— 」拼 */);
    expect(t).not.toMatch(/这天不宜考试、面试/);
    const img = shareImageContent({ date: j.date, eventLabel: '考试面试', judged: j, ev: 'kaoshi', own: true });
    expect(img.fixed).toBe('考试、面试的日子是定的');
    expect(sealOf(img.tier, false, '', { fixed: img.fixed }).text).toBe('照常去'); // 第三十三批第 11 组：和页面第一句同一个说法；白事、过节的照旧「照常办」
  });
  it('考试好日子照旧先说等级', () => {
    const good = eventMonth('2027-06', 'kaoshi').days.find((d) => /吉/.test(tierOf(d)))!;
    expect(fixedOf('kaoshi', good)).toBe('');
  });
  it('撕页、常看、详情、文昌位的接法：先说照常去考', () => {
    expect(goAnyway('kaoshi')).toBe('考试、面试的日子是定的，照常去考'); // 第十一轮 D-0039：钟点由页面接在后面
    const common = src('ui/AlmanacLeaf.tsx');
    expect(common).toMatch(/const go = [^\n]*goGo\(event[^)]*\);/); // 平的考试、入职也只说照常去（N01-4）
    expect(common).toMatch(/\) : go \? \(/);
    expect(elseSay('凶', 'kaoshi')).toBe('还能挑日子的看这里：这天凶'); // 等级放后一行；原来找源码里的字样，写法一改就红
    expect(src('ui/TodayView.tsx')).toMatch(/考试的日子是定的，照常去考\$\{member && [^}]*'，点它挑时辰'/ /* 第十轮复测 p01-N2：时辰会员才看得到，免费不说 */) // 第九轮 iOS 终版：收成一行;
    expect(pickSource).not.toMatch(/这天不宜考试、面试；考试、面试的时间多是对方定的/);
    const wc = src('ui/dianji/tools/WenchangTool.tsx');
    expect(wc).toContain('考试、面试的日子改不了，照常去就好');
    expect(wc).not.toContain('「选日子 › 考试面试」这天是「'); // 第十轮 z7-N2：好兆头旁边不再摆「凶」
  });
});

describe('D-0037 Q8：分享里不利的点名是谁；日课单开店、丧事按我家称呼', () => {
  it('personOf：按服务器条目里的出生年认人，你→我，两人同属不点名', () => {
    const ow = { 甲: '爸爸', 子: '爸爸', 乙: '妈妈', 丑: '妈妈', 事主: '爸爸' };
    expect(personOf('本命旬空日（甲子旬空戌亥）', ow)).toBe('爸爸');
    expect(personOf('日支未冲女主人本命丑', ow)).toBe('妈妈');
    expect(personOf('本命羊刃日（甲命刃在卯）', ow)).toBe('爸爸');
    expect(personOf('本命天罡四煞（子命忌未日）', ow)).toBe('爸爸');
    expect(personOf('本命旬空日（甲子旬空戌亥）', { 子: '你' })).toBe('我');
    expect(personOf('本命旬空日（甲子旬空戌亥）', { 子: '你们俩' })).toBe('');
  });
  it('升降一句：「这天是爸爸出生年的空亡日」，好的仍写「和我家很合」', () => {
    const zhu = { gz: '甲子', nv: '乙丑' };
    const ow = { 甲: '爸爸', 子: '爸爸', 乙: '妈妈', 丑: '妈妈', 事主: '爸爸', 女主人: '妈妈' };
    const days = eventMonth('2027-01', 'qifu', undefined, zhu).days.filter((d) => d.zonghe?.xz?.minor.some((x) => /旬空/.test(x)) && !d.zonghe.xz.veto.length);
    expect(days.length).toBeGreaterThan(0);
    const line = tierLine(days[0], { owners: ow, jiaWord: '我家' });
    expect(line).toMatch(/这天是爸爸出生年的空亡日/);
    expect(line).not.toMatch(/家里人出生年的空亡日/);
  });
  it('「按谁的出生年不宜」用以谁为主的那位，不说「家里人」；分享照大家的算，不点名（D-0045 第十二节）', () => {
    expect(smallSay({ titou: '凶' }, { own: { ids: ['titou'], who: '阿凯' } })).toMatch(/^理发按阿凯的出生年不宜/);
  });
  it('日课单带入：开店、丧事的家里人按「我家」称呼，宅类照叫女主人', () => {
    expect(src('ui/ProView.tsx')).toMatch(/j\.single \|\| j\.engaged [^?]*\|\| isShop\(c\.type\) \|\| c\.type === 'sangshi' [^?]*\? name : name === nvn \? '女主人'/);
  });
});

describe('D-0037 Q9 A：安门坐山逢今年三煞，卡上直说要等明年；装修开工先提醒', () => {
  const day = (date: string, veto: string[]) => ({ date, zonghe: { xz: { veto, minor: [], good: [], notes: [] } } }) as never;
  const sha = '房子坐向（酉山）今年逢坐三煞（丁未年三煞在申酉戌、坐煞丙丁）';
  it('每一天都因坐山三煞挑不出：说坐几山、哪一年、要等明年；有入宅的说跟着等', () => {
    const s = shaWait([day('2027-03-01', [sha]), day('2027-03-02', [sha])], '2027-02-20', { ruzhai: true });
    expect(s).toBe('房子坐酉山（大门朝东），丁未年犯三煞：按坐山算，今年不宜装大门，要等明年（立春以后）；要先装好门再入宅的，也跟着等明年（下面的入宅先没算装门，照常排）。这是整年的讲究，不是这些天本身不好');
    expect(shaWait([day('2027-03-01', [sha])], '2027-02-20', { shop: true })).toMatch(/^店坐酉山（店门朝东），丁未年犯三煞：按坐山算，今年不宜装店门，要等明年（立春以后）。/);
  });
  it('有一天不是因三煞（别的原因）就不说', () => {
    expect(shaWait([day('2027-03-01', [sha]), day('2027-03-02', ['房子坐向（酉山）今年逢岁破'])], '2027-02-20')).toBe('');
    expect(shaWait([], '2027-02-20')).toBe('');
  });
  it('卡上接法：安门卡 0 候选用这句；装修开工卡先提醒', () => {
    const pv = src('ui/ProView.tsx');
    expect(pv).toMatch(/it\.id === 'anmen' && !good\.length \? shaWait\(days \?\? \[\], today/);
    expect(pv).toMatch(/it\.id === 'dongtu' && \(\(ad\) => !!ad && <p className="pro-why">\{tidy\(`先提醒：\$\{ad\}；装修开工不看坐山，照常排，大门留到那时再装。`\)\}/);
  });
  it('实测：装修入伙坐酉山，丁未年安门整段都因三煞挑不出', () => {
    const ds = eventMonth('2027-03', 'anmen', undefined, { shan: '酉' }).days;
    expect(shaWait(ds, '2027-03-01')).toMatch(/^房子坐酉山（大门朝东），丁未年犯三煞/);
  });
});

describe('D-0037 Q10 A：破土页指引修造起房', () => {
  it('破土动工页说「盖房、盖车库这类要立柱上梁的看「修造起房」」', () => {
    expect(pickSource).toMatch(/盖房、盖车库这类要立柱上梁的看「修造起房」/);
  });
});

describe('D-0037 Q12：常看按我家身份默认；「拿手机的是我」', () => {
  const T = '2026-12-20';
  it('① 没改过常看的：学生放考试，勾了店铺加开业；别的照旧', () => {
    expect(oftenDefault({}, T)).toEqual(['chuxing', 'titou', 'qiyue']);
    expect(oftenDefault({ single: true, birth: '2009-03-01' }, T)).toEqual(['chuxing', 'titou', 'kaoshi']); // 17 岁高三
    expect(oftenDefault({ single: true, birth: '1990-03-01' }, T)).toEqual(['chuxing', 'titou', 'qiyue']);
    expect(oftenDefault({ birth: '1980-01-01', kids: [{ name: '大宝', birth: '2010-05-01' }] }, T)).toContain('kaoshi');
    expect(oftenDefault({ places: [{ name: '花店', shan: '子', shop: true }] }, T)).toEqual(['chuxing', 'titou', 'qiyue', 'kaiye']);
    localStorage.setItem('huangli.last.v1', 'banjia'); expect(oftenDefault({}, T)).toContain('banjia'); localStorage.removeItem('huangli.last.v1'); // 看过搬家的才放（N07-7）
  });
  it('① 改过（存了）的照存的', () => {
    expect(src('ui/TodayView.tsx')).toMatch(/const often = saved \?\? dflt;/);
  });
  it('② 勾了「拿手机的是我」，对这位说「你」；日课单用称呼', () => {
    const j: Jia = { birth: '1990-05-01', nvBirth: '1992-08-01', nvName: '佳佳', self: '女' };
    expect(jiaNames(j)).toEqual(['丈夫', '你']);
    expect(realNames(j)).toEqual(['丈夫', '佳佳']);
    expect(jiaNames({ ...j, self: '男' })).toEqual(['你', '佳佳']);
    // 今日页冲不冲：点名「你」（1992 壬申年生属猴，这天冲猴）
    expect(chongFamily(j, '?申', T).map((h) => h.name)).toEqual(['你']);
    expect(src('ui/ProView.tsx')).toMatch(/\.map\(\(x\) => \(\{ \.\.\.x, self: undefined, yet: undefined \}\)\)/);
    expect(src('ui/JiaCard.tsx')).toContain('role="group" aria-label="拿手机的是我"');
  });
});

describe('各组留下的几条', () => {
  it('室内装修：《中华择吉》《臞仙》《鳌头》这些别书的动土提醒不是《玉匣记》动土篇，照旧列（只提醒，等级不变）', () => {
    const d = eventMonth('2027-03', 'zhuangxiu').days.find((x) => x.cautions.some((c) => /土痕日|犯土日|动土建屋忌/.test(c)));
    expect(d).toBeTruthy();
    const b = basisOf(d!.date, 'zhuangxiu').judged!;
    expect(b.cautions.some((c) => /土痕日|犯土日|动土建屋忌/.test(c))).toBe(true);
    expect(b.reasons).toEqual([]); // 动土篇的理由照旧不出
  });
  it('y1-T3：核对单「五黄到了房子坐子山」先说是什么，再说只搬进去不受影响', () => {
    expect(mergeNotes(['只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）：丁未年「五黄」到了房子坐子山'], 'banjia')).toEqual(['丁未年「五黄」到了房子坐子山：只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）']);
    expect(mergeNotes(['只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）：丁未年「五黄」到了房子坐子山'], 'anchuang')).toEqual(['丁未年「五黄」到了房子坐子山：只安床、不动工就不受影响']);
  });
  it('死规则删掉：say.ts 通书排法、贴黄纸两条；homeSay 两条', () => {
    const say = src('domain/say.ts');
    expect(say).not.toMatch(/这里照通书的排法；《协纪辨方书》《星历考原》另有一种排法/);
    expect(say).not.toMatch(/（凶位）：书说逢显星/);
    expect(src('ui/ProView.tsx')).not.toMatch(/在意的请师傅再看|（各家讲究不同，请师傅看）/);
  });
  it('丧事急办那句家用版说「请懂行的人」', () => {
    expect(src('ui/ProView.tsx')).toMatch(/可先\$\{home \? '请懂行的人' : ''\}看能不能\$\{tuneShan\(tui\)\}/) /* 第七轮 y09m-4：正山犯的不劝调兼向 */ /* 替客户出单的就是师傅，不再写「请师傅」（盲审三 t09m） */;
  });
  it('撕页冲主事人：已是大凶的不说「最多只算凶」', () => {
    expect(src('ui/AlmanacLeaf.tsx')).toMatch(/\/大凶\/\.test\(jt \?\? ''\) \? `冲到\$\{host\[0\]\.name\}，单这一条就不宜`/);
  });
});

describe('各组留下的几条（续）', () => {
  it('k6-B2：繁体＋手机不在东八区，「北京时间」不注「台灣同一時間」；在台湾照注', () => {
    expect(toFanFor('tw', { e8: false })('在国内办事？改按北京时间')).not.toMatch(/台灣同一時間/);
    expect(toFanFor('tw')('北京时间 22:10 交小寒')).toBe('北京時間（台灣同一時間）22:10 交小寒');
  });
  it('z11-T1：套名括号备注不进句子', () => {
    expect(setWho({ name: '王先生（客户）', birth: '1980-01-01', nvBirth: '1982-01-01' })).toBe('王先生');
    expect(famWho({ name: '王先生（客户）', birth: '1980-01-01', nvBirth: '1982-01-01' })).toBe('「王先生」');
    expect(aliasOf('王姐（客户）')).toBe('王姐');
    expect(aliasOf('客户')).toBe('这位客户');
  });
  it('y2-A2：补假日格子写「补假」', () => {
    expect(pickSource).toMatch(/\/补假\$\/\.test\(h\.name\) \/\* 第九轮 DB（y2-A2）/);
  });
  it('k8-R1：替别人看婚嫁不点名我家的人', () => {
    expect(pickSource).toMatch(/const famOff = !!couple && !!ev && COUPLE_EVENTS\.has\(ev\) && !leads\.length;/);
  });
  it('v11-B3：准备结婚没选以谁为主，今日页不说「以X为主」', () => {
    expect(src('ui/common.tsx')).toMatch(/const chose = !jia\.engaged \|\| !!jia\.lead;/);
  });
  it('w7-R2：房子朝向配日子一个人时写称呼', () => {
    expect(toolsSrc()).toMatch(/const jw = lack \? jiaNames\(jia\)\[jia\.birth \? 0 : 1\] : jia\.single && !typedBirth\(jia, ran\.birth\) \? jiaNames\(jia\)\[0\] : solo \? '你' : '我家';/); // 第九轮回归（v14-B2）：手填别人的生日说「你」
    expect(toolsSrc()).not.toMatch(/'和我家'/);
  });
});
