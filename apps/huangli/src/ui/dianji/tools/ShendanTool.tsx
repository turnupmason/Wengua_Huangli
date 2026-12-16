/**
 * 推算「神诞与斋日」：某一天是哪位神佛的诞辰、是不是斋日、这天大家做什么，并列出接下来的几个日子；也可看一个农历月，或按神名查诞辰。
 * 书上细节（北斗下降两说、闰月、设醮）收起。逻辑在 domain/shendan.ts。
 */
import { useState, type ReactNode } from 'react';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { MON_CN, dayCn } from '../../../domain/xiaoliuren';
import { BEIDOU_BAYUE, BEIDOU_MONTHLY, TEN_KINGS_NOTE, findShen, inRange, nextDays, shendanDay, shendanMonth, zhaiDays, type DayInfo, type LunarDay } from '../../../domain/shendan';
import { Answer, Basis, More, TagTable, Todo } from '../answer';
import { Bad, Form, Hint, Live, Spend, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';

type Mode = 'day' | 'month' | 'name';
type F = { mode: Mode; date: string; name: string };
type Res =
  | { mode: 'day'; x: DayInfo; next: DayInfo[] }
  | { mode: 'month'; lunar: LunarDay; days: DayInfo[]; missed: string[] }
  | { mode: 'name'; y: number; q: string; hits: ReturnType<typeof findShen> };

const MODES: [Mode, string][] = [['day', '这一天'], ['month', '这个农历月'], ['name', '找某位神']];
const COMMON = ['观音', '关圣', '财神', '土地', '灶君', '文昌', '玉皇', '孔子'];
const WEEK = '日一二三四五六';
const cn = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return `${m}月${d}日 周${WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}`;
};
const lunarSay = (l: LunarDay) => `农历${l.leap ? '闰' : ''}${MON_CN[l.m - 1]}月${dayCn(l.d)}`;
const range = (a: number, b: number) => `${dayCn(a)}到${dayCn(b)}`;
const daysSay = (ds: number[]) => ds.map(dayCn).join('、');
const YS_GOOD = ['存亡受福', '吉'];
const LEAP_NOTE = '这是闰月。书上的神诞按正月到十二月记，闰月不另列；每月都有的斋日、北斗下降照列。';

/** 一条神诞原文里的神名（「某某圣诞」「某某成道」这几段）；没有就取第一段。 */
const namesOf = (t: string) => {
  const segs = t.split(/[。，]/).filter(Boolean);
  const hit = segs.filter((s) => /(圣诞|成道|降神|得道|出家|成佛|飞升|降世|下降)$/.test(s));
  return hit.length ? hit : segs.slice(0, 1);
};
const shortNames = (x: DayInfo) => {
  const all = x.shen.flatMap((s) => namesOf(s.text));
  return all.slice(0, 2).join('、') + (all.length > 2 ? '等' : '');
};
/** 神诞以外的几样，白话一句一项。 */
function extras(x: DayInfo): string[] {
  const out: string[] = [];
  if (x.beidou.length) out.push('北斗下降日：书上说宜吃素念经');
  if (x.gengshen) out.push('庚申日：道家说人身里的「三尸神」这天上天告人过错，言行谨慎些');
  if (x.hui) out.push('月底：道家说灶君这天上天报告一家人的过错');
  for (const t of x.yisuan) out.push(`添寿的日子（${t}）：书上说宜聚会祝寿`);
  return out;
}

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
      return fail('name', '请填神佛的名字，如「观音」「关圣」「土地」，或点上面常查的名字。');
    }
    ok();
    setRan(form);
    if (form.mode === 'day') setRes({ mode: 'day', x: shendanDay(form.date), next: nextDays(form.date, 6) });
    else if (form.mode === 'month') setRes({ mode: 'month', ...shendanMonth(form.date) });
    else {
      const y = shendanDay(form.date).lunar.y;
      setRes({ mode: 'name', y, q: form.name.trim(), hits: findShen(form.name, y) });
    }
  };
  useReplay(run);
  const found = res && (res.mode === 'day' || (res.mode === 'month' ? res.days.length > 0 : res.hits.length > 0));
  const when = (date: string) => (date === now.date ? '今天' : cn(date).replace(/ .*/, ''));
  return (
    <div className="dj-tool">
      <Form
        title="查神诞、斋日"
        runLabel="查一查"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="看某一天是哪位神佛的生日、是不是吃素的斋日；也可以点一个神名，查今年他的生日在哪天。"
      >
        <p className="alm-place-pick pro-wide">
          查什么：
          {MODES.map(([m, label]) => <button key={m} type="button" aria-pressed={form.mode === m} onClick={() => set({ mode: m })}>{label}</button>)}
        </p>
        <p className="alm-place-pick pro-wide">
          常查的神：
          {COMMON.map((n) => <button key={n} type="button" onClick={() => set({ mode: 'name', name: n })}>{n}</button>)}
        </p>
        <Bad at={at('date')}><label>日期（公历）<Hint>找某位神时，选那一年里的任一天就行。</Hint><input type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
        <Bad at={at('name')}><label>神佛的名字<input type="search" value={form.name} maxLength={20} disabled={form.mode !== 'name'} placeholder={form.mode === 'name' ? '如 观音、关圣、土地' : '先点上面的「找某位神」'} onChange={(e) => set({ name: e.target.value })} /></label></Bad>
      </Form>
      <Live say={res ? (found ? '已列出' : '没有找到') : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (
          <>
            {found && <Spend key={JSON.stringify(ran)} input={ran} />}
            {res.mode === 'day' && (() => {
              const x = res.x;
              const w = when(x.date);
              const ex = extras(x);
              const ten = x.shen.some((s) => s.ten);
              const rows: [ReactNode, ReactNode][] = [
                ['农历', lunarSay(x.lunar).replace('农历', '')],
                ['神佛生日', x.shen.length ? tidy(x.shen.map((s) => `${s.range ? `${range(...s.range)}：` : ''}${s.ten ? '十殿阎君，' : ''}${s.text}`).join(' ')) : '没有'],
                ['斋日', x.zhai ? <>是<small>这天吃素</small></> : '不是'],
              ];
              if (ex.length) rows.push(['另外', tidy(ex.join('；'))]);
              return (
                <>
                  <Answer
                    head={x.shen.length ? `${w}：${shortNames(x)}${x.zhai ? '，也是斋日' : ''}` : x.zhai ? `${w}是斋日，宜吃素` : `${w}没有神诞，也不是斋日`}
                    say={tidy(x.shen.length
                      ? `「圣诞」就是神佛的生日。这天信众多到庙里上香、供花果，也可以在家敬香。${ten ? '书上说逢十殿阎君的生日，要虔诚设斋供奉。' : ''}${x.zhai ? '这天又是斋日，吃素的朋友吃一天素。' : ''}`
                      : x.zhai ? '斋日是佛教徒吃素（持斋）的日子，每月十天。' : '这天照常过就好。下面是接下来的神佛生日和斋日。')}
                    rows={rows}
                  />
                  <Todo
                    items={[
                      x.shen.length ? '想去庙里上香的，就这天去；各地庙会的日子不全一样，以当地庙里为准。' : '想上香、吃素，最常见的是每月初一、十五。',
                      x.zhai ? '吃素的朋友，这天吃一天素。' : '想提前准备，看下面接下来的日子。',
                      '想知道某位神的生日，点上面「常查的神」里的名字，再点「查一查」。',
                    ]}
                  />
                  {res.next.length > 0 && (
                    <section>
                      <h3 className="dj-h">接下来的日子</h3>
                      <TagTable caption="接下来的神佛生日和斋日" rows={res.next.map((d) => ({
                        tone: d.shen.length ? 'ji' : 'ping',
                        tag: d.shen.length ? '神诞' : '斋日',
                        main: `${cn(d.date)} · ${lunarSay(d.lunar).replace('农历', '')}`,
                        sub: tidy(d.shen.length ? `${shortNames(d)}${d.zhai ? '；也是斋日' : ''}` : '吃素的日子'),
                      }))} />
                    </section>
                  )}
                  <More title="这天其他的老说法（设醮、北斗下降、闰月）">
                    <p>{tidy(`这天的干支是${x.gz}（旧历给每天编的号，六十天一轮）。`)}</p>
                    <p>{tidy(x.yansheng
                      ? YS_GOOD.includes(x.yansheng)
                        ? `请道士做法事祈求长寿，旧时叫「建延生醮」。《臞仙肘后神枢》说${x.gz}日「${x.yansheng}」，宜做。`
                        : `请道士做法事祈求长寿，旧时叫「建延生醮」。《臞仙肘后神枢》说${x.gz}日不宜，可另选一天。`
                      : `请道士做法事祈求长寿，旧时叫「建延生醮」；《臞仙肘后神枢》没有说到${x.gz}日。`)}</p>
                    {ten && <p>{tidy(`十殿阎君是佛道传说里管阴间的十位阎王。《玉匣记》说：${TEN_KINGS_NOTE}`)}</p>}
                    <p>{tidy(`北斗下降，《玉匣记》里有两种说法：篇末说每月${daysSay(BEIDOU_MONTHLY)}；八月下另记${daysSay(BEIDOU_BAYUE)}。两说都算。`)}</p>
                    {x.lunar.leap && <p>{tidy(LEAP_NOTE)}</p>}
                  </More>
                </>
              );
            })()}
            {res.mode === 'month' && (() => {
              const l = res.lunar;
              const zd = zhaiDays(l.days);
              const sd = res.days.filter((d) => d.shen.length);
              const seen = new Set<string>();
              // 「初八到十五」这样一段的只列一次
              const rows = sd.map((d) => {
                const own = d.shen.filter((s) => !s.range || !seen.has(s.text));
                own.forEach((s) => s.range && seen.add(s.text));
                return { d, own };
              }).filter((r) => r.own.length);
              const gs = res.days.filter((d) => d.gengshen).map((d) => dayCn(d.lunar.d));
              const month = `农历${l.leap ? '闰' : ''}${MON_CN[l.m - 1]}月`;
              return (
                <>
                  <Answer
                    head={`${month}：${rows.length} 个神佛生日、${zd.length} 个斋日`}
                    say={tidy(`这个月${l.days === 30 ? '是大月，有三十天' : '是小月，只有二十九天'}。初一、十五最常上香；斋日是吃素的日子。`)}
                    rows={[
                      ['斋日（吃素）', daysSay(zd)],
                      ['北斗下降', <>{daysSay(BEIDOU_MONTHLY.filter((d) => d <= l.days).concat(!l.leap && l.m === 8 ? BEIDOU_BAYUE : []).sort((a, b) => a - b))}<small>书上说宜吃素念经</small></>],
                      ...(gs.length ? [['庚申日', <>{gs.join('、')}<small>道家说这天言行要谨慎</small></>] as [ReactNode, ReactNode]] : []),
                    ]}
                  />
                  <Todo
                    items={[
                      '想去庙里上香的，挑下面神佛生日那天；各地日子不全一样，以当地庙里为准。',
                      '吃素的朋友，按上面的斋日吃素。',
                    ]}
                  />
                  {rows.length > 0 && (
                    <section>
                      <h3 className="dj-h">这个月的神佛生日</h3>
                      <TagTable caption="这个月的神佛生日" rows={rows.map(({ d, own }) => ({
                        tone: 'ji',
                        tag: '神诞',
                        main: `${own.some((s) => s.range) ? range(...own.find((s) => s.range)!.range!) : dayCn(d.lunar.d)} · ${cn(d.date)}`,
                        sub: tidy(own.map((s) => `${s.ten ? '十殿阎君，' : ''}${s.text}`).join(' ')),
                      }))} />
                    </section>
                  )}
                  {(res.missed.length > 0 || l.leap) && (
                    <More title="这个月没列上的">
                      {res.missed.length > 0 && <p>{tidy(`书上记在三十的，这个月没有三十：${res.missed.join(' ')}`)}</p>}
                      {l.leap && <p>{tidy(LEAP_NOTE)}</p>}
                    </More>
                  )}
                  <More title="北斗下降、庚申日、月底是什么">
                    <p>{tidy(`北斗下降，《玉匣记》里有两种说法：篇末说每月${daysSay(BEIDOU_MONTHLY)}；八月下另记${daysSay(BEIDOU_BAYUE)}。两说都算。`)}</p>
                    <p>{tidy('庚申日六十天轮一次。《道门定制》说人身里的「三尸神」每逢庚申日上天，向天上报告人的过错；月底灶君也上天报告。旧时讲究这两天言行谨慎、多行善。')}</p>
                    <p>{tidy('准提十斋日在小月用廿七、廿八、廿九。')}</p>
                  </More>
                </>
              );
            })()}
            {res.mode === 'name' && (
              res.hits.length ? (
                <>
                  <Answer
                    head={res.hits.length === 1 ? `${res.q}：农历${MON_CN[res.hits[0].m - 1]}月${res.hits[0].to ? range(res.hits[0].d, res.hits[0].to) : dayCn(res.hits[0].d)}` : `「${res.q}」书上有 ${res.hits.length} 个日子`}
                    say={tidy(`神佛的生日按农历算，每年公历日子不同；下面是农历${res.y}年对应的公历日子。这天信众多到庙里上香。`)}
                    rows={res.hits.slice(0, 5).map((h) => [
                      `农历${MON_CN[h.m - 1]}月${h.to ? range(h.d, h.to) : dayCn(h.d)}`,
                      <>{h.date ? `${Number(h.date.slice(0, 4))}年${cn(h.date)}` : '今年这个月没有三十'}<small>{tidy(`${h.ten ? '十殿阎君，' : ''}${h.text}`)}</small></>,
                    ] as [ReactNode, ReactNode])}
                  />
                  <Todo items={['把日子记下来，到时去庙里上香或在家敬香；各地日子不全一样，以当地庙里为准。', '想看别的年份，改「日期」选那一年里的任一天，再点「查一查」。']} />
                  {res.hits.length > 5 && (
                    <More title={`其余 ${res.hits.length - 5} 个日子`}>
                      <ul className="dj-list">
                        {res.hits.slice(5).map((h) => <li key={`${h.m}-${h.d}-${h.text}`}>{tidy(`农历${MON_CN[h.m - 1]}月${h.to ? range(h.d, h.to) : dayCn(h.d)}，${h.date ? `${Number(h.date.slice(0, 4))}年${cn(h.date)}` : '今年这个月没有三十'}：${h.ten ? '十殿阎君，' : ''}${h.text}`)}</li>)}
                      </ul>
                    </More>
                  )}
                </>
              ) : (
                <Answer
                  tone="ping"
                  head={`没找到「${res.q}」`}
                  say={tidy('可以少填几个字再试，如「观音」「关圣」「财神」「土地」；书上的名字有时和现在叫法不同。')}
                />
              )
            )}
            <Basis>{tidy('出处：神佛生日、斋日按《玉匣记》；庚申日、月底按《道门定制》；祝寿、设醮按《臞仙肘后神枢》。各地供奉的日子不全一样，以当地庙里为准；仅作文化参考。')}</Basis>
          </>
        )}
      </div>
    </div>
  );
}
