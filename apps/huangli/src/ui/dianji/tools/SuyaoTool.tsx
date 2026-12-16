/**
 * 推算「宿曜本命宿」：按农历生日推《宿曜经》本命宿、三九秘宿，两人互看，某一天对本人宜忌。逻辑在 domain/suyao.ts。
 */
import { useState } from 'react';
import { tidy } from '../../tidy';
import { BirthInput, ZhDate } from '../../JiaCard';
import { jiaNames, leadBirth, useJia } from '../../../services/jia';
import { JIAO_JING, JIAO_XUANZE, WANG, dayFor, personOf, relation, sanjiu, yaoOf, type DayFor, type Person } from '../../../domain/suyao';
import { Bad, Form, Live, Spend, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';

type F = { a: string; b: string; day: string };
type Res = { a: Person; b?: Person; day: DayFor; dayB?: DayFor };
const ok = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= '1901-01-01' && d <= '2099-12-31';
const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const cn = (d: string) => `${Number(d.slice(0, 4))}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const ROW = ['荣', '衰', '安', '危', '成', '坏', '友', '亲'];
const GOOD = (s: string) => (s === JIAO_JING ? '荣、安、成、友、亲' : '荣、成、友、亲');

/** 本命宿怎么推的一句。 */
function howSay(p: Person) {
  const n = p.d - 15;
  return `农历${MON[p.m - 1]}月十五日是${WANG[p.m - 1]}宿，${n === 0 ? '生日正是十五' : `生日在十五日${n < 0 ? `前 ${-n} 天，往前倒数 ${-n}` : `后 ${n} 天，往后数 ${n}`} 宿`}，得${p.xiu}宿。${p.leap ? '生在闰月：经文没说闰月怎么算，这里按所闰的那个月算。' : ''}`;
}

function DayPart({ f, who }: { f: DayFor; who: string }) {
  return (
    <>
      <p className="dj-lead">{tidy(`这天按《宿曜经》是${f.xiu}宿，落在${who}三九的「${f.pos.name}」位（${f.pos.jiu}）。`)}</p>
      <ul className="dj-list">
        <li>{tidy(`《宿曜经》卷上：${f.shang ?? '卷上没有说这一位。'}`)}</li>
        <li>{tidy(`《宿曜经》卷下：${f.xia}`)}</li>
        {f.also && <li>{tidy('卷下又一说：命、胎、危、坏这几位的日子，不宜出行、剃头、裁衣、剪指甲。')}</li>}
      </ul>
      {f.pos.name === '业' && <p className="pro-why">{tidy('「业」这一位，经里两卷说法相反：卷上说做什么都吉祥，卷下说好坏都难成。两说都列出。')}</p>}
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
    setRes({ a, b, day: dayFor(a.xiu, form.day), dayB: b && dayFor(b.xiu, form.day) });
  };
  useReplay(run);
  const famRow = (k: 'a' | 'b') => fam.length > 0 && (
    <p className="dj-share pro-wide">{fam.map(([n, d]) => <button key={n + d} type="button" onClick={() => set({ [k]: d })}>用{n}的生日</button>)}</p>
  );
  const rel = res?.b && relation(res.a.xiu, res.b.xiu);
  return (
    <div className="dj-tool">
      <Form
        title="宿曜本命宿"
        runLabel="看本命宿"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="填生日，按《宿曜经》看本命宿、三九秘宿，挑一天看这天对自己宜忌；再填一个人的生日，看两人合不合得来。"
        note="《宿曜经》是唐代从印度译来的佛经，按农历月日排二十七宿，和黄历上的二十八宿值日是两套算法。"
      >
        <Bad at={at('a')}><BirthInput label="本人生日" value={form.a} onChange={(v) => set({ a: v })} required /></Bad>
        {famRow('a')}
        <Bad at={at('b')}><BirthInput label="对方生日（可空）" value={form.b} onChange={(v) => set({ b: v })} /></Bad>
        {famRow('b')}
        {form.b && <p className="dj-share pro-wide"><button type="button" onClick={() => set({ b: '' })}>不看两人</button></p>}
        <Bad at={at('day')}><label>要看的日子（公历）<input type="date" value={form.day} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ day: e.target.value })} /><ZhDate value={form.day} /></label></Bad>
      </Form>
      <Live say={res ? `本命宿是${res.a.xiu}宿` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (
          <>
            <Spend key={JSON.stringify(ran)} input={ran} />
            <h3 className="dj-h">本命宿</h3>
            <p className="dj-lead">{tidy(`本人生于${cn(res.a.date)}，农历${res.a.text}，按《宿曜经》本命宿是${res.a.xiu}宿。`)}</p>
            <p className="pro-why">{tidy(howSay(res.a))}</p>
            <h3 className="dj-h">三九秘宿</h3>
            <p className="dj-lead">{tidy('从本命宿起，二十七宿每九个一组：第一组叫一九、第二组二九、第三组三九。每组第一位分别叫命、业、胎，后面八位都叫荣、衰、安、危、成、坏、友、亲。某天的宿落在哪一位，就按这一位看宜忌。')}</p>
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
            {res.b && rel && (
              <>
                <h3 className="dj-h">两人合不合得来</h3>
                <p className="dj-lead">{tidy(`对方生于${cn(res.b.date)}，农历${res.b.text}，本命宿是${res.b.xiu}宿。对方落在本人三九的「${rel.bInA.name}」位（${rel.bInA.jiu}），本人落在对方三九的「${rel.aInB.name}」位（${rel.aInB.jiu}）。`)}</p>
                {res.a.xiu === res.b.xiu && <p className="dj-lead">{tidy('两人同一个本命宿，互为「命」位；经里结交一段没有专门说同宿。')}</p>}
                <ul className="dj-list">
                  <li>{tidy(`《宿曜经》：两人互落在${GOOD(JIAO_JING)}这几位为善，可以结交${rel.jing ? '。你们两边都落在这几位，书说可以结交。' : '；你们不是两边都在这几位，书说交往要多用心。'}`)}</li>
                  <li>{tidy(`《选择》所录：只说${GOOD(JIAO_XUANZE)}为善${rel.xuanze ? '。你们两边都在这几位。' : '；你们不是两边都在这几位。'}`)}</li>
                </ul>
                <p className="pro-why">{tidy('两书都是讲交朋友的，没有专讲婚配。两人怎样相处，还是看平日的为人。')}</p>
              </>
            )}
            <h3 className="dj-h">{cn(res.day.date)}这天</h3>
            <p className="dj-lead">{tidy(`农历${res.day.text}，${yaoOf(res.day.week)}（星期${'日一二三四五六'[res.day.week]}）。`)}</p>
            <DayPart f={res.day} who="本人" />
            {res.dayB && <><p className="dj-lead"><b>对方：</b></p><DayPart f={res.dayB} who="对方" /></>}
            <p className="pro-why">{tidy(`黄历上这天值${res.day.xiu28}宿，那是二十八宿按天轮值；《宿曜经》按农历月日推，这天是${res.day.xiu}宿。两套算法不同，结果${res.day.xiu28 === res.day.xiu ? '这天碰巧相同' : '一般也不同'}，不要混看。经里还说：黄历上不吉的日子，只要自己三九吉，也可以用。`)}</p>
            {res.day.special && (
              <>
                <h3 className="dj-h">{res.day.special.name}</h3>
                <p className="dj-lead">{tidy(`${yaoOf(res.day.week)}遇${res.day.xiu}宿，是「${res.day.special.name}」。${res.day.special.say}`)}</p>
              </>
            )}
            <p className="pro-why">{tidy('经里还有日月五星行到本命宿等位置的吉凶，要知道当时五星在哪一宿，这里不算。')}</p>
          </>
        )}
      </div>
    </div>
  );
}
