/**
 * 推算「神诞与斋日」：查某一天、某个农历月有哪些神佛圣诞、斋日、北斗下降、庚申、月底，或按神名查诞辰。逻辑在 domain/shendan.ts。
 */
import { useState } from 'react';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { MON_CN, dayCn } from '../../../domain/xiaoliuren';
import { BEIDOU_BAYUE, BEIDOU_MONTHLY, TEN_KINGS_NOTE, findShen, inRange, shendanDay, shendanMonth, type DayInfo, type LunarDay } from '../../../domain/shendan';
import { Bad, Form, Live, Spend, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';

type Mode = 'day' | 'month' | 'name';
type F = { mode: Mode; date: string; name: string };
type Res =
  | { mode: 'day'; x: DayInfo }
  | { mode: 'month'; lunar: LunarDay; days: DayInfo[]; missed: string[] }
  | { mode: 'name'; y: number; q: string; hits: ReturnType<typeof findShen> };

const MODES: [Mode, string][] = [['day', '这一天'], ['month', '这个月'], ['name', '找某位神']];
const WEEK = '日一二三四五六';
const cn = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return `${m}月${d}日 周${WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}`;
};
const lunarSay = (l: LunarDay) => `农历${l.leap ? '闰' : ''}${MON_CN[l.m - 1]}月${dayCn(l.d)}`;
const range = (a: number, b: number) => `${dayCn(a)}到${dayCn(b)}`;
const daysSay = (ds: number[]) => ds.map(dayCn).join('、');

/** 一天的各项，一句一项。full 为真时说得详细些（单日视图）。 */
function items(x: DayInfo, full: boolean): string[] {
  const out: string[] = [];
  for (const s of x.shen) out.push(`${s.range ? `${range(...s.range)}：` : ''}${s.ten ? '十殿阎君，' : ''}${s.text}`);
  if (x.zhai) out.push(full ? '准提十斋日（《玉匣记》），是持斋吃素的日子。' : '准提十斋日。');
  if (x.beidou.includes('每月')) out.push(full ? `北斗下降之辰，宜持斋念佛诵经（《玉匣记》篇末：每月${daysSay(BEIDOU_MONTHLY)}）。` : '北斗下降（每月一说）。');
  if (x.beidou.includes('八月')) out.push(full ? `北斗下降（《玉匣记》八月下另记${daysSay(BEIDOU_BAYUE)}两天）。` : '北斗下降（八月一说）。');
  if (x.gengshen) out.push(full ? '庚申日：《道门定制》说，人身中的三尸神每逢庚申日上天，向天曹报告人的过错。' : '庚申日，三尸神上天（《道门定制》）。');
  if (x.hui) out.push(full ? '这个月的最后一天：《道门定制》说，月底灶君也上天报告人的过错。' : '月底，灶君上天（《道门定制》）。');
  for (const t of x.yisuan) out.push(full ? `《臞仙肘后神枢》益筭之辰：${t}。书说这几天最宜聚会祝寿。` : `益筭之辰：${t}（《臞仙肘后神枢》）。`);
  return out;
}
const YS_GOOD = ['存亡受福', '吉'];

export default function ShendanTool() {
  const [now] = useState(nowParts);
  const [form, setForm] = useDraft<F>('shendan', useSaved<F>() ?? { mode: 'day', date: now.date, name: '' });
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Res | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = () => {
    if (!form.date || !inRange(form.date)) {
      setRes(null);
      return fail('date', form.date ? `日期请选 ${RANGE_SAY}。` : '请先选一个日期。');
    }
    if (form.mode === 'name' && !form.name.trim()) {
      setRes(null);
      return fail('name', '请填神佛的名字，如「观音」「关圣」「土地」。');
    }
    ok();
    setRan(form);
    if (form.mode === 'day') setRes({ mode: 'day', x: shendanDay(form.date) });
    else if (form.mode === 'month') setRes({ mode: 'month', ...shendanMonth(form.date) });
    else {
      const y = shendanDay(form.date).lunar.y;
      setRes({ mode: 'name', y, q: form.name.trim(), hits: findShen(form.name, y) });
    }
  };
  useReplay(run);
  const found = res && (res.mode === 'day' || (res.mode === 'month' ? res.days.length > 0 : res.hits.length > 0));
  return (
    <div className="dj-tool">
      <Form
        title="查神诞、斋日"
        runLabel="查一查"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="看某一天、某个农历月是哪位神佛的诞辰，是不是吃素的斋日；也可以填神名，查今年哪天是他的诞辰。"
        note="神诞、斋日按《玉匣记》；庚申日、月底按《道门定制》；祝寿的日子按《臞仙肘后神枢》。"
      >
        <p className="alm-place-pick pro-wide">
          查什么：
          {MODES.map(([m, label]) => <button key={m} type="button" aria-pressed={form.mode === m} onClick={() => set({ mode: m })}>{label}</button>)}
        </p>
        <Bad at={at('date')}><label>{form.mode === 'name' ? '哪一年（选这一年里的任一天）' : '日期（公历）'}<input type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
        {form.mode === 'name' && (
          <Bad at={at('name')}><label>神佛的名字<input type="search" value={form.name} maxLength={20} placeholder="如 观音、关圣、土地" onChange={(e) => set({ name: e.target.value })} /></label></Bad>
        )}
      </Form>
      <Live say={res ? (found ? '已列出' : '没有找到') : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (
          <>
            {found && <Spend key={JSON.stringify(ran)} input={ran} />}
            {res.mode === 'day' && (() => {
              const x = res.x;
              const list = items(x, true);
              return (
                <>
                  <p className="dj-lead">{tidy(`${cn(x.date)}，${lunarSay(x.lunar)}，${x.gz}日。`)}</p>
                  <h3 className="dj-h">这一天</h3>
                  {list.length ? <ul className="dj-list">{list.map((t) => <li key={t}>{tidy(t)}</li>)}</ul> : <p className="dj-lead">书上这一天没有记神诞，也不是斋日。</p>}
                  {x.shen.some((s) => s.ten) && <p className="dj-lead">{tidy(`《玉匣记》说：${TEN_KINGS_NOTE}`)}</p>}
                  {x.lunar.leap && <p className="dj-lead">{tidy('这是闰月。书上的神诞按正月到十二月记，闰月不另列；每月都有的斋日、北斗下降照列。')}</p>}
                  <h3 className="dj-h">设醮祈寿</h3>
                  <p className="dj-lead">{tidy(x.yansheng
                    ? YS_GOOD.includes(x.yansheng)
                      ? `《臞仙肘后神枢》「建延生醮吉日」：${x.gz}日，书说「${x.yansheng}」，宜设醮祈寿。`
                      : `《臞仙肘后神枢》「建延生醮吉日」：书上说${x.gz}日不宜设醮祈寿，可另选一天。`
                    : `《臞仙肘后神枢》「建延生醮吉日」没有说到${x.gz}日。`)}</p>
                </>
              );
            })()}
            {res.mode === 'month' && (
              <>
                <p className="dj-lead">{tidy(`${lunarSay(res.lunar).replace(/初一$/, '')}，这个月${res.lunar.days === 30 ? '是大月，有三十天' : '是小月，只有二十九天'}。`)}</p>
                <h3 className="dj-h">这个月的神诞与斋日</h3>
                <ul className="dj-list">
                  {res.days.map((x) => <li key={x.date}><b>{cn(x.date)}</b>（{dayCn(x.lunar.d)}）：{tidy(items(x, false).join(' '))}</li>)}
                </ul>
                {res.missed.length > 0 && <p className="dj-lead">{tidy(`书上记在三十的，这个月没有三十：${res.missed.join(' ')}`)}</p>}
                {res.lunar.leap && <p className="dj-lead">{tidy('这是闰月。书上的神诞按正月到十二月记，闰月不另列；每月都有的斋日、北斗下降照列。')}</p>}
                <p className="pro-why">{tidy(`北斗下降，《玉匣记》里有两种说法：篇末说每月${daysSay(BEIDOU_MONTHLY)}；八月下另记${daysSay(BEIDOU_BAYUE)}。两说都列出。准提十斋日在小月用廿七、廿八、廿九。`)}</p>
              </>
            )}
            {res.mode === 'name' && (
              <>
                <p className="dj-lead">{tidy(`农历${res.y}年，《玉匣记》里有「${res.q}」的：`)}</p>
                {res.hits.length ? (
                  <ul className="dj-list">
                    {res.hits.map((h) => (
                      <li key={`${h.m}-${h.d}-${h.text}`}>
                        <b>{MON_CN[h.m - 1]}月{h.to ? range(h.d, h.to) : dayCn(h.d)}</b>
                        {h.date ? `，今年是公历${cn(h.date)}` : '，今年这个月没有三十'}：{tidy(`${h.ten ? '十殿阎君，' : ''}${h.text}`)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="dj-lead">{tidy('没有找到。可以少填几个字再试，如「观音」「关圣」「财神」「土地」；书上的名字有时和现在叫法不同。')}</p>
                )}
              </>
            )}
            <p className="pro-why">{tidy('各地供奉的日子不全一样，以当地庙里的为准。')}</p>
          </>
        )}
      </div>
    </div>
  );
}
