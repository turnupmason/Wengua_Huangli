/**
 * 第八轮修复组 E（share）：分享、落地页、开通卡与账号说明、显示层说法（S1–S10、S12、S14；T1–T3、T5–T7、T10、T11；X9 文字、U3；D-0035 F04 显示部分、F36、F37、F40）。
 * 只改说法、链接参数与折行，不改等级、规则集。每条照原复现的资料走一遍。
 */
import { pickSource } from './pickSource';
import { StrictMode } from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { basisOf, eventMonth } from '../server/almanac';
import { RULESET, sanniangSay, tierOf, type AlmanacJudgedData, type Couple, type EventId, type Zhu } from '../src/domain/almanacShared';
import { tierTrace, downWhy, plainLine, plainXz } from '../src/domain/plain';
import { usableWhenNone } from '../src/domain/hourSay';
import { leadWhy } from '../src/domain/rank';
import { say, sayLite } from '../src/domain/say';
import { dayShareLines, detailCautions, fixedSay, hourBanSay, isOldTip, lateSay, shareText, shortHeed, snapChongLine, tierLine, todayShare, type DayShareOpts } from '../src/domain/share';
import { cutNote, wrapRows } from '../src/domain/shareImage';
import { wrapRows as toolWrap } from '../src/ui/dianji/toolShare';
import { MON_CN } from '../src/domain/xiaoliuren';
import { priceText, approxBoth } from '../src/domain/products';
import { shareFam, type Jia } from '../src/services/jia';
import { TOOLS } from '../src/ui/dianji/DianjiView';
import { TOOL_COUNT } from '../src/ui/AccountSheet';
import { trialNote } from '../src/domain/dianji';
import { chongSay, partnerSay } from '../src/ui/common';
import { PickView, type PickRoute } from '../src/ui/PickView';
import { whole } from './whole';

const src = (p: string) => readFileSync(resolve(__dirname, '../src', p), 'utf8');
const day = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu) => (eventMonth(d.slice(0, 7), ev, couple, zhu).days as AlmanacJudgedData[]).find((x) => x.date === d)!;
const opts = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu, x: Partial<DayShareOpts> = {}) =>
  ({ date: d, eventLabel: ev, judged: day(ev, d, couple, zhu), hours: basisOf(d, ev, couple, zhu).hours, ev, shan: zhu?.shan, couple, ...x }) as DayShareOpts & { judged: AlmanacJudgedData };
/** 落地页的「不看家里的情况时」（PickView shareUrl 的 v0 同一算法）。 */
const v0Of = (j: AlmanacJudgedData) => (j.zonghe?.xz && tierTrace(j).exact ? tierTrace({ ...j, zonghe: { ...j.zonghe, xz: undefined } }).final : '');
// 复现资料（原报告）：爸妈家 1962-03-15（壬寅）／1964-08-20（甲辰）、新房坐子；一个人 2000-05-05（庚辰）；k22 1999-08-15（己卯）
const FAM: Zhu = { gz: '壬寅', nv: '甲辰', shan: '子' };
const FAM_O = { jiaWord: '爸妈家', fam: '家里人', owners: { 寅: '丈夫', 辰: '妻子' } };

describe('S2、T1 分享升降一句：不逐级报等级，和落地页同一个「不看家里的情况」', () => {
  it('z4、k1 搬家 2027-01-15（爸妈家新房朝南）：不说「本来算平」，补「不看家里的情况时是「凶」」，和链接 v0、免费看那天同一个数', () => {
    const j = day('banjia', '2027-01-15', undefined, FAM);
    const line = tierLine(j, FAM_O);
    expect(line).not.toMatch(/本来算|合看本是|降成「|升成「|升回「|最多只算「|最后是/);
    expect(line).toContain(`不看家里的情况时是「${v0Of(j)}」`);
    expect(v0Of(j)).toBe(tierOf(day('banjia', '2027-01-15'))); // 免费（不按我家）看那天也是这一等
    expect(say(line)).toContain('所以更好'); // 1.40.0（D-0035 F03）：搬家不再因旧书讲究叠加降等
  });
  it('换资料：一个人 2001-05-20 理发 12/30——「和小美很合，所以更好」，不写贵人（D-0023 第 25 点）', () => {
    const line = say(tierLine(day('titou', '2026-12-30', undefined, { gz: '辛巳' }), { jiaWord: '小美', single: true, owners: { 巳: '小美' } }));
    expect(line).toBe('和小美很合，所以更好；不看家里的情况时是「次吉」');
  });
  it('T1.1 空亡日说人话：「这天是小美出生年的空亡日（老书算小不利）」', () => {
    const line = say(tierLine(day('chuxing', '2026-12-24', undefined, { gz: '辛巳' }), { jiaWord: '小美', single: true, owners: { 巳: '小美' } }));
    expect(line).toContain('这天是小美出生年的空亡日（老书算小不利）');
    expect(line).not.toContain('和小美的配合：');
  });
  it('T1.2 k22 出行 12/26：往亡只说一次「和我很合也抵不掉」，不说「降的那一等不被相合抵掉」', () => {
    const t = shareText(opts('chuxing', '2026-12-26', undefined, { gz: '己卯' }, { jiaWord: '我', single: true, fam: '我', owners: { 卯: '我' } }));
    expect(t).toContain('和我很合，可这天逢往亡、气往亡（《协纪》《永吉》忌远行）'); // 第九轮 S1（k22-R4）：往亡排前、不算「抵不掉」的账
    expect(t).toContain('这天又是我的四煞日');
    expect(t).not.toMatch(/不被相合抵掉|不因此变好|降成「/);
    expect(t.match(/逢往亡/g)?.length).toBe(1);
  });
  it('T1.3 x7 婚嫁 2027-10-17：「不是新娘的大利月」只说一次，不写对谁不利（r14h-1）', () => {
    const c = { bride: '子', groom: '戌', brideGz: '丙子', groomGz: '甲戌' };
    const t = shareText(opts('jiaqu', '2027-10-17', c, undefined, { jiaWord: '新人' }));
    expect(t.match(/大利月/g)?.length).toBe(1);
    expect(t).not.toMatch(/父母/);
  });
  it('T1.4 k9 开业 12/18（工作室朝南）：分享好时辰只列时辰，不接「和店门朝向相害，不碍事」', () => {
    const t = shareText(opts('kaiye', '2026-12-18', undefined, { gz: '庚辰', shan: '子' }, { jiaWord: '我', single: true, fam: '我', shop: true }));
    expect(t).toMatch(/好时辰：/);
    expect(t).not.toMatch(/店门朝向相|不碍事|不影响推荐/);
  });
  it('T7.4：几条旧讲究的名目（地贼、朱雀中、入宅周堂）不进分享，只说「还有几条旧讲究」', () => {
    const t = shareText(opts('banjia', '2027-01-23', undefined, FAM, FAM_O));
    expect(t).not.toMatch(/地贼|朱雀中|入宅周堂/);
    expect(t.match(/没有能用的时辰/g)?.length).toBe(1); // S 批附带：「没有能用的时辰」只说一次
  });
});

describe('S3 分享理由与详情说法一致', () => {
  it('① 求医 12/31（2000年生）：不写「月忌日……古书说诸事不宜」', () => {
    const t = shareText(opts('qiuyi', '2026-12-31', undefined, { gz: '庚辰' }, { jiaWord: '阿杰', single: true }));
    expect(t).not.toMatch(/月忌日|诸事不宜/);
  });
  it('② 搬家立春 2027-02-04：凶日交节一句和详情同一句', () => {
    const j = day('banjia', '2027-02-04');
    const late = j.cautions.find((c) => /^只有\S*?北京时间/.test(c))!;
    const t = shareText(opts('banjia', '2027-02-04'));
    expect(tierOf(j)).toMatch(/凶/);
    expect(t).toContain(sayLite(lateSay(late, tierOf(j))).slice(0, 20));
    expect(t).toContain('交节以前的时辰仍属上个月');
    expect(t).not.toContain('只有北京时间 9:46 以后能用');
  });
  it('③ 考试 12/19 凶日：第一行已说「日子是定的，照常去考」（D-0037 Q7 B），理由里不再说「这天不宜考试」；好时辰照给（图、文字同一份）', () => {
    const o = opts('kaoshi', '2026-12-19');
    const s = dayShareLines(o);
    expect(s.why.join('\n')).not.toContain(fixedSay('kaoshi', tierOf(o.judged)));
    expect(s.hours).toMatch(/好时辰|没有好时辰|没有大吉/);
  });
  it('④ 出行冲妻子：升降一句没说的冲，冲煞一句照点名', () => {
    const o = opts('chuxing', '2027-02-14', undefined, { gz: '戊辰', nv: '庚午' }, { jiaWord: '我家', owners: { 辰: '丈夫', 午: '妻子' }, chong: { names: ['妻子'], zheng: ['妻子'], known: true } });
    const s = dayShareLines(o);
    if (!s.why.some((w) => /相冲/.test(w))) expect(s.chong).toContain('正冲妻子');
    expect(s.chong).toContain('也要去的可以另挑');
    expect(pickSource).not.toContain("small: FOR_WHO.has(event) || event === 'chuxing'"); // 出行分享不再只说冲煞方
  });
  it('⑤ x7 婚嫁 10/17：闽台通书「冲夫宫、犯破碎」「新娘本命的孤辰」不进「要留意」，收进旧俗讲究', () => {
    const c = { bride: '子', groom: '戌', brideGz: '丙子', groomGz: '甲戌' };
    const s = dayShareLines(opts('jiaqu', '2027-10-17', c, undefined, { jiaWord: '新人' }));
    expect(s.heed).not.toMatch(/闽台|冲夫宫|破碎|孤辰/);
    expect(s.heed).toMatch(/另有 \d+ 条旧俗讲究/);
    // 盲审七 y58m-8：不写「要留意：另有 3 条」，说清只是提醒、哪里看得到
    const o = { ...opts('jiaqu', '2027-10-17', c, undefined, { jiaWord: '新人' }), url: 'https://wengualabs.com/s/x' }, t = shareText(o);
    expect(t).toMatch(/\n另有 \d+ 条旧俗讲究，只是提醒，打开链接能看到是哪几条\n/); expect(t).not.toMatch(/要留意：另有/);
    expect(shareText({ ...o, url: undefined })).toMatch(/\n另有 \d+ 条旧俗讲究，只是提醒\n/);
    expect(isOldTip('按闽台通书看女方的出生年（丙子年生），这天只算半吉；官修《协纪辨方书》不忌，留意即可')).toBe(true);
  });
});

describe('S4、S5 今日分享、称呼', () => {
  it('S4① 赤狗日（正月初三）分享的宜不列喜事', () => {
    const leaf = { date: '2027-02-09', lunarLabel: '正月初三', ganzhi: '甲子', huangHei: '黄道', yi: ['订婚定亲', '理发剃头', '婚嫁'], ji: [] } as never;
    const t = todayShare(leaf);
    expect(t.yi.join('、')).not.toMatch(/订婚|婚嫁/);
  });
  it('S5① 套名括号备注不进分享：「王先生（客户）」→「王先生」', () => {
    expect(shareFam({ name: '王先生（客户）', birth: '1985-04-10', nvBirth: '1987-02-02' } as Jia)).toBe('王先生');
    expect(shareFam({ name: '（客户）' } as Jia)).toBe('我家');
  });
  it('S5③ 收件人填了我家：落地页冲煞点名「你家」里的人', () => {
    expect(snapChongLine('titou', '虎', true, '', '', ['林先生'])).toBe('这天冲属虎的人。按你填的「我家」，林先生属虎，当天留意即可。');
    expect(snapChongLine('titou', '虎', true)).toBe('这天冲属虎的人。');
  });
  it('F37 孩子的事：大人写身份（孩子爸爸、孩子妈妈），不点名字', () => {
    expect(pickSource).toContain("share?.kid && n && n === dadN ? '孩子爸爸' : share?.kid && n && n === momN ? '孩子妈妈' : n);");
  });
});

describe('S6、S7 条数、图上的说法、免费预告', () => {
  it('S6① 签约 12/18（2000年生）：分享「另有 N 条旧俗讲究」和详情折叠同一认法', () => {
    const o = opts('qiyue', '2026-12-18', undefined, { gz: '庚辰' }, { jiaWord: '阿杰', single: true, fam: '阿杰' });
    const n = Number(/另有 (\d+) 条旧俗讲究/.exec(shareText(o))?.[1] ?? 0);
    const detail = detailCautions(o.judged, 'qiyue').map((c) => c.text).filter((t) => !/时辰不要选\S时，否则/.test(t)).filter(isOldTip).length;
    expect(n).toBe(detail);
  });
  it('S6② 收到的人没开通也看不到，不再说「打开链接能看到」', () => {
    expect(shortHeed(['甲'], 3, 2)).toBe('甲；另有 2 条旧俗讲究，不影响等级');
    expect(shortHeed(['甲'], 3, 2)).toBe('甲；另有 2 条旧俗讲究，不影响等级');
  });
  it('S7① 免费预告：不说「按分享方的条件」', () => {
    const t = shareText({ date: '2027-01-01', eventLabel: '出行远行', previewTier: '凶', judged: null });
    expect(t).toContain('（没按个人生肖算）');
    expect(shareText({ date: '2027-01-01', eventLabel: '出行远行', previewTier: '凶', previewMine: true, judged: null })).toContain('（按我家的情况）');
    expect(t).not.toContain('按分享方的条件');
  });
  it('S7③ 免费预告「平」后面不接「所以更好」', () => {
    expect(pickSource).toContain("比别的「平」好一些");
  });
});

describe('S8、S9、S10、S12 开通卡、登录卡、试用', () => {
  it('S8 开通卡推算项数跟推算页一致', () => {
    expect(TOOL_COUNT).toBe(TOOLS.length);
    expect(src('ui/AccountSheet.tsx')).toContain('`推算 ${TOOL_LOCKED} 项');
  });
  it('S9① 说清「我家」、日课委托在哪导出', () => {
    expect(src('ui/AccountSheet.tsx')).toContain('换设备前先存一份：「设置」里点「存一份资料」，日课单在「日课单」页底下存') /* D-0040 第三节：我家、定好的日子等合成一个文件，入口在「存一份资料」 */;
    expect(src('ui/JiaCard.tsx')).toContain('换手机：导出、导入「我家」');
    expect(src('ui/ProHome.tsx')).toContain('换手机：导出、导入${word}') /* 第十轮 p17-11：家用版叫「单子」，专业版叫「委托」 */;
  });
  it('S9③ 加元月价写币名，不只剩「约 8」', () => {
    expect(priceText('CA')).toMatch(/或 5\.99 美元 \/ 月（约合加元 \d+）/);
    expect(approxBoth('CA')).toMatch(/^约合加元 \d+ \/ 年、加元 \d+ \/ 月$/);
    expect(priceText('CN')).toBe('29.99 美元 / 年（约合人民币 ¥201，折合每月约 2.50 美元），或 5.99 美元 / 月（约合人民币 ¥40），按美元扣款'); // 年价、月价同一种写法
  });
  it('S10、F36：付款说明维持已定口径；网页登录卡不说微信登录（上线当天再改）', () => {
    expect(src('domain/products.ts')).toContain('暂时不能用微信支付、支付宝');
    const a = src('ui/AccountSheet.tsx');
    expect(a).toMatch(/isNative.*wechatReady|wechatReady.*isNative|wechatReady\(\)/);
    expect(a).not.toMatch(/网页.{0,6}微信登录|即将支持微信/);
  });
  it('S12 做七排期开头就说能改；解梦用过说「明天再来」（D-0038 第 1、3 条改了说法）', () => {
    localStorage.clear();
    expect(trialNote('zuoqi', false)).toBe('每天免费，随便改。');
    expect(trialNote('xiaoliuren', true, true)).toMatch(/^今天免费的一次用过了，明天再来。/);
  });
  it('S14① F38 免费填了我家：今日页也说一句「按你另算」（只列名）', () => {
    expect(src('ui/AlmanacLeaf.tsx')).toContain('第八轮 F38（创始人选 a）'); // 今日页组 D 同条已做，合并时用那一份
  });
});

describe('T2、T3、T6、T7 显示层说法', () => {
  it('T2 既六合又相X 的括号尾巴', () => {
    expect(say('· 留意：这天和小美（属蛇）既六合又相刑（按六合算，相刑只提醒）')).toBe('· 留意：这天和小美（属蛇）六合，也相刑（不碍事）');
    expect(say('这天和新郎（属猪）既六合又相破（这件事升等只看主事的那一位，这个六合不加分；相破只提醒）')).toBe('这天和新郎（属猪）六合，也相破，不碍事');
    expect(say('这天和新郎（属猪）的生肖六合，也相刑，不碍事（升一等）')).toBe('这天和新郎（属猪）的生肖六合，也相刑，不碍事，还是更好一些');
  });
  it('T3.1 撕页结论不报「几部书合看本是「平」，因此降了一等」', () => {
    const j = day('chuxing', '2027-01-05', undefined, { gz: '丁丑' });
    if (j.zonghe && !['上吉', '次吉'].includes(tierOf(j))) expect(say(downWhy(j.zonghe, { single: true, owners: { 丑: '阿杰' } }))).not.toMatch(/合看本是|降了一等|几条叠在一起/);
    expect(src('ui/AlmanacLeaf.tsx')).toContain('say(downWhy(jd.zonghe');
  });
  it('T3.2、T3.3 冲家里人、合伙人不说「不影响等级」', () => {
    expect(src('ui/common.tsx') + '\n' + src('ui/AlmanacLeaf.tsx')).not.toContain("'，不影响等级'");
    expect(partnerSay([{ name: '老刘', zheng: true, gz: '壬申' }], '猴', '这天')).toBe('这天正冲合伙人老刘（壬申年生，属猴）：要一起出面的，可以另挑日子。'); // 合并组 F（R5-2）：合伙人不说「最要避开」
  });
  it('T3.4 配合栏不讲升没升', () => {
    const s = pickSource;
    expect(s).not.toContain('有相合，但这天的等级没有因此');
    expect(s).not.toContain('和你家相合，但有下面那处小不利，好坏相抵');
  });
  it('T3.7 尾巴：整年只提醒、只此一书、旧时说法、不影响等级和先后', () => {
    expect(say('今年（未年）属牛的新娘犯白虎吞胎：旧俗说宜取太阳、麒麟星到宫、三合六合拱照或贵人登天时制化（整年只提醒）')).not.toContain('只提醒');
    expect(say('这天逢横天伏断（按月看值日星宿）：《禽星易见》说嫁娶忌；只此一书，只提醒')).not.toMatch(/只此一书|只提醒/);
    expect(say(sanniangSay('九月十八', 'jiaqu'))).toMatch(/这是民间讲究，介意的另挑一天/);
    expect(say(sanniangSay('九月十八', 'jiaqu'))).not.toContain('不影响等级');
  });
  it('T3.5 详情「为什么」里往亡相合不升等一句说人话', () => {
    expect(say('和我很合：这天和我（属兔）的生肖六合，但这天逢往亡、气往亡，不升等（降的那一等不被相合抵掉）')).toBe('和我很合：这天和我（属兔）的生肖六合，但这天逢往亡、气往亡，相合也抵不掉');
  });
  it('T3.9 丧事冲过世的人', () => {
    expect(say('只提醒：日支寅冲亡命本命申')).toBe('这天冲过世的人（属猴），留意即可');
  });
  it('T6 闽台术语白话、名目不外露、「这天逢这天」', () => {
    expect(say('男方癸酉命正冲天官（甲子日）')).toBe('按老书推，这天正冲新郎出生年的「天官」（不是生肖相冲），旧书说对他的事业、官运不顺'); // 回归 rg2 N1：点明冲的是天官、夫星，不是生肖
    expect(say('女方乙亥命正冲夫星（丙戌日）：书列大忌，只提醒')).toBe('按老书推，这天正冲新娘出生年的「夫星」（不是生肖相冲），旧书说对夫妻和睦不顺（官修的书不忌，留意即可）');
    expect(say('《剋择讲义》：这天逢这天（辰日）偏冲女方（丙子年生）的「天嗣」')).not.toContain('这天逢这天');
    expect(hourBanSay(['按《剋择讲义》看女方的出生年，今年、本月、这天已有寅、子，时辰不要选丑时，否则犯「天嗣绝墓死」', '时辰不要选子时，否则凑成「回头贡杀」'])).toBe('这天时辰不要选丑时（老书说对子嗣不利）、子时（回头贡杀）（按《剋择讲义》看新娘的出生年）'); // 合并组 A／R13-1：同一时辰合一句，名目说白话
    expect(src('domain/almanacShared.ts')).toContain('的新娘这天不太好');
    // T6.2 安床（女方）几条时辰勿取合成一句，看女方的出生年
    expect(hourBanSay(['时辰不要选戌时，否则犯「孤辰寡宿」', '时辰不要选申时，否则犯「反目」', '时辰不要选丑时，否则犯「夫星绝墓死」'], '女方')).toBe('这天时辰不要选戌时（新娘本命的寡宿）、申时（老书说夫妻失和）、丑时（老书说对丈夫不利）（按《剋择讲义》看女方的出生年）');
    expect(pickSource).toContain("const nv60Ban = hourBanSay("); // 安床那几条在旧俗讲究折叠里合成一句
    // T6.1 时辰避开栏同一部书说两遍
    expect(say('避开申时（15–17 点）：旧说按新娘的出生年不利子嗣（《剋择讲义》），信的避开即可；又古书按新娘的出生年说，这个时辰不宜（《剋择讲义》），避开即可；又申时与新娘的生肖相害（属猪）')).toBe('避开申时（15–17 点）：按《剋择讲义》看新娘的出生年不利；又申时与新娘的生肖相害（属猪）');
  });
  it('T7 天瘟、箭刃、中宫、禾刀、冬至山运', () => {
    expect(say('老通书说这天逢「天瘟日」，诸事难成')).toContain('不是说生病');
    expect(say('箭刃全：过世的人的生年忌午、子两字全见，这天年月日已全（书说宜太阳、贵人或三合六合化解，只提醒）')).toBe('按过世的人的出生年，这天有一种凶煞（箭刃），书里说能化解，留意即可');
    expect(say('庚寅日：太岁神煞出游到中宫（戊子至壬辰五日），不宜修中宫（《选择求真》；已出火移居者不拘）')).toBe('这几天老讲究说房子正中先别动（已经搬出去的不忌）');
    expect(say('另有几个时辰九星值禾刀')).not.toContain('禾刀');
    expect(say('（坐乾、亥、酉、丁的年克按冬至前后分开算）')).toBe('（坐乾、亥、酉、丁的，冬至起按下一年算）');
  });
  it('T7.7 考试页不提做寿材、修生基的讲究', () => {
    expect(src('ui/AlmanacLeaf.tsx')).toContain("const offTopic = (x: string) => offTopicOf(jia, x) && !isSkip(x) && !(skip && LIVING_LABELS.has(skip));"); // 第九轮 D5（z13-A4）：今日页（没选事）也不提
  });
  it('T10 「我家」那一对按名字叫（选日子），手选生肖仍叫新郎、新娘（第九轮 K1 起由 tidy 的 pageWho 统一换，女方、男方也换）', () => {
    const s = pickSource;
    expect(s).toContain("COUPLE_EVENTS.has(event) && ownCouple && jia.engaged && (n[0] !== '新郎' || n[1] !== '新娘') ? { 男: n[0], 女: n[1], named: true } : COUPLE_WHO");
  });
  it('T11 简体农历月叫冬月、腊月（小六壬、神诞），繁体另由 fanti 换', () => {
    expect(MON_CN.slice(10)).toEqual(['冬', '腊']);
    expect(say('胎神：农历十一月在炉灶')).toBe('胎神：农历冬月在炉灶');
    expect(src('domain/shareImage.ts')).toContain('[...follow(text)].forEach');
  });
});

describe('T5、F40 同级排序那一句写日期', () => {
  it('「1月23日也是上吉；这一天排前，因为……」', () => {
    const fake = (date: string, key: number[]) => ({ date, level: '吉', reasons: [], cautions: [], ji: [], lunarLabel: '', ganzhi: '甲子', jianchu: '成', zonghe: { tier: '上吉', key, yes: ['a', 'b', 'c'], no: [], dengdi: null, why: [] } }) as unknown as AlmanacJudgedData;
    const a = fake('2027-01-14', [0, 1, 3, 1, 0]);
    const b = fake('2027-01-23', [0, 1, 0, 3, 0]);
    expect(leadWhy(a, [a, b])).toBe('另有 1 天也是上吉（1月23日），1月14日和出生年配合更好，排在前面'); // 合并时用集成分支那一句（同为 F40 a，写出日期、不说「这天」）
  });
});

describe('X9、U3 分享图折行', () => {
  const m = (s: string) => [...s].length * 10;
  it('数字、时辰、年份不拆开', () => {
    for (const rows of [wrapRows(m, '也可以：午时（11–13 点，次吉）', 80), wrapRows(m, '好时辰：酉时（17–19 点，傍晚）', 60), wrapRows(m, '最近的是2029年2月10日', 70)]) {
      expect(rows.join('|')).not.toMatch(/\d\|\d|\d\|–|–\|\d|\|时（|\d\|年/);
    }
    expect(toolWrap(m, '合婚：2029年2月10日最好，别的都缺。', 130, 5).at(-1)!.length).toBeGreaterThan(1); // 末行不留孤字
  });
  it('图上那行字超长时不留半个括号', () => {
    expect(cutNote('陳記新店開張 · 電話 8123 4567（虛構）')).toBe('陳記新店開張 · 電話 8123 4567（虛構）'); // 第九轮 S6（k4-R2）：图上放两行，这句不再截
    expect(cutNote('陳記新店開張 · 電話 8123 4567 · 地址某某路某某號某某大廈三樓（虛構）')).toBe('陳記新店開張 · 電話 8123 4567 · 地址某某路某某號某某大廈三樓…');
    expect(cutNote('短一点')).toBe('短一点');
  });
});

describe('F04 规则变化（显示部分；服务器 change、/verify ruleChanged 由组 A 给）', () => {
  it('详情紧跟结论说 change.say，不出版本号', () => {
    const s = pickSource;
    expect(s).toContain('{knew && j.change?.say && <details className="alm-why-all"><summary><Shut t="这天和以前不一样？" /></summary><p className="alm-why-note">{tidy(`${j.change.say}。`)}</p></details>}'); // 第九轮 X2：收进折叠
    expect(s).not.toContain('ruleChangeSay');
    expect(s).not.toContain('j.ruleChange');
  });
  it('分享链接只带一个规则集参数 r（签名），落地页按 /verify 的 ruleChanged、change 说规则更新过', () => {
    const s = pickSource;
    expect(s).toContain("q.set('r', RULESET.version);");
    expect(s).not.toContain("q.set('rv'");
    expect(s).toContain('const ruleMoved = !!snapVerify.data?.ruleChanged;');
    expect(s).toContain("q.set('j', zhu.shan && needsHouse(ev) ? '2' : '1');");
    expect(readFileSync(resolve(__dirname, '../server/shareSign.ts'), 'utf8')).not.toMatch(/'j'/); // j 不签名，只影响落地页那一句
    expect(src('services/api.ts')).toContain('ruleChanged?: boolean; change?:');
  });
});

// ---------------------------------------------------------------- 落地页（组件）
const route = (r: Partial<PickRoute>): PickRoute => ({ event: 'titou', month: '2026-12', date: '2026-12-12', bride: '', groom: '', ...r });
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn((u: string) => (String(u).includes('/verify') ? Promise.resolve(new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } })) : new Promise(() => {}))));
});
afterEach(() => {
  vi.unstubAllGlobals();
  history.replaceState(null, '', '#/');
});
const open = (hash: string, r: Partial<PickRoute>) => {
  history.replaceState(null, '', hash);
  render(<StrictMode><PickView entitlement="free" onRetryEntitlement={() => {}} initial={route(r)} onRoute={vi.fn()} /></StrictMode>);
};
describe('S1 落地页说清是不是按分享人家里的情况算的', () => {
  it('z2 搬家 1/23 链接带 j=2（新房朝向）：说按家里人的出生年、房子朝向算的', async () => {
    open('#/pick?e=banjia&m=2027-01&d=2027-01-23&v=%E5%87%B6&j=2&s=abc', { event: 'banjia', month: '2027-01', date: '2027-01-23' });
    expect(await screen.findByText(whole(/这是分享的人按自己家里的情况（家里人的出生年、房子朝向）算的/))).toBeTruthy();
    expect(document.body.textContent).not.toContain('没有注明');
  });
  it('换资料：出行 12/18 一个人（j=1）只说出生年', async () => {
    open('#/pick?e=chuxing&m=2026-12&d=2026-12-18&v=%E6%AC%A1%E5%90%89&j=1&s=abc', { event: 'chuxing', date: '2026-12-18' });
    expect(await screen.findByText(whole(/这是分享的人按自己家里的情况（家里人的出生年）算的/))).toBeTruthy();
  });
  it('旧链接（不带 j）：「分享的人那边算好的结论」，不说「链接没有注明」', async () => {
    open(`#/pick?e=chuxing&m=2026-12&d=2026-12-18&v=%E6%AC%A1%E5%90%89&r=${RULESET.version}&s=abc`, { event: 'chuxing', date: '2026-12-18' });
    expect(await screen.findByText(whole(/这是分享的人那边算好的结论。/))).toBeTruthy();
  });
});

describe('合并后别组转来的几条', () => {
  it('X4-2 天转日：括号里不再说「古书说忌动土」，后面也不说第二遍', () => {
    const t = plainLine('天转日（乙卯）：动土所忌');
    expect(t).toBe('这天是天转日（乙卯日），古书说忌动土');
  });
  it('R13-4（F19）：婚嫁刑破害新人不推荐的时辰，「不凶的有」也不列', () => {
    const hs = [{ zhi: '巳', verdict: '平', bad: ['和新娘相害：婚嫁不推荐'], notes: [] }, { zhi: '午', verdict: '平', bad: [], notes: [] }] as never;
    expect(usableWhenNone(hs).calm.map((h: { zhi: string }) => h.zhi)).toEqual(['午']);
  });
  it('R5：不说「X不主事」；F21：主事人属相相冲说「X主事的事这天不太合适」', () => {
    expect(plainXz('日支子冲事主本命午', true, false, { 午: '妈妈' })).not.toContain('不主事');
    expect(chongSay([{ name: '妈妈', zheng: false }], '羊', '这天')).toBe('这天冲妈妈（属羊）：妈妈主事的事这天不太合适');
  });
  it('D15-7：签约、开业的分享不提孩子', () => {
    expect(pickSource).toContain('const kidOff = (n: string) => famOff || (!!ev && BIZ_EV.has(ev) && kidNames.has(n));'); // 第九轮 DB（k8-R1）：替别人看婚嫁也不点名我家的人
  });
  it('R1-4 合婚婚期：只找到一天照实说，起点同选日子', () => {
    expect(readFileSync(resolve(__dirname, '../src/ui/dianji/tools/HehunTool.tsx'), 'utf8')).toContain('三年里只找到这一天上吉、次吉') /* 第十轮 p05-2：起点改成变量（不到法定婚龄的从能领证那年起） */;
  });
  it('R1-6：页顶不再说「在下面看」那一段（可能为空）', () => {
    expect(pickSource).not.toContain('想对照，在下面「全年可办」里看「不算这一条时」的周末');
  });
});

describe('今日页两处（组 D 转来）', () => {
  it('T11 胎神行「农历十一月」过 say', () => {
    const t = src('ui/TodayView.tsx');
    expect(t).toContain('<dt>{tidy(sayLite(k))');
    expect(sayLite('农历十一月')).toBe('农历冬月');
  });
});

describe('F04 落地页：规则更新过（组件）', () => {
  it('会员打开 1.40.0 以前的链接，等级对不上：说规则更新过，这天怎么变的只在结论旁说一次', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '爸妈家', birth: '1962-03-15', nvBirth: '1964-08-20', shan: '酉' }] }));
    vi.stubGlobal('fetch', vi.fn((u: string) => (String(u).includes('/verify') ? Promise.resolve(new Response(JSON.stringify({ ok: true, ruleChanged: true, change: { at: '2026-12-19', from: '凶', to: '平', why: ['x'], say: '这天在 2026年12月黄历更新后从「凶」改成「平」' } }), { headers: { 'content-type': 'application/json' } })) : new Promise(() => {}))));
    history.replaceState(null, '', '#/pick?e=banjia&m=2027-01&d=2027-01-15&v=%E5%87%B6&s=abc');
    render(<StrictMode><PickView entitlement="free" onRetryEntitlement={() => {}} initial={route({ event: 'banjia', month: '2027-01', date: '2027-01-15' })} onRoute={vi.fn()} /></StrictMode>);
    expect(await screen.findByText(whole(/这是分享的人那边算好的结论/))).toBeTruthy();
    expect(pickSource).toContain("（这天怎么变的，下面「这天和以前不一样？」里写着）");
  });
});
