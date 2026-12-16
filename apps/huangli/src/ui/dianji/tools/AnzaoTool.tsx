/**
 * 推算「安灶方位」：按年份、房子坐山、女主人生年，列《剋择讲义》《造命宗镜集》说的灶向、宅内各方吉凶、女主人食神与勿用日，另列厕所、仓库、牲畜栏方位。
 * 逻辑在 domain/anzao.ts；安灶的日子到「选日子 › 安灶」评定。
 */
import { useState } from 'react';
import { tidy } from '../../tidy';
import { gzOfYear, usePlace, useJia, yearGz } from '../../../services/jia';
import { SHAN_RING, menXiang } from '../../../domain/almanacShared';
import { xiangOf } from '../../../domain/menshui';
import { TAIWEI, anzao, type Anzao } from '../../../domain/anzao';
import { Answer, Basis, GONG8, More, PlanGrid, Todo } from '../answer';
import { ANIMALS, Bad, CHAO_HINT, Hint, Form, nowParts, Live, Spend, useBad, useDraft, useReplay, useReveal, useSaved } from '../toolKit';

type F = { shan: string; place: string; nv: string; year: string };
const ZX = SHAN_RING.map((_, i) => SHAN_RING[(i + 12) % 24]);
const dirOf = (s: string) => menXiang(xiangOf(s)).dir;
const cn = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const RING = [...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'];
const thisYear = new Date().getFullYear();

/** 「我家」里女主人的生日：夫妻取妻子，单身女性取自己。 */
function nvYear(birth?: string, time?: string) {
  const gz = birth && yearGz(birth, time);
  if (!gz) return '';
  const y = Number(birth!.slice(0, 4));
  return String(gzOfYear(y) === gz ? y : y - 1);
}

export default function AnzaoTool() {
  const [jia] = useJia();
  const [sel] = usePlace(jia);
  const places = [{ name: '家', shan: jia.shan ?? '' }, ...(jia.places ?? [])].filter((p) => p.shan);
  const start = places.find((p) => p.name === (sel || '家')) ?? (places.length === 1 ? places[0] : undefined);
  const nv0 = jia.single ? (jia.sex === '女' ? nvYear(jia.birth, jia.time) : '') : nvYear(jia.nvBirth, jia.nvTime);
  const [form, setForm] = useDraft<F>('anzao', useSaved<F>() ?? { shan: start?.shan ?? '', place: start?.name ?? '', nv: nv0, year: String(thisYear) }, JSON.stringify([jia.name, start]));
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Anzao | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = () => {
    const bad = (k: string, m: string) => {
      setRes(null);
      fail(k, m);
    };
    const y = Number(form.year);
    const nv = Number(form.nv);
    if (!form.shan) return bad('shan', '先选房子大门朝向，再点「看灶位」。');
    if (!(y >= 1901 && y <= 2099)) return bad('year', '安灶的年份请填 1901 到 2099 之间。');
    if (form.nv && !(nv >= 1901 && nv <= 2099)) return bad('nv', '女主人出生年份请填四位数，如 1975；不知道可以空着。');
    ok();
    setRan(form);
    setRes(anzao(form.shan, y, form.nv ? gzOfYear(nv) : undefined));
  };
  useReplay(run);
  const z = res?.zhu;
  return (
    <div className="dj-tool">
      <Form
        title="安灶方位"
        runLabel="看灶位"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="选房子大门朝向，填女主人出生年份和安灶的年份，看古书说灶宜朝哪边、放在屋里哪一方，哪些日子安灶要避开女主人。"
        note="厨房格局、烟道水电按实际来；安灶的日子到「选日子 › 安灶」挑。"
      >
        {places.length > 0 && (
          <p className="alm-place-pick pro-wide">
            哪一处：
            {places.map((p) => <button key={p.name} type="button" aria-pressed={form.place === p.name} onClick={() => set({ shan: p.shan, place: p.name })}>{p.name}</button>)}
          </p>
        )}
        <Bad at={at('shan')}><label>房子大门朝向<Hint>{CHAO_HINT}</Hint>
          <select value={form.shan} onChange={(e) => set({ shan: e.target.value, place: places.find((p) => p.name === form.place)?.shan === e.target.value ? form.place : '' })}>
            {!form.shan && <option value="">请选择</option>}
            {ZX.map((s) => <option key={s} value={s}>大门朝{menXiang(s).dir}（坐{s}山）</option>)}
          </select>
        </label></Bad>
        <Bad at={at('nv')}><label>女主人出生年份（可空；立春前出生的填上一年）<input inputMode="numeric" maxLength={4} placeholder="如 1975" value={form.nv} onChange={(e) => set({ nv: e.target.value.replace(/\D/g, '') })} /></label></Bad>
        <Bad at={at('year')}><label>哪一年安灶<input inputMode="numeric" maxLength={4} value={form.year} onChange={(e) => set({ year: e.target.value.replace(/\D/g, '') })} /></label></Bad>
      </Form>
      <Live say={res ? '灶位已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (() => {
          // 每个山：落在哪几个吉名、凶名下。只吉的＝宜安灶，只凶的＝不宜，两样都有的＝两说、避开更稳妥
          const at = new Map<string, { good: string[]; bad: string[] }>();
          for (const f of res.fang) for (const c of f.shans) { const v = at.get(c) ?? { good: [], bad: [] }; (f.good ? v.good : v.bad).push(f.name); at.set(c, v); }
          const ring = RING.filter((c) => at.has(c));
          const goodOnly = ring.filter((c) => !at.get(c)!.bad.length);
          const badOnly = ring.filter((c) => !at.get(c)!.good.length);
          const words = (cs: string[]) => cs.map(dirOf).join('、');
          // 按八方说：一方三个位置里至少两个只吉（或只凶），这一方就算宜（不宜）
          const gongs = (cs: string[]) => GONG8.filter(([n, t]) => n && [...t].filter((c) => cs.includes(c)).length >= 2).map(([n]) => n);
          const goodG = gongs(goodOnly);
          // 一句话结论只列短的一边：宜放的方位，或其余要避开的方位（含两说的）
          const avoidG = GONG8.map(([n]) => n).filter((n) => n && !goodG.includes(n));
          const sayGood = goodG.join('、').length <= avoidG.join('、').length;
          const kou = res.yang ? '西' : '南';
          const upcoming = z ? z.chongDays.filter((d) => d >= nowParts().date).slice(0, 3) : [];
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone="ji"
                head={sayGood ? `灶口朝${kou}，宜放${goodG.join('、')}` : `灶口朝${kou}，避开${avoidG.join('、')}`}
                say={tidy(`说的是${ran.year}年在${ran.place && ran.place !== '家' ? `「${ran.place}」` : '这所房子'}（大门朝${menXiang(res.shan).dir}）安灶。灶口朝哪边每年轮换；灶放哪一方只看房子朝向，年年一样。`)}
                rows={[
                  ['灶口朝哪', <>{`朝${kou}，灶背靠${res.yang ? '东' : '北'}`}<small>{tidy(`这是${res.year}年的讲究；${res.year + 1}年朝${res.yang ? '南' : '西'}`)}</small></>],
                  sayGood ? ['避开的方位', <>{avoidG.join('、')}<small>平面图上标「不宜」「两说」的格子</small></>] : ['宜放的方位', <>{goodG.join('、')}<small>平面图上标「宜安灶」的格子</small></>],
                  ['避开的日子', z ? <>{`${z.chong}日、${z.zhiChong}日`}<small>{upcoming.length ? `最近的${z.chong}日：${upcoming.map(cn).join('、')}` : '和女主人相冲的日子'}</small></> : <>没填女主人出生年<small>填上就能看哪些日子安灶要避开</small></>],
                ]}
              />
              <Todo
                items={[
                  <>站在房子正中用指南针看方向，把灶放在标<span className="alm-nw">「宜安灶」</span>的格子。</>,
                  <>{tidy('哪天安灶，到「选日子」里挑，')}<a className="dj-inline" href="#/pick?e=anzao">去选日子 › 安灶</a>{z ? tidy(`；挑的时候避开${z.chong}日、${z.zhiChong}日。`) : '。'}</>,
                  '厨房怎么摆，先顾方便、安全和烟道水电；书上的方位作个参考。',
                ]}
              />
              <section>
                <h3 className="dj-h">屋里各个方位</h3>
                <PlanGrid
                  caption="屋里各方位宜不宜安灶"
                  center="房子正中"
                  spot={(c) => {
                    const v = at.get(c);
                    if (!v) return undefined;
                    const both = v.good.length > 0 && v.bad.length > 0;
                    return both ? { tone: 'ping', tag: '两说' } : v.good.length ? { tone: 'ji', tag: '宜安灶' } : { tone: 'xiong', tag: '不宜' };
                  }}
                />
                {ring.length > goodOnly.length + badOnly.length && <p className="pro-why">{tidy('「两说」的位置吉、凶两种说法都有，避开更稳妥。')}</p>}
              </section>
              <More title="灶口为什么朝这边">
                <p>{tidy(`老书按年份分：子、寅、辰、午、申、戌年灶口朝西、灶背靠东，其余年份灶口朝南、灶背靠北。${ran.year}年是${res.yearGz}年，所以朝${kou}。另一部书说灶口朝西南也好。`)}</p>
              </More>
              {z && (
                <More title="为什么避开这几天（女主人）">
                  <p>{tidy(`古书说灶以女主人（管做饭的人）为主。女主人${z.gz}年生，属${ANIMALS[ZHI.indexOf(z.gz[1])]}。`)}</p>
                  <p>{tidy(`《剋择讲义》：她的「食神」（书里叫遁真食神）是${z.dun}，安灶那天和它相冲的${z.chong}日不用。${ran.year}年的${z.chong}日：${z.chongDays.map(cn).join('、')}。`)}</p>
                  <p>{tidy(`书上又说，冲她生肖的日子、时辰不用：${z.zhiChong}日、${z.zhiChong}时（属${ANIMALS[ZHI.indexOf(z.zhiChong)]}的）。`)}</p>
                  <p>{tidy(`《造命宗镜集》：逢${z.lu}日、${z.lu}时安灶好。两部书都说作灶不用${TAIWEI.join('、')}这五天。`)}</p>
                </More>
              )}
              <More title="厕所、储物间、水井放哪（老说法）">
                <p>{tidy(`也是站在房子正中看：厕所宜在${words([...res.ce])}；储物间宜在${words([...res.cang[1]])}${res.cang[0] ? `，${dirOf(res.cang[0])}也行` : ''}；水井宜在${words([...(res.fang[0].shans + res.fang[1].shans)])}，不宜在正西，井和灶不宜正对。`)}</p>
              </More>
              <Basis>{tidy('出处：《剋择讲义》《造命宗镜集》。仅作文化参考。')}</Basis>
            </>
          );
        })()}
      </div>
    </div>
  );
}
