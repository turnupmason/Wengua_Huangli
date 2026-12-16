/**
 * 推算「宿曜本命宿」：按农历生日推《宿曜经》本命宿；结论先说这一天对本人宜做、不宜做什么，填了对方再说一句两人合不合；
 * 三九秘宿表、经书两卷原话、推法收起。逻辑在 domain/suyao.ts。
 */
import { useState, type ReactNode } from 'react';
import { tidy } from '../../tidy';
import { BirthInput, ZhDate } from '../../JiaCard';
import { jiaNames, leadBirth, useJia } from '../../../services/jia';
import { JIAO_JING, JIAO_XUANZE, WANG, dayFor, personOf, relation, sanjiu, yaoOf, type DayFor, type Person } from '../../../domain/suyao';
import { Answer, Basis, More, TagTable, Todo, type Tone } from '../answer';
import { Bad, Form, Live, Spend, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';

type F = { a: string; b: string; day: string };
type Res = { a: Person; b?: Person; day: DayFor; dayB?: DayFor; week: DayFor[] };
const ok = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= '1901-01-01' && d <= '2099-12-31';
const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const WEEK = '日一二三四五六';
const cn = (d: string) => `${Number(d.slice(0, 4))}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const addDay = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const ROW = ['荣', '衰', '安', '危', '成', '坏', '友', '亲'];
const GOOD = (s: string) => (s === JIAO_JING ? '荣、安、成、友、亲' : '荣、成、友、亲');

/**
 * 这一天落在本人哪一位的白话（据经文卷上、卷下归纳）。两卷相反的「业」取卷上，《选择》录本也是卷上这一说；卷下一说收在「经书原话」里。
 * 命、胎、危、坏另加卷下「又一说」的不宜出行、剃头、裁衣、剪指甲。
 */
const POS: Record<string, { tone: Tone; say: string; yi: string; bu: string }> = {
  命: { tone: 'xiong', say: '本命日，宜守不宜动', yi: '照常过日子、休息', bu: '办大事、出远门、理发、做新衣、剪指甲' },
  胎: { tone: 'xiong', say: '宜守不宜动的日子', yi: '照常过日子、休息', bu: '办大事、出远门、理发、做新衣、剪指甲' },
  业: { tone: 'ji', say: '做事吉祥的日子', yi: '各种事', bu: '没有特别要避的' },
  荣: { tone: 'ji', say: '兴旺的日子', yi: '上任、见领导长辈、递交材料、做买卖、穿新衣', bu: '没有特别要避的' },
  衰: { tone: 'xiong', say: '运势低的日子', yi: '看病、调养身体', bu: '出远门、搬家、做买卖、做新衣、理发剪指甲' },
  危: { tone: 'ping', say: '有宜有忌的日子', yi: '交朋友、谈婚事、聚会请客', bu: '出远门、搬家、做买卖、做新衣、理发剪指甲' },
  坏: { tone: 'xiong', say: '诸事不顺的日子', yi: '没有特别宜的', bu: '出远门、搬家、做买卖、婚事、做新衣、理发' },
  安: { tone: 'ji', say: '安稳的日子', yi: '搬家入住、修整房子、安床', bu: '没有特别要避的' },
  成: { tone: 'ji', say: '成事的日子', yi: '学习、拜师、看病配药', bu: '没有特别要避的' },
  友: { tone: 'ji', say: '和人亲近的日子', yi: '交朋友、谈婚事、聚会请客', bu: '没有特别要避的' },
  亲: { tone: 'ji', say: '和人亲近的日子', yi: '交朋友、谈婚事、聚会请客', bu: '没有特别要避的' },
};
const HEAD: Record<Tone, string> = { ji: '是你的好日子', xiong: '宜守不宜动', ping: '有宜有忌' };
const TAG: Record<Tone, string> = { ji: '吉', xiong: '不宜', ping: '平' };
const SPECIAL_SAY: Record<string, string> = { 甘露日: '这天又是「甘露日」，经里说大吉祥', 金刚峰日: '这天又是「金刚峰日」，经里说宜做要魄力的事', 罗刹日: '这天又是「罗刹日」，经里说不宜办大事' };

/** 本命宿怎么推的一句。 */
function howSay(p: Person) {
  const n = p.d - 15;
  return `农历${MON[p.m - 1]}月十五日是${WANG[p.m - 1]}宿，${n === 0 ? '生日正是十五' : `生日在十五日${n < 0 ? `前 ${-n} 天，往前倒数 ${-n}` : `后 ${n} 天，往后数 ${n}`} 宿`}，得${p.xiu}宿。${p.leap ? '生在闰月：经文没说闰月怎么算，这里按所闰的那个月算。' : ''}`;
}

function DayPart({ f, who }: { f: DayFor; who: string }) {
  return (
    <>
      <p>{tidy(`这天按《宿曜经》是${f.xiu}宿，落在${who}的「${f.pos.name}」位。`)}</p>
      <ul className="dj-list">
        <li>{tidy(`卷上：${f.shang ?? '卷上没有说这一位。'}`)}</li>
        <li>{tidy(`卷下：${f.xia}`)}</li>
        {f.also && <li>{tidy('卷下又一说：命、胎、危、坏这几位的日子，不宜出行、剃头、裁衣、剪指甲。')}</li>}
      </ul>
      {f.pos.name === '业' && <p>{tidy('「业」这一位两卷说法相反：卷上说做什么都吉祥，卷下说好坏都难成。上面取卷上的说法，《选择》（清代《古今图书集成》所收）录的也是这一说。')}</p>}
    </>
  );
}

export default function SuyaoTool() {
  const [jia] = useJia();
  const [now] = useState(nowParts);
  const [form, setForm] = useDraft<F>('suyao', useSaved<F>() ?? { a: leadBirth(jia) ?? '', b: '', day: now.date }, jia.name);
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Res | null>(null);
  const { fail, ok: clear, at } = useBad();
  const box = useReveal(res);
  const [nan, nv] = jiaNames(jia);
  const fam: [string, string][] = [
    ...(jia.birth ? [[nan, jia.birth] as [string, string]] : []),
    ...(!jia.single && jia.nvBirth ? [[nv, jia.nvBirth] as [string, string]] : []),
    ...(jia.kids ?? []).filter((k) => k.birth && k.birth <= now.date).map((k) => [k.name, k.birth] as [string, string]),
  ];
  const run = () => {
    const bad = (k: string, msg: string) => {
      setRes(null);
      fail(k, msg);
    };
    if (!ok(form.a)) return bad('a', form.a ? `生日请选 ${RANGE_SAY}。` : '请先填本人的生日。');
    if (form.b && !ok(form.b)) return bad('b', `对方的生日请选 ${RANGE_SAY}，不看两人可以空着。`);
    if (!ok(form.day)) return bad('day', form.day ? `日期请选 ${RANGE_SAY}。` : '请选一个要看的日子。');
    clear();
    setRan(form);
    const a = personOf(form.a);
    const b = form.b ? personOf(form.b) : undefined;
    const week = Array.from({ length: 7 }, (_, i) => addDay(form.day, i)).filter(ok).map((d) => dayFor(a.xiu, d));
    setRes({ a, b, day: dayFor(a.xiu, form.day), dayB: b && dayFor(b.xiu, form.day), week });
  };
  useReplay(run);
  const famRow = (k: 'a' | 'b') => fam.length > 0 && (
    <p className="dj-share pro-wide">{fam.map(([n, d]) => <button key={n + d} type="button" onClick={() => set({ [k]: d })}>用{n}的生日</button>)}</p>
  );
  return (
    <div className="dj-tool">
      <Form
        title="宿曜本命宿"
        runLabel="看本命宿"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="填生日，看你的本命宿和这一天对你宜做、不宜做什么；再填一个人的生日，看两人合不合得来。"
      >
        <Bad at={at('a')}><BirthInput label="本人生日" value={form.a} onChange={(v) => set({ a: v })} required /></Bad>
        {famRow('a')}
        <Bad at={at('b')}><BirthInput label="对方生日（可空，看两人合不合时填）" value={form.b} onChange={(v) => set({ b: v })} /></Bad>
        {famRow('b')}
        <p className="dj-share pro-wide"><button type="button" disabled={!form.b} onClick={() => set({ b: '' })}>清空对方生日</button></p>
        <Bad at={at('day')}><label>要看的日子（公历）<input type="date" value={form.day} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ day: e.target.value })} /><ZhDate value={form.day} /></label></Bad>
      </Form>
      <Live say={res ? `本命宿是${res.a.xiu}宿` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (() => {
          const d = res.day;
          const p = POS[d.pos.name];
          const when = d.date === now.date ? '今天' : md(d.date);
          const rel = res.b && relation(res.a.xiu, res.b.xiu);
          const rows: [ReactNode, ReactNode][] = [
            ['你的本命宿', <>{res.a.xiu}宿<small>{tidy(`农历${res.a.text}出生，按《宿曜经》推出来，一辈子不变`)}</small></>],
            [when, <>{p.say}<small>{tidy(d.special ? `${SPECIAL_SAY[d.special.name]}` : `落在你的「${d.pos.name}」位`)}</small></>],
            ['宜', p.yi],
            ['不宜', p.bu],
          ];
          if (res.b && rel) rows.push(['你们两人', <>{rel.jing ? '合得来' : '要多用心相处'}<small>{tidy(`对方本命${res.b.xiu}宿；${rel.jing ? '经里说你们这样的可以结交' : '经里说你们不算最投缘，交往多体谅'}`)}</small></>]);
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone={p.tone}
                head={`本命${res.a.xiu}宿，${when}${HEAD[p.tone]}`}
                say={tidy(`《宿曜经》是唐代从印度传来的佛经，按农历生日定每人的「本命宿」（一个星宿），再看每天对你好不好。${when}对你是${p.say}。`)}
                rows={rows}
              />
              <Todo
                items={[
                  ...(p.tone !== 'xiong' ? [tidy(`${p.yi}这类能自己定时间的事，可以放在${when}。`)] : []),
                  ...(p.tone !== 'ji' ? [tidy(`${p.bu}这类事，能挪就挪到下面标「吉」的日子。`)] : []),
                  <>{tidy('这是佛经里的一套说法，和黄历是两套；正经挑日子，')}<a className="dj-inline" href="#/pick">到「选日子」里看</a>。</>,
                ]}
              />
              <section>
                <h3 className="dj-h">{`${md(res.week[0].date)}起一周对你`}</h3>
                <TagTable caption="接下来七天对你宜不宜" rows={res.week.map((x) => {
                  const q = POS[x.pos.name];
                  return { tone: q.tone, tag: TAG[q.tone], main: `${md(x.date)} 周${WEEK[x.week]}`, sub: tidy(q.tone === 'xiong' ? `不宜${q.bu}` : `宜${q.yi}`) };
                })} />
              </section>
              <More title={`${when}经书原话（卷上、卷下）`}>
                <p>{tidy(`${cn(d.date)}，农历${d.text}，${yaoOf(d.week)}（七曜就是星期，${yaoOf(d.week)}是星期${WEEK[d.week]}）。`)}</p>
                <DayPart f={d} who="本人" />
                {res.dayB && <><p><b>对方：</b></p><DayPart f={res.dayB} who="对方" /></>}
                {d.special && <p>{tidy(`${yaoOf(d.week)}遇${d.xiu}宿，是「${d.special.name}」。${d.special.say}`)}</p>}
              </More>
              {res.b && rel && (
                <More title="两人合不合：两部书的说法">
                  <p>{tidy(`对方生于${cn(res.b.date)}，农历${res.b.text}，本命宿是${res.b.xiu}宿。对方落在本人的「${rel.bInA.name}」位，本人落在对方的「${rel.aInB.name}」位。`)}</p>
                  {res.a.xiu === res.b.xiu && <p>{tidy('两人同一个本命宿，互为「命」位；经里讲结交的一段没有专门说同宿。')}</p>}
                  <ul className="dj-list">
                    <li>{tidy(`《宿曜经》：两人互相落在${GOOD(JIAO_JING)}这几位的，可以结交${rel.jing ? '。你们两边都在这几位。' : '；你们不是两边都在这几位。'}`)}</li>
                    <li>{tidy(`《选择》所录：只说${GOOD(JIAO_XUANZE)}${rel.xuanze ? '。你们两边都在这几位。' : '；你们不是两边都在这几位。'}`)}</li>
                  </ul>
                  <p>{tidy('上面的结论按《宿曜经》本经。两书讲的都是交朋友，没有专讲婚配；两人怎样相处，还是看平日的为人。')}</p>
                </More>
              )}
              <More title="你的二十七宿排位表（三九秘宿）">
                <p>{tidy('从本命宿起，往下数二十七个宿，每九个一组，叫一九、二九、三九。每组第一位分别叫命、业、胎，后面八位都叫荣、衰、安、危、成、坏、友、亲。某天的宿落在哪一位，就按这一位看宜忌。')}</p>
                <div className="dj-table">
                  <table>
                    <thead><tr><th>位</th><th>一九</th><th>二九</th><th>三九</th></tr></thead>
                    <tbody>
                      {(() => {
                        const sj = sanjiu(res.a.xiu);
                        return [<tr key="head"><td>命／业／胎</td><td>{sj[0].xiu}（命）</td><td>{sj[9].xiu}（业）</td><td>{sj[18].xiu}（胎）</td></tr>,
                          ...ROW.map((n, i) => <tr key={n}><td>{n}</td><td>{sj[i + 1].xiu}</td><td>{sj[i + 10].xiu}</td><td>{sj[i + 19].xiu}</td></tr>)];
                      })()}
                    </tbody>
                  </table>
                </div>
              </More>
              <More title="本命宿怎么推出来的">
                <p>{tidy(`古人把月亮在天上走一圈经过的星群分成若干段，每段叫一「宿」；《宿曜经》用二十七宿。本人生于${cn(res.a.date)}，农历${res.a.text}。${howSay(res.a)}`)}</p>
                <p>{tidy(`黄历上这天值${d.xiu28}宿，那是二十八宿按天轮值；《宿曜经》按农历月日推，这天是${d.xiu}宿。两套算法不同，${d.xiu28 === d.xiu ? '这天碰巧相同' : '结果一般也不同'}，不要混看。`)}</p>
                <p>{tidy('经里还有日月五星行到本命宿等位置的吉凶，要知道当时五星在哪一宿，这里不算。')}</p>
              </More>
              <Basis>{tidy('出处：《宿曜经》，《选择》（清代《古今图书集成》所收）。仅作文化参考。')}</Basis>
            </>
          );
        })()}
      </div>
    </div>
  );
}
