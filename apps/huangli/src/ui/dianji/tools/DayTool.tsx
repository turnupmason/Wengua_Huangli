/** 推算「古书论日」。 */
import { useState, type ReactNode } from 'react';
import { tidy, withGo } from '../../tidy';
import type { BookEntry } from '../../../domain/bookDay';
import { type AlmanacLeafData, type EventId } from '../../../domain/almanacShared';
import { fetchLeaf } from '../../../services/api';
import { laoJi } from '../../../domain/laoJi';
import { useOften } from '../../useOften';
import { eventLabel } from '../../../domain/eventSay';
import { badSay, canBad, comingDates, readPicked } from '../../../services/picked';
import { elseSay } from '../../../domain/calendarShare';
import { useJia, zhuFor } from '../../../services/jia';
import { ZhDate } from '../../JiaParts';
import { Answer,  More,    Todo } from '../answer';
import { nowParts,   split,  Spend, useSaved, useDraft, useReplay, linkDay,  Form, Fetching, useReveal, Live, useBad, Bad, RANGE_SAY,    ShareBar, useRun } from '../toolKit';
import { cnDate, dayCn, inRange, loadBookTables, late } from '../toolBase';
import { DateBox } from '../../DateBox';
import { BookEntries } from './BookEntries';

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => Promise.all([import('../../../domain/jiaojie'), import('../../../domain/bookDay'), import('../../../domain/dayMore')]).then(([a, b, c]) => ({ ...a, ...b, ...c })));

const words = late(() => import('./dayWords'));

/** 《董公选择日要览》这天的好坏：按它标的等级（标题冒号后）算，好等级而书里又说「要谨慎」的算平常（第九轮 T2，z12-B1）。 */
export function dongScore(dong: BookEntry | undefined): -1 | 0 | 1 {
  if (!dong) return 0;
  const lv = dong.title.slice(dong.title.indexOf('：') + 1);
  if (/^(上吉|大吉|吉|次吉|又次吉|小吉|可用|小用)$/.test(lv)) return /要谨慎/.test(dong.plain) ? 0 : 1;
  if (/^(平|未标吉凶|按日干支分别论断)$/.test(lv)) return 0;
  return -1;
}
/** 节令里的月相，白话。 */
const MOON_SAY: Record<string, string> = { 朔日: '初一（新月）', 望日: '满月', 上弦: '上弦月', 下弦: '下弦月' };
/** 《诹吉便览》里的说法对应选日子的哪一件事：选日子这天是凶的，不照抄它说宜（D-0040「一处一个说法」）。结婚要按两人生肖看，对不上单日，不在里面。 */
export const YI_EV: Record<string, EventId> = { 入宅: 'banjia', 移徙: 'banjia', 出行: 'chuxing', 开市: 'kaiye', 交易: 'qiyue', 立券交易: 'qiyue', 动土: 'dongtu', 修造: 'xiuzao', 安床: 'anchuang', 祭祀: 'jisi', 祈福: 'qifu', 求医疗病: 'qiuyi', 沐浴: 'muyu', 裁衣: 'caiyi' };
/** 时令那行的「这天也是…」：数九、三伏说到第几天（不说「是数九」）；只按一部书的算法落在这天的注「一说」。 */
export const jieSay = (date: string): string[] => calc.now!.jielingOf(date).map((x) => {
  const nm = /^这天是([^。]*?第 \d+ 天)/.exec(x.text)?.[1] ?? MOON_SAY[x.name] ?? (x.name === '入梅出梅' ? [...new Set((x.text.match(/这天[入出]梅/g) ?? []).map((s) => s.slice(2)))].join('、') : x.name);
  return x.text.startsWith('按') ? `${nm}（一说）` : nm;
});
export function DayTool() {
  const now = nowParts();
  const [linked] = useState(linkDay); // 今日页小问题的答案末尾点过来的，直接出那一天（N36h-6）
  const [date, setDate] = useDraft('riqi', useSaved<string>() ?? now.date, '', linked, now.date);
  const [ran, setRan] = useState<string | null>(null);
  const [res, setRes] = useState<BookEntry[] | 'net' | 'bad' | null>(null);
  const [more, setMore] = useState<BookEntry[]>([]);
  // 第九轮 T2（z15-B3、z12-B1）：同一天今日页的宜忌（杨公忌、月忌、诸事不宜），总评先跟它走；取不到就只按古书说
  const [leaf, setLeaf] = useState<AlmanacLeafData | null>(null);
  const [busy, setBusy] = useState(false);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  // 第十一轮 r19-3：这天已定下要办的事，先说那件事的等级（和选日子同一份），老书的说法只作参考
  const mine = ran ? (Object.entries(readPicked()) as [EventId, string[]][]).filter(([, ds]) => ds.includes(ran)).map(([e]) => e) : [];
  const mineTier = useOften(ran ?? '', mine, 1), [jia] = useJia(), picks = mine.length ? comingDates('') : [];
  const sum = useOften(ran ?? '', ran && words.now ? words.now.DAY_EV : [], 1);
  const run = useRun([calc, words], async () => {
    // 清空日期、或填到 2100 年也照算的问题（第三轮试用 u5）
    if (!date || !inRange(date)) {
      setRes(null);
      return fail('date', date ? `日期请选 ${RANGE_SAY}。` : '先选一个日期。');
    }
    ok();
    setBusy(true);
    setRes(null);
    setRan(date);
    try {
      const [t, lf] = await Promise.all([loadBookTables([...calc.now!.BOOK_DAY_TABLES, ...calc.now!.DAY_MORE_TABLES]), fetchLeaf(date).catch(() => null), words.get()]);
      setLeaf(lf && lf.date === date ? lf : null);
      const p = split(date, '12:00');
      try {
        setMore(calc.now!.dayMore(p.y, p.m, p.d, t));
        setRes(calc.now!.bookDay(p.y, p.m, p.d, t));
      } catch {
        setRes('bad');
      }
    } catch {
      setRes('net');
    } finally {
      setBusy(false);
    }
  });
  useReplay(run, !!linked);
  return (
    <div className="dj-tool">
      <Form title="选一天" sum={Array.isArray(res) && ran && cnDate(ran)} /* 设计复审 g4-48：表单标题说要填什么，不用问句 */ lead="看几部老书对这一天各自怎么说。能不能办事，看「今日」和「选日子」就够。" /* 第十轮 p36-9：先说清和今日页同一结论，免得用掉一次才发现 */ onRun={run} busy={busy} stale={!!ran && ran !== date}>
        <Bad at={at('date')}><label>日期（公历）<DateBox type="date" value={date} min="1901-01-01" max="2099-12-31" onChange={(e) => setDate(e.target.value)} /><ZhDate value={date} /></label></Bad>
      </Form>
      <Live say={Array.isArray(res) ? `${res.length} 本古书的说法已列出` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        <Fetching what="古书的资料" busy={busy} net={res === 'net'} retry={run} />
        {res === 'net' ? null : res === 'bad' ? <p className="alm-state is-error" role="alert">{tidy("这个日期推算不了，请换一个1901–2099年间的日期。")}</p> : Array.isArray(res) && ran && words.now && (() => {
          const { BIG_IDS, DAY_EV, bigHead, bigNo, bigOk, daySum, leafSummary, liJueSay } = words.now;
          const dong = res.find((e) => e.book === '《董公选择日要览》');
          const zj = res.find((e) => e.book === '《诹吉便览》');
          const qin = res.find((e) => e.book === '《禽星易见》');
          const yi = (zj?.lines.find((l) => l.label === '宜')?.text.split('、') ?? []).filter((x) => x !== '诸事不宜');
          const bigBad = !!qin && /逢「暗金」|为「伏断」/.test(qin.plain);
          // 2026-12-16 改版：几部书合起来说这天偏好偏坏——董公吉凶为主，诹吉「诸事不宜」、禽星大忌各减一分
          // 第九轮 T2（z12-B1）：董公好坏按它标的等级算；「次吉」但书里又说「要谨慎」的算平常（原来按白话里有「谨慎」两字就算「说不好」，和「单书判断：次吉」并排打架）
          const dongV = dongScore(dong);
          // 第九轮 T2（z15-B3）：今日页这天逢杨公忌、月忌或诸事不宜的，总评先说诸事不宜（和今日页同一结论），古书说好的只作一部书的说法
          const lao = leaf ? laoJi(leaf.ji) : '';
          const allBad = !!leaf && (!!lao || leaf.ji.includes('诸事不宜'));
          // 2026-12-21 新用户试用：四离（二分二至前一天）、四绝（四立前一天）今日页说大事都避开，这里却说「不错的日子」「大忌日：不是」
          const siLi = /四[离绝]日/.exec(leaf?.ji.join('、') ?? '')?.[0] ?? '';
          const score = allBad ? -1 : siLi ? Math.min(0, dongV) : dongV - (zj && !yi.length ? 1 : 0) - (bigBad ? 1 : 0);
          // 第十轮 p09-3 p22-2：先照抄今日页的总评，再说老书怎么讲；不再自己另起一个「总评」
          const todaySay = leaf ? leafSummary(leaf.huangHei, leaf.yi, leaf.ji, '这天', leaf.tiers).text.replace(/^总的来说：/, '') : '';
          // 「没有能用的时辰」的不算能办（和选日子「另挑一天」同一结论）；出门逢「平」的照常走，不算（盲审二 s28m-1）
          const noneBad = (e: EventId, t: { none?: unknown; tier: string }) => !!t.none && !(e === 'chuxing' && t.tier === '平');
          const heT = Object.fromEntries(DAY_EV.flatMap((e) => ((t) => (t ? [[e, noneBad(e, t) ? '凶' : t.tier]] : []))(sum.tierOn(e)))) as Partial<Record<EventId, string>>;
          const [heSay, heOk, heNo] = [daySum(heT), bigOk(heT as never), bigNo(heT as never)];
          // 买房（置产）和签约（立契）在书里是两张日子表，一个能办、一个另挑时读着打架，说一声
          const maiSay = ((x: string, y: string) => (/买房/.test(x) && /签约/.test(y)) || (/签约/.test(x) && /买房/.test(y)))(heSay.split('；')[0], heSay.split('；')[1] ?? '') ? '（买房和平常签约，老书分开挑日子）' : '';
          const todayBad = /^(不算吉日|不太吉利)|大事不宜|大事另挑|最好另挑/.test(todaySay);
          // 第十轮复测 p22-N5：几本书有说好有说不好的，写「说法不一」并点名，不再笼统说「说得平常」（下一行就是《董公》大吉）
          const good = dongV > 0 ? `《董公选择日要览》说这天${dong!.title.slice(dong!.title.indexOf('：') + 1)}` : '';
          const bads = [dongV < 0 && '《董公选择日要览》说不好', zj && !yi.length && '《诹吉便览》说诸事不宜', bigBad && '《禽星易见》说是大忌日', siLi && !bigBad && `老说法里${siLi}大事都避开`].filter((x): x is string => !!x);
          const booksSay = good && bads.length ? `几本老书说法不一：${good}，${bads.join('，')}。` : good ? `${good}。` : bads.length > 1 ? `${bads.join('，')}。` : bads.length ? `老书里${bads[0].replace(/^老说法里/, '')}。` : '下面几部老书说得平常。';
          const hou = calc.now!.houOf(...(ran.split('-').map(Number) as [number, number, number]));
          const jie = jieSay(ran);
          // 「袭爵受封」这类旧时官事不上要点，只列今天常办的事
          const yiOk = yi.filter((x) => !YI_EV[x] || !/凶/.test(sum.tierOn(YI_EV[x])?.tier ?? ''));
          const yiCommon = yiOk.filter((x) => calc.now!.YI_COMMON.includes(x));
          const yiShow = yiCommon.length ? yiCommon.slice(0, 6).map((x) => calc.now!.YI_PLAIN[x]) : yiOk.slice(0, 3);
          const bigName = qin?.plain.match(/逢「(暗金)」|为「(伏断)」/)?.slice(1).find(Boolean) ?? '';
          const jj = calc.now!.jiaojieOf(ran);
          // 第十一轮 r03-9 r05-13 r22-7 r36-6：不抄今日页的总评；D-0040：大字先说合看的（常办的大事哪几件能办），老书怎么讲放后面
          const clash = dongV >= 0 && (allBad || todayBad);
          const allNo = heNo.length === BIG_IDS.length;
          // 你定的事最先说：这天凶的排前面，不让「买房能办」盖过「你定的搬家，这天凶」
          const own = mine.flatMap((e) => ((t) => (t ? [{ e, tier: noneBad(e, t) ? '没有合适的时辰' : t.tier }] : []))(mineTier.tierOn(e))).sort((a, b) => Number(/凶/.test(b.tier)) - Number(/凶/.test(a.tier)))[0];
          // 算凶的和「我的」、提醒页同一句；日子改不了的那几件只说照常（D-0039、D-0042）
          const saidOf = (e: EventId, tier: string) => (!/凶/.test(tier) ? '' : canBad({ event: e, date: ran, name: picks.find((x) => x.event === e && x.date === ran)?.name ?? '' }) ? badSay(tier) : e === 'chuxing' ? elseSay(tier, e) : '日子定了的照常');
          const headSay = own ? `你定的${eventLabel(own.e)}，${saidOf(own.e, own.tier) || `这天${own.tier}`}` : heSay ? bigHead(heT as never) : sum.loading ? '正在看这天的等级…' : '能不能办，看「选日子」';
          return (
            <>
              {res.length > 0 && <Spend input={ran} />}
              <Answer
                tone={own ? (/凶/.test(own.tier) ? (saidOf(own.e, own.tier).startsWith('这天对') ? 'xiong' : 'ping') : /吉/.test(own.tier) ? 'ji' : 'ping') : heOk.length ? 'ji' : allNo ? 'xiong' : 'ping'}
                head={`${dayCn(ran)}：${headSay}`}
                // D-0040「一处一个说法」：第一句先说合看的（和选日子同一份等级），老书各自的说法放后面
                say={`${lao ? `这天逢${lao}。` : ''}${heSay ? `${sum.own && zhuFor(jia) /* 上次替新人、替过世的人看时填的不算「我家」（盲审三 t28m-11） */ ? '按「我家」和' : ''}几部书合起来看：${heSay}${maiSay}。` : '要办哪件事，以「选日子」里那件事的结论为准。'}上班、平常出门照常。${booksSay}`}
                rows={[
                  ...mine.map((e): [string, ReactNode] => { const t = mineTier.tierOn(e)?.tier; return [`你定的${eventLabel(e)}`, <>{t ? `${saidOf(e, t) || t}${/凶/.test(t) && !saidOf(e, t).startsWith('这天对') ? '' : '，以这个为准'}` : '以选日子的结论为准'}<small><a className="dj-inline" href={`#/pick?e=${e}&m=${ran.slice(0, 7)}&d=${ran}`}>{withGo('看这天的讲究和时辰')}</a></small></>]; }),
                  // 第九轮 T2（x12-R2、v8-B4 等）：一部书一行，行名就是书名，不再「单书判断」标董公、下一格注诹吉
                  ...(dong ? [['《董公选择日要览》', <>{dong.title.slice(dong.title.indexOf('：') + 1)}{dongV === 0 && /要谨慎/.test(dong.plain) && <small>{tidy('书里又说要谨慎')}</small>}{dongV > 0 && heNo.length > 0 && <small>{tidy('这是一部书的说法，以最上面那句为准')}</small> /* 大字说别选、这行写「大吉」（iPhone 实拍 App-15） */}</>] as [string, ReactNode]] : []),
                  // 推算 C12、第九轮 T2（x12-R2、v8-B4 等）：一部书一行，行名就是书名；v9-B2、v10-B4：总评偏凶的不列宜做的事
                  ...(zj && !sum.loading && (yi.length ? score >= 0 && yiShow.length > 0 : true) ? [['《诹吉便览》', <>{yi.length ? `宜${yiShow.join('、')}${yiOk.length > yiShow.length ? '等' : ''}` : '诸事不宜'}</>] as [string, ReactNode]] : []),
                  ...(bigBad || siLi /* 第十一轮 r26-8：没逢上的不列，「不是」扫一眼像说今天不忌 */ ? [['大忌日', siLi && !bigBad ? <>{`是「${siLi.slice(0, 2)}」日`}<small>{tidy(`${liJueSay(siLi[1])}，老说法大事都避开`)}</small></> : <>{`是「${bigName}」日`}<small>{tidy("《禽星易见》另有一说，书里说诸事不宜，仅供参考") /* 第八轮 P11（x12 x14）：写明哪部书说的，不和上一行的《诹吉便览》连读 */}</small></>] as [string, ReactNode]] : []),
                  // 2026-12-16 第三轮：七十二候先说白话（「老虎开始求偶」），古名放小字
                  ['时令', <>{hou.plain}<small>{tidy(`${hou.qi}${calc.now!.HOU_NTH[hou.k]}「${hou.xieji}」${jie.length ? `；这天也是${jie.join('、')}` : ''}`)}</small></>],
                  // 第六轮 I-35：交节当天说清交节以前的时辰仍属上个月（和选日子、出日课同一说法）
                  ...(jj ? [['换节气', <>{jj.split('：')[0]}<small>{tidy(jj.split('：').slice(1).join('：') || '各书按交节以后的月份说')}</small></>] as [string, ReactNode]] : []),
                ]}
              />
              <Todo
                items={[
                  tidy(["搬家、开业、结婚这类大事，到", <a key="a" className="dj-inline" href={`#/pick?m=${ran.slice(0, 7)}&d=${ran}`}>选日子</a>, "按事挑。"]), /* 链接有下划线，不再套引号；句尾「按事挑。」不拆行 */
                  // 第十一轮 r09-10：不是好日子的，不说「图个好彩头」
                  score > 0 && heOk.length > 0 && !clash ? '生日、纪念日在这天，图个好彩头。' : '老书说的是办大事，生日、纪念日碰上这天不必在意。',
                ]}
              />
              <ShareBar key={ran} tool="古书论日" path="riqi" big={headSay} sub={`${cnDate(ran)}${sum.own && zhuFor(jia) ? '，按我家的生日算' : ''}`} /* 日子放小字，大字只留结论（盲审七 y48f-10） */ lines={[heSay && `几部书合起来看：${heSay}` /* 别人收到，知道不是人人这样（盲审六 x48m-4） */, `${booksSay.replace(/。$/, '')}${dongV > 0 && heNo.length ? '（这是一部书的说法，以最上面那句为准）' /* 页面上有这句，发出去也带着（盲审五 w58f-9） */ : ''}` /* 图上、复制的字各条都不带句号 */, `时令：${hou.plain}`].filter((x): x is string => !!x)} />
              <More title={`各部古书怎么说`}>
                <p>{tidy('各书各说各的；最上面的大字是几部书合看以后的，两边不一样时照大字。')}</p>
                <BookEntries entries={res} />
              </More>
              {/* 七十二候、节令与月相、《四民月令》：各卡先一句白话，依据收起 */}
              {more.length > 0 && (
                <More title="这天的时令（七十二候、节令、古人这个月的家事）">
                  <BookEntries entries={more} />
                </More>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
}
