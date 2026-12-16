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
import { ANIMALS, Bad, CHAO_HINT, Hint, Form, Live, Spend, useBad, useDraft, useReplay, useReveal, useSaved } from '../toolKit';

type F = { shan: string; place: string; nv: string; year: string };
const ZX = SHAN_RING.map((_, i) => SHAN_RING[(i + 12) % 24]);
const dirOf = (s: string) => menXiang(xiangOf(s)).dir;
const fangs = (t: string) => [...t].filter((c) => SHAN_RING.includes(c)).map((s) => `${s}（${dirOf(s)}）`).join('、');
const cn = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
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
        note="只列古书的说法；厨房格局、烟道水电要按实际，安灶的日子到「选日子 › 安灶」挑。"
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
        {res && ran && (
          <>
            <Spend key={JSON.stringify(ran)} input={ran} />
            <p className="dj-lead">{tidy(`${ran.place && ran.place !== '家' ? `${ran.place} · ` : ''}大门朝${menXiang(res.shan).dir}，坐${res.shan}山，按五行是${res.wx}山。`)}</p>
            <h3 className="dj-h">灶朝哪边</h3>
            <p className="dj-lead">{tidy(`${res.year}年是${res.yearGz}年，属${res.yang ? '阳' : '阴'}年。《剋择讲义》说阳年灶坐东向西、阴年灶坐北向南，今年宜${res.yang ? '坐东向西（灶背靠东、灶口朝西）' : '坐北向南（灶背靠北、灶口朝南）'}。立春（2月4日前后）以前安灶的，按上一年看。`)}</p>
            <ul className="dj-list">
              <li>{tidy('《造命宗镜集》：灶口宜朝西南，不宜朝东北；秋天作灶最好，春天其次。')}</li>
            </ul>
            <h3 className="dj-h">灶放在屋里哪一方</h3>
            <p className="dj-lead">{tidy(`站在房子中央看，按坐山五行，《剋择讲义》把十四个方位分成吉、凶两类：`)}</p>
            <div className="dj-table">
              <table>
                <thead><tr><th>方位</th><th>名</th><th>书上说</th></tr></thead>
                <tbody>
                  {res.fang.filter((f) => f.good).concat(res.fang.filter((f) => !f.good)).map((f) => <tr key={f.name}><td>{fangs(f.shans)}</td><td>{f.name}</td><td>{f.good ? `宜安灶，${f.say ?? '吉'}` : '不宜安灶'}</td></tr>)}
                </tbody>
              </table>
            </div>
            <p className="pro-why">{tidy('有的方位同时在两个名下；一吉一凶的，书里没有说哪个为准，两个都列出，拿不准就避开。')}</p>
            <h3 className="dj-h">女主人与安灶的日子</h3>
            {z ? (
              <>
                <p className="dj-lead">{tidy(`古书说灶以女主人（管做饭的人，书里叫「主馈」）为主。女主人${z.gz}年生，属${ANIMALS[ZHI.indexOf(z.gz[1])]}。`)}</p>
                <ul className="dj-list">
                  <li>{tidy(`《剋择讲义》：她的「遁真食神」是${z.dun}，安灶那天不要和它天克地冲，${z.chong}日不用。${ran.year}年的${z.chong}日：${z.chongDays.map(cn).join('、')}。`)}</li>
                  {z.printed && <li>{tidy(`这一格原书印作食神${z.printed[0]}、${z.printed[1]}日不用，和书里其余九格的推法不合；照原印，${ran.year}年的${z.printed[1]}日是：${z.printedDays!.map(cn).join('、')}。两个都列出。`)}</li>}
                  <li>{tidy(`《剋择讲义》又说冲女主人生肖的日子、时辰不用：${z.zhiChong}日（属${ANIMALS[ZHI.indexOf(z.zhiChong)]}的日子）、${z.zhiChong}时。`)}</li>
                  <li>{tidy(`《造命宗镜集》：取女主人（或男主人）食神的「禄」，逢${z.lu}日、${z.lu}时安灶为好。`)}</li>
                </ul>
              </>
            ) : (
              <p className="dj-lead">{tidy('没填女主人出生年份：古书说灶以女主人为主，填了能看哪些日子要避开她。')}</p>
            )}
            <p className="dj-lead">{tidy(`两书都说作灶不用${TAIWEI.join('、')}这五天。`)}</p>
            <p className="dj-lead"><a className="dj-inline" href="#/pick?e=anzao">挑安灶的日子，到选日子 → 安灶</a></p>
            <h3 className="dj-h">屋里其他东西放哪一方</h3>
            <p className="dj-lead">{tidy('《剋择讲义》按坐山还列了厕所、仓库、牲畜栏的方位，也是从房子中央看。')}</p>
            <ul className="dj-list">
              <li>{tidy(`厕所宜开在：${fangs(res.ce)}。`)}</li>
              <li>{tidy(`仓库宜造在：${fangs(res.cang[1])}${res.cang[0] ? `；另外坐${res.shan}山的「干禄」在${fangs(res.cang[0])}，也宜` : ''}。`)}</li>
              <li>{tidy(`井：书说宜开在本宅的生方、旺方（${fangs(res.fang[0].shans + res.fang[1].shans)}），不宜开在正西，井和灶不宜相对。`)}</li>
            </ul>
            <div className="dj-table">
              <table>
                <thead><tr><th>方位</th><th>星</th><th>牲畜栏</th></tr></thead>
                <tbody>
                  {res.chu.map((c) => <tr key={c.star}><td>{fangs(c.shans)}</td><td>{c.star}</td><td>{c.good ? `宜${c.use}` : '不宜'}</td></tr>)}
                </tbody>
              </table>
            </div>
            <p className="pro-why">{tidy('书里还有「作灶演卦」，用安灶的年月日时起卦看吉凶；书中自带的例子日子、起法前后对不上，这里不代算。《剋择讲义》的注者还说，现在的煤气炉不算古书说的灶。')}</p>
            <p className="pro-why">{tidy('厨房实际怎么放，以用着方便、安全为先。')}</p>
          </>
        )}
      </div>
    </div>
  );
}
