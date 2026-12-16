/**
 * 推算「小六壬」：填公历日期、时刻（默认此刻），换成农历月日与时辰，掐指数六宫；并列《玉匣记》《鳌头通书》的断语。逻辑在 domain/xiaoliuren.ts。
 */
import { useState } from 'react';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { GONGS, MON_CN, dayCn, lunarOf, stepsSay, xiaoliuren, type Xlr } from '../../../domain/xiaoliuren';
import { Bad, BadTime, Form, Live, Spend, ZHI_HOUR, nowParts, okTime, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';

type F = { date: string; time: string };

export default function XiaoliurenTool() {
  const [now] = useState(nowParts);
  const [form, setForm] = useDraft<F>('xiaoliuren', useSaved<F>() ?? now);
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Xlr | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = () => {
    if (!form.date || form.date < '1901-01-01' || form.date > '2099-12-31') {
      setRes(null);
      return fail('date', form.date ? `日期请选 ${RANGE_SAY}。` : '请先选一个日期。');
    }
    ok();
    const l = lunarOf(form.date, okTime(form.time) ? form.time : now.time);
    setRan(form);
    setRes(xiaoliuren(l.month, l.day, l.zhi, l.leap));
  };
  useReplay(run);
  const g = res?.gong;
  return (
    <div className="dj-tool">
      <Form
        title="掐指一算"
        runLabel="起一课"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="心里想着要问的事，选日子和时刻（默认现在），看落在大安、留连、速喜、赤口、小吉、空亡哪一宫。"
        note="按农历月、日和时辰掐算；夜里 23 点以后算子时，日子仍按当天。"
      >
        <Bad at={at('date')}><label>日期（公历）<input type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => setForm({ ...form, date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
        <label>时刻<input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></label>
        <BadTime t={form.time} />
      </Form>
      <Live say={g ? `落在${g.name}` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && g && ran && (
          <>
            <Spend key={JSON.stringify(ran)} input={ran} />
            <p className="dj-lead">{tidy(`农历${res.leap ? '闰' : ''}${MON_CN[res.month - 1]}月${dayCn(res.day)}，${res.zhi}时（${ZHI_HOUR[res.zhi]}）。`)}</p>
            <h3 className="dj-h">落在「{g.name}」</h3>
            <p className="dj-lead">{tidy(g.plain)}</p>
            <ul className="dj-list">
              <li>{tidy(`宫象：${g.xiang}；五行属${g.shen}。`)}</li>
              <li>{tidy(g.shuAlt
                ? `谋事应在几：《玉匣记》这一句印作${g.shu}，和大安、小吉相同；另一种常见的读法作${g.shuAlt}。两说都列出。`
                : `谋事应在几：${g.shu}（《玉匣记》）。`)}</li>
            </ul>
            <h3 className="dj-h">两部书的断语</h3>
            <p className="dj-lead">两书大意相同，失物、求财的方位说得不一样，并列如下。</p>
            <ul className="dj-list">
              <li>{tidy(`《玉匣记》：${g.yxj}`)}</li>
              <li>{tidy(`《鳌头通书》：${g.aotou}`)}</li>
            </ul>
            <h3 className="dj-h">怎么数出来的</h3>
            <p className="dj-lead">六宫的次序是大安、留连、速喜、赤口、小吉、空亡，数到空亡再回到大安。</p>
            <ol className="dj-list">
              {stepsSay(res).map((s) => <li key={s}>{tidy(s)}</li>)}
            </ol>
            <div className="dj-table is-short1">
              <table>
                <caption className="sr">六宫一览</caption>
                <thead><tr><th>宫</th><th>五行</th><th>大意</th></tr></thead>
                <tbody>
                  {GONGS.map((x) => <tr key={x.name} aria-current={x.name === g.name ? 'true' : undefined}><td>{x.name === g.name ? <b>{x.name}</b> : x.name}</td><td>{x.shen}</td><td>{tidy(x.plain)}</td></tr>)}
                </tbody>
              </table>
            </div>
            <p className="pro-why">{tidy('小六壬是民间掐指的小占法，同一个时辰问什么事都落同一宫，图个心里有数就好。')}</p>
          </>
        )}
      </div>
    </div>
  );
}
