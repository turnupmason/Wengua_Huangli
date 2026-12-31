/** 推算「古书论年」。 */
import { cutAfter } from '../../../domain/cutAfter';
import { Fragment,   useState, type ReactNode } from 'react';
import { tidy } from '../../tidy';
import { ZHI } from '../../../domain/ganzhi';
import type { BookEntry } from '../../../domain/bookDay';
import { Answer,  More,    Todo } from '../answer';
import { ANIMALS,  Spend, useSaved, useDraft, useReplay,   Form, Fetching, useReveal, Live, useBad, Bad,    ShareBar, useRun, nowParts } from '../toolKit';
import { cnDate, loadBookTables, late } from '../toolBase';
import { BookEntries } from './BookEntries';

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => Promise.all([import('../../../domain/bookDay'), import('../../../domain/yearMore')]).then(([a, b]) => ({ ...a, ...b })));

export function YearTool() {
  const [niu0] = useState(() => /[?&]niu=(\d{4})/.exec(location.hash)?.[1]); // 搜「春牛」「几龙治水」过来的：到那一年，那一段打开（盲审七 y49m-1）
  const [year, setYear] = useDraft('nianjing', useSaved<string>() ?? niu0 ?? String(new Date().getFullYear() + (new Date().getMonth() === 11 ? 1 : 0)) /* 12 月起默认明年，同「本命与流年」 */);
  const [ran, setRan] = useState<string | null>(null);
  const [res, setRes] = useState<BookEntry[] | 'net' | null>(null);
  const [more, setMore] = useState<BookEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = useRun([calc], async () => {
    // 第七轮 C5（x12）：先校验再取资料、再记次数——只收四位整数年份（原来「2027.5」「2.027e3」照收，结果空、还用掉免费 1 次）
    const y = Number(year.trim());
    if (!/^\d{4}$/.test(year.trim()) || y < 1901 || y > 2099) {
      setRes(null);
      return fail('year', '年份请填 1901 到 2099 之间的公历年，如 2027。');
    }
    ok();
    setRan(year);
    setBusy(true);
    setRes(null);
    try {
      const t = await loadBookTables([...calc.now!.BOOK_YEAR_TABLES, ...calc.now!.YEAR_MORE_TABLES]);
      setMore(calc.now!.yearMore(y, t));
      setRes(calc.now!.bookYear(y, t));
    } catch {
      setRes('net');
    } finally {
      setBusy(false);
    }
  });
  useReplay(run, !!niu0);
  const y = Number(ran ?? year), thisYear = Number(nowParts().date.slice(0, 4));
  const niu = Array.isArray(res) ? calc.now!.chunNiu(y) : null;
  return (
    <div className="dj-tool">
      <Form title="选一个年份" onRun={run} busy={busy} stale={!!ran && ran !== year} sum={Array.isArray(res) && ran && `${ran}年`} lead={<>老书说这一年的年景。看自己的，到<a className="dj-inline" href="#/tuisuan/benming">本命与流年</a>。</>} /* 第十轮 p25-6：先指路，免得用掉一次才发现说的是天时 */>
        <Bad at={at('year')}><label>公历年份<input inputMode="numeric" maxLength={4} value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, ''))} /></label></Bad>
      </Form>
      <Live say={Array.isArray(res) ? `${y}年各书的说法已列出` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        <Fetching what="古书的资料" busy={busy} net={res === 'net'} retry={run} />
        {Array.isArray(res) && (() => {
          const gz = calc.now!.yearGanzhi(y);
          const shu = ANIMALS[ZHI.indexOf(gz[1])];
          const dm = res.find((e) => e.book === '《地母经》');
          const yq = res.find((e) => e.book === '《黄帝内经·素问》');
          const sp = calc.now!.yearSpans(y);
          const lm = more.find((e) => e.book.startsWith('几龙治水'));
          const long = lm?.plain.match(/是(.+?)。/)?.[1];
          const longDay = lm?.lines.find((l) => l.label === '几龙治水')?.text.match(/辰日在(\S+?)，/)?.[1];
          // 大字只放《地母经》第一小句（320 宽不超过两行）；其余几句连同原诗收在「展开」里（地名、牲畜这些不上要点）
          const dmHead = cutAfter((dm?.plain ?? '').replace(/。$/, ''), '，；')[0];
          // 设计复审 g4-52：《素问》一句拆开——「总体某气偏重」作白话 say，上下半年留在「气候」一行，不说两遍
          const yqM = yq?.plain.match(/总体(.+?)；按司天、在泉，(.+?)。/);
          return (
            <>
              <Spend input={ran} />
              <Answer
                head={`${y}年：${gz}${shu}年${dmHead ? `，《地母经》说${dmHead.replace(/[，；]$/, '')}` : ''}`} // 推算 C10：只是一家之说，写明是哪部书
                // 第十轮 p26-5：「总体寒气偏重」和下一行「上半年偏热」摆在一起自相矛盾，只留上下半年那一句（总体的收在原话里）
                say="老书说的是一年的天时、收成，不是天气预报，也不是说哪个人。"
                rows={[
                  ['属相', <>{`${gz}年，属${shu}`}<small>{tidy(`${cnDate(sp.lichun)}立春起换年`)}</small></>],
                  ...(yq ? [['气候（老说法）', <>{yqM ? yqM[2] : yq.plain.replace(/下面的术语.*$/, '').replace(/。$/, '')}<small>从大寒算起：<span className="alm-nw">{cnDate(sp.daHan)}</span>到<span className="alm-nw">{cnDate(sp.nextDaHan)}</span></small></>] as [string, ReactNode]] : []),
                  ...(long ? [['几龙治水', <>{long.split('、')[0]}<small>{tidy(`${longDay ? `正月${longDay}是第一个龙日（辰日）；` : ''}俗话说龙越多，雨越少`)}</small></>] as [string, ReactNode]] : []),
                ]}
              />
              {/* 过去的年份不给建议；再往后的只留「本命与流年」（清单一 46、清单二中 14） */}
              {y >= thisYear && <Todo
                items={[
                  tidy([`想看${y}年对自己怎样，到`, <a key="b" className="dj-inline" href="#/tuisuan/benming">本命与流年</a>, '看你的属相和这一年合不合。']),
                  ...(y > thisYear + 1 ? [] : [tidy(["想挑这一年办事的日子，到", <a key="a" className="dj-inline" href="#/pick">选日子</a>, "按事看。"]),
                  '过年时把「几龙治水」、春牛颜色这些老风俗讲给家里人听听。',
                  '种地、出远门请看天气预报。']),
                ]}
              />}
              <ShareBar key={ran} tool="古书论年" path="nianjing" big={`${y}年：${gz}${shu}年`} sub={dmHead ? `《地母经》说${dmHead.replace(/[，；]$/, '')}` : undefined} /* 大字图上也有这一句，不只剩干支（盲审五 w58f-17） */ lines={[yq && `气候（老说法）：${yqM ? yqM[2] : yq.plain.replace(/下面的术语.*$/, '').replace(/。$/, '')}` /* 和页面那一行同一句 */, long && `几龙治水：${long.split('、')[0]}`].filter((x): x is string => !!x)} />
              <More title="两部古书怎么说">
                <BookEntries entries={res} />
              </More>
              {/* 春牛芒神：默认按《协纪辨方书》，三本书不同的几项列表对照 */}
              {niu && (
                <More open={!!niu0} title="春牛的颜色：立春的泥牛和芒神">
                  <p>{tidy(`旧时立春前造泥牛和赶牛的芒神，按年份和立春的日子定颜色、模样，看一眼就知道这年农事早晚。${cnDate(niu.lichun)}立春，${niu.dayGz}日。${niu.plain}`)}</p>
                  {/* 已在「展开」里，不再套一层折叠（套在 grid 的 details 里，320 宽表格把整块撑出屏幕） */}
                  <h4>怎么推的</h4>
                  <dl className="dj-intro is-wide">
                    {niu.same.map(([k, v]) => <Fragment key={k}><dt>{tidy(k)}</dt><dd>{tidy(v)}</dd></Fragment>)}
                  </dl>
                  <p className="pro-why">{tidy('下表几项各书不同；上面的春牛按清代官修的《协纪辨方书》，《鳌头通书》与它相同。')}</p>
                  {/* 2026-12-17：手机上第四列被切掉、「牛口、牛尾」挤成三行：部位不折行，「黄（立春日干）」拆成颜色＋小字依据 */}
                  <div className="dj-table is-short1 dj-niu">
                    <table>
                      <thead><tr><th>部位</th><th>协纪</th><th>臞仙</th><th>玉匣记</th></tr></thead>
                      <tbody>{niu.diff.map((r) => <tr key={r.part}><td>{tidy(r.part)}</td>{[r.xieji, r.quxian, r.yuxia].map((v, k) => <td key={k} data-l={['协纪', '臞仙', '玉匣记'][k]}>{((m) => (m ? <>{m[1]}<small className="dj-cell-src">{m[2]}</small></> : tidy(v)))(/^([^（]+)（(.+)）$/.exec(v))}</td>)}</tr>)}</tbody>
                    </table>
                  </div>
                </More>
              )}
              {more.length > 0 && (
                <More open={!!niu0} title="另外几部古书怎么说（几龙治水、岁占等）">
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
