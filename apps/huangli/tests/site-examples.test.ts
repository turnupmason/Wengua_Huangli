import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { answerTeaser, eventMonth, leafOf } from '../server/almanac';
import { zeriPage } from '../server/zeri';
import { todayZiliao } from '../server/today-extra';
import { PICK_COUNT, tierOf } from '../src/domain/almanacShared';
import { bannedHours, usableWindow } from '../src/domain/hourSay';
import { hoursLine } from '../src/domain/share';

const page = readFileSync(resolve(__dirname, '../../../site/huangli/index.html'), 'utf8').replace(/&nbsp;/g, ' ');

it('黄历官网的事项总数、示例链接及票数与选日结果一致', () => {
  // 第三十三批：计票的表换成八本书封（逐本和程序对的在 round40-7.test.ts）
  expect(page).toContain('《剋择讲义》不算票，只复核忌日');
  expect(page).toContain(`「选日子」里共 ${PICK_COUNT} 件事`);
  for (const [event, yes, no] of [['banjia', 4, 0], ['kaiye', 4, 1], ['jisi', 1, 2]] as const) {
    const day = eventMonth('2027-04', event).days[16];
    const link = `e=${event}&amp;m=2027-04&amp;d=${day.date}`;
    const card = page.split('<div class="verdict"').find(block => block.includes(link))!;
    expect(card.slice(0, card.indexOf(link))).toContain(`<li aria-current="true">${tierOf(day)}</li>`);
    expect(day.zonghe?.yes).toHaveLength(yes);
    expect(day.zonghe?.no).toHaveLength(no);
    // 搬家、开业逢《剋择讲义》的小忌，都是可化解、不改等级的；搬家没有别的提醒
    const kz = day.cautions.filter((c) => c.startsWith('《剋择讲义》'));
    expect(kz.length > 0).toBe(event !== 'jisi');
    expect(kz.every((c) => c.includes('等级不变'))).toBe(true);
    if (event === 'banjia') expect(day.cautions).toEqual(kz);
  }
});

// 第十轮 p35-N2：三张场景卡（婚嫁 2027-09-11、今日 2026-12-24）和首屏按钮重复，整段删了；页面上的日子只剩 2027-04-17 一天，画面与文字一起核。
it('首屏画面、海外那段、日课单样张写的日期、等级、时辰和程序算的一致（第十轮 p31-N5、p34-N3）', () => {
  const D = '2027-04-17', leaf = leafOf(D);
  const hero = /问卦•黄历「今日」页：[^"]*/.exec(page)![0];
  expect(hero).toContain(`2027 年 4 月 17 日，周六`);
  const tier = (e: 'banjia' | 'chuxing' | 'qiyue' | 'titou' | 'jisi') => tierOf(eventMonth('2027-04', e).days[16]);
  // 2026-12-24 重拍：「今日」首屏先是一句总评，再是宜、忌两栏（原来那排「这天常看」不在首屏了）。图说里点到的事，等级要对得上
  expect([tier('banjia'), tier('chuxing'), tier('titou')]).toEqual(['上吉', '次吉', '平']);
  expect(hero).toContain('要请客吃饭、出远门的可以办，也适合收账报销');
  const said = /，宜([^，；]+)，忌(.+)$/.exec(hero)!;
  for (const x of said[1].split('、')) expect(leaf.yi, x).toContain(x);
  for (const x of said[2].split('、')) expect([...leaf.ji, ...(tier('jisi') === '凶' ? ['祭祀拜神'] : [])], x).toContain(x); // 祭祀不在黄历的忌栏里的话，是综合评级判凶后页面排进去的
  expect(leaf.yi).toContain('搬家入宅');
  // 好时辰国内、洛杉矶都只有未时；洛杉矶（夏令时，比北京晚 15 小时）下午 13–15 点，北京是次日 4–6 点
  const at = (shift = 0) => hoursLine(todayZiliao(D, shift).hours);
  expect(at()).toBe('好时辰：未时（13–15 点，下午）');
  expect(at(-15 * 60)).toBe(at());
  expect(hero).toContain('平常办事挑未时，下午 13 到 15 点');
  expect(page).toMatch(/平常办事的好时辰是当地钟表上的下午 <span class="nw">13–15 点；<\/span>那时北京已是第二天清早 <span class="nw">4–6 点。<\/span>/); // 句号收进不拆的那一块，免得折到行首
  const bj = (h: number) => new Date(Date.parse(`${D}T${h}:00:00-07:00`)).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', day: 'numeric', hour: 'numeric', hour12: false });
  expect(bj(13)).toMatch(/18日 0?4/);
  expect(bj(15)).toMatch(/18日 0?6/);
  // 不许再写「最吉」这类不在五等里的词
  expect(page).not.toContain('最吉');
});

it('日课单样张：五个日子都是上吉、次吉，时辰都在推荐里；拍图脚本与图说同一份（p17-8）', () => {
  const shots = readFileSync(resolve(__dirname, '../../../docs/site/site-shots.cjs'), 'utf8');
  const alt = /装修入伙日课单，竖排红单：[^"]*/.exec(page)![0];
  for (const [step, e, date, hour, say] of [
    ['dongtu', 'zhuangxiu', '2027-02-17', '午时', '装修开工 2027 年 2 月 17 日'],
    ['anmen', 'anmen', '2027-03-06', '巳时', '安门 3 月 6 日'],
    ['anzao', 'anzao', '2027-04-02', '辰时', '安灶 4 月 2 日'],
    ['banjia', 'banjia', '2027-04-17', '未时', '入宅和安床 4 月 17 日'],
    ['anchuang', 'anchuang', '2027-04-17', '未时', '入宅和安床 4 月 17 日'],
  ] as const) {
    expect(shots).toContain(`${step}: { date: '${date}', hour: '${hour}' }`);
    expect(alt).toContain(say);
    const day = eventMonth(date.slice(0, 7), e).days.find((x) => x.date === date)!;
    expect(['上吉', '次吉'], step).toContain(tierOf(day));
    expect(hoursLine(todayZiliao(date).hours, bannedHours(day.cautions), usableWindow(e), e), step).toContain(hour);
  }
});

/** 2026-12-22 首屏「你要办什么事」：点一件就取免费预告。这里核对每件事都在选日子里、能取到预告；结婚要新人生肖，只引去填。 */
// 第十轮 p40-10、p17-8、p19-12：八件加宝宝满月、订婚、看病；第十二格「白事」跳到本页那一段，不查「最好的一天」
it('首屏的八件事都能选；除结婚外，不填资料也取得到免费预告', () => {
  const asks = [...page.matchAll(/<a href="\/huangli\/app\/#\/pick\?e=(\w+)" data-e="(\w+)">/g)];
  expect(asks.map((m) => m[2])).toHaveLength(8);
  expect(page).toContain('<a href="#baishi">白事</a>');
  const now = new Date('2026-12-22T04:00:00Z');
  for (const [, href, e] of asks) {
    expect(href).toBe(e);
    const got = answerTeaser((k) => ({ m: '2027-01', e, from: '2026-12-22' })[k] ?? null, now);
    expect(got.status, e).toBe(e === 'jiaqu' ? 400 : 200);
  }
});

/** 「打开就是这个样子」第一、二张图的说明写死了日子，规则改了要重拍（docs/site/site-shots.cjs）。 */
it('软件画面的说明和现行结论一致：2027 年 4 月搬家', () => {
  const days = eventMonth('2027-04', 'banjia').days;
  const on = (t: string) => days.filter((d) => tierOf(d) === t).map((d) => Number(d.date.slice(8)));
  expect(on('上吉')).toEqual([2, 17]);
  expect(on('平')).toEqual([5, 20, 29]);
  expect(on('次吉')).toEqual([]);
  // 第二张（会员，第十五轮换的）：填 1987 年属兔的当家，4 月 2 日由上吉降成次吉，是他的空亡日
  expect(page.replace(/&nbsp;/g, ' ')).toContain('4 月 2 日搬家，本来是「上吉」。当家的要是 1987 年生、属兔，这天是他的「空亡」日');
  const his = eventMonth('2027-04', 'banjia', undefined, { gz: '丁卯' }).days[1];
  // 只有 1987 年（丁卯）属兔的才降：不许写成「属兔的当家」都降（第二十九轮盲审 k01）
  for (const gz of ['辛卯', '癸卯', '乙卯', '己卯']) expect(tierOf(eventMonth('2027-04', 'banjia', undefined, { gz }).days[1]), gz).toBe('上吉');
  for (const x of [page, zeriPage('/zeri/banjia', false, new Date('2026-12-31T04:00:00Z'))!.html]) { expect(x).not.toMatch(/(?<!年)属兔的当家|当家人属兔/); expect(x.replace(/&nbsp;/g, ' ')).toMatch(/1987 年(?:生、属兔|属兔的)/); }
  expect([tierOf(his), JSON.stringify(his.zonghe)]).toEqual(['次吉', expect.stringContaining('本命旬空日')]);
  expect(days[16].zonghe?.yes).toHaveLength(4);
  expect(days[16].zonghe?.no).toHaveLength(0);
});
