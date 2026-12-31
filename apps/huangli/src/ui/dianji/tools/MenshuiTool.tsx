/** 推算「门水方位」。 */
import { useState, type ReactNode } from 'react';
import { tidy } from '../../tidy';
import { SHAN_RING,    menXiang } from '../../../domain/almanacShared';
import { useJia,  usePlace } from '../../../services/jia';
import { menshui, menMain, jianOptions, xiangOf, type Menshui } from '../../../domain/menshui';
import { round, fangSay, Answer, AskFang, GONG8, More, PlanGrid, Tag,  Todo, type Tone } from '../answer';
import { Spend, useSaved, useDraft, useReplay,   Form,  useReveal, Live, useBad,   Hint, ShanPick, lastShan,   JIAN_HINT, jianSay,  ShareBar } from '../toolKit';
import { nwList } from './nwList';
import './Fang.css';

// ================= 起名 =================
/** 起名（与解梦的繁转简）用的字库、五格、读音等表：只取一个紧凑包，解开后与原表同形（第三轮试用 M-08：原来 11 个原始表约 1.7MB）。 */
/** 某山在哪个方向（「午（南）」）；一串山名逐个标。白虎黄泉表里有两格写卦名（离、坎），照方向说。 */
const fangOf = (s: string) => `${s}（${menXiang(xiangOf(s)).dir}）`;
const GUA_FANG: Record<string, string> = { 离: '离（南）', 坎: '坎（北）' };
const fangs = (t: string | null | undefined) => (t ? [...t].map((c) => (SHAN_RING.includes(c) ? fangOf(c) : GUA_FANG[c])).filter(Boolean).join('、') : '');
/** 只说方向（「东南、西南」），不出山名。 */
const posOf = (s: string) => menXiang(xiangOf(s)).dir;
const poss = (cs: string[] | string) => [...cs].filter((c) => SHAN_RING.includes(c)).map(posOf).join('、');
/** 忌门的只是一方里的一段：写「正东南」，不写成整个东南（盲审五 w37m-1：大字说东南别开，点东南又说多半可以开）。 */
const exact = (cs: string[]) => cs.map(posOf).map((d) => (d.includes('偏') ? d : `正${d}`)).join('、');
/** 《永吉通书》坐山表原话里的山名逐个标方向；「入宅门震天巽生离延」说成白话；「黄泉煞宜」照「忌」说（和 menMain 一样当忌方算）。 */
const j8Say = (t: string | null) => (t ?? '').replace('入宅门震天巽生离延', '入宅的门宜在东、东南、南').replace('黄泉煞宜', '黄泉煞忌').replace(new RegExp(`[${SHAN_RING.join('')}]+`, 'g'), (m) => fangs(m));

/** 2026-12-15「选风水」：按房子坐向列各书说的开门、放水忌方，八方来水吉凶，八煞，兼向，五鬼运财；全在本机算，只列书上的说法。 */
export function MenshuiTool() {
  const [jia] = useJia();
  const [sel] = usePlace(jia, 'anmen'); // 第八轮 P2（k7-B2）：和选日子安门一样，勾了「要搬进的新家」的默认新房
  const places = [{ name: '家', shan: jia.shan ?? '' }, ...(jia.places ?? [])].filter((p) => p.shan);
  const start = places.find((p) => p.name === (sel || '家')) ?? (places.length === 1 ? places[0] : undefined);
  const blank = { shan: start?.shan ?? (places.length ? '' : lastShan()), place: start?.name ?? '', jian: '', long: '' };
  const [form, setForm] = useDraft('menshui', useSaved<typeof blank>() ?? blank, JSON.stringify([jia.name, start]));
  const set = (p: Partial<typeof form>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<typeof form | null>(null);
  const [res, setRes] = useState<Menshui | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = () => {
    if (!form.shan) {
      setRes(null);
      return fail('shan', '先选房子大门朝向。');
    }
    ok();
    setRan(form);
    setRes(menshui(form.shan, form.jian || undefined, form.long || undefined));
  };
  useReplay(run);
  const hq = res?.huangquan;
  return (
    <div className="dj-tool">
      <Form
        title="房子朝向"
        runLabel="看方位"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        sum={res && ran && [`大门朝${menXiang(ran.shan).dir}`, ran.long && `山势从${fangOf(ran.long)}来`].filter(Boolean).join('，')}
      >
        {places.length > 1 /* 设计复审 g5：只有一处时表单已按它填好，不再显示只有一颗的「哪一处」 */ && (
          <p className="alm-place-pick pro-wide">
            哪一处：
            {places.map((p) => <button key={p.name} type="button" aria-pressed={form.place === p.name} onClick={() => set({ shan: p.shan, place: p.name, jian: '' })}>{p.name}</button>)}
          </p>
        )}
        <ShanPick at={at('shan')} value={form.shan} onChange={(s) => set({ shan: s, place: places.find((p) => p.name === form.place)?.shan === s ? form.place : '', jian: '' })} />
        {/* 2026-12-16：一直在，没选朝向时灰掉（原来选了朝向才冒出来，下面整块往下跳） */}
        <label><span>{tidy('门有没有偏一点（兼向，选填）')}</span><Hint>{JIAN_HINT}</Hint>
          <select value={form.jian} disabled={!form.shan} onChange={(e) => set({ jian: e.target.value })}>
            <option value="">{form.shan ? '不兼，或不知道' : '先选上面的大门朝向'}</option>
            {form.shan && jianOptions(form.shan).map((j) => <option key={j} value={j}>{jianSay(menXiang(form.shan).dir, posOf(xiangOf(j)))}（坐{form.shan}兼{j}）</option>)}
          </select>
        </label>
        <label><span>{tidy('屋后山势从哪边来（来龙，选填）')}</span><Hint>风水说的「龙」是山脉、高地：房子背后的山或地势是从哪个方向一路延伸过来的。城里楼房一般不论，不用选。</Hint>
          <select value={form.long} onChange={(e) => set({ long: e.target.value })}>
            <option value="">不知道</option>
            {SHAN_RING.map((s) => <option key={s} value={s}>从{fangOf(s)}来</option>)}
          </select>
        </label>
      </Form>
      <Live say={res ? '方位已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && hq && ran && (() => {
          const main = menMain(res);
          const where = ran.place && ran.place !== '家' ? `「${ran.place}」` : '这所房子';
          // 一方里有忌门忌水的就不算「水从哪来好」（原来「不宜来水：南」「水从哪来好：南」两句打架）
          const goodG = round(GONG8.filter(([n, t]) => n && ![...t].some((c) => main.hq.includes(c) || main.sha.includes(c)) && [...t].filter((c) => main.good.includes(c)).length >= 2).map(([n]) => n)).map((n) => { const no = [...GONG8.find((x) => x[0] === n)![1]].find((c) => !main.good.includes(c)); return no ? `${n}（${posOf(no).replace(n, '') || `正${n}`}除外）` : n; /* 只写「南」，点南又说「正中不太好」（盲审三 t28m-5） */ });
          const w = res.wugui, clash = [...w.men].filter((c) => GONG8.some(([, t]) => t.includes(c) && [...t].some((x) => main.hq.includes(x))));
          const same = clash.filter((c) => main.hq.includes(c)), by = clash.filter((c) => !main.hq.includes(c));
          const menNote = `${same.length ? `其中${exact(same)}，最上面说「别开门」，两样说法相反，以最上面为准，别开。` : ''}${by.length ? `其中${exact(by)}，紧挨着最上面说「别开门」的地方，先用罗盘量准，别偏过去。` : ''}`; // 盲审四 v28m-7
          const doorSpot = (c: string): { tone: Tone; tag: string } => (main.hq.includes(c) ? { tone: 'xiong', tag: '门水都忌' } : main.sha.includes(c) ? { tone: 'xiong', tag: '忌来水' } : main.good.includes(c) ? { tone: 'ji', tag: '来水吉' } : { tone: 'ping', tag: '来水凶' } /* 辅星卦八方各配一颗星，不吉就是凶：原来写「没有特别讲究」，和下面那张表打架（盲审二 s28m-5） */);
          // 问的是门，先答门能不能开，再答水和路从这边来好不好（s28m-15）
          const openSpot = (c: string): { tone: Tone; tag: string } => (main.hq.includes(c) ? { tone: 'xiong', tag: '别开' } : { tone: 'ji', tag: '可以开' });
          const comeSay = (d: string) => ((x) => `河、路从这边来：${/整块/.test(x.say) ? `${x.tag}。` : x.say.replace(/^.*?，/, '')}`)(fangSay(d, (c) => ({ tone: 'ping', tag: main.hq.includes(c) || main.sha.includes(c) ? '忌' : main.good.includes(c) ? '好' : '不太好' })));
          // 大门「西偏北」、忌的是「西北」：字面像同一边，说一声不是
          const dir = menXiang(res.shan).dir, near = poss(main.hq).split('、').find((p) => !p.includes('偏') && (dir.startsWith(`${p}偏`) /* 自家门就在那一边的旁边一段（盲审五 w28m-3） */ || (p.length === 2 && dir.includes('偏') && [...p].every((c) => dir.includes(c)))));
          const j8 = hq.j8?.filter((x) => x && !/黄泉宜/.test(x)) ?? [];
          return (
            <>
              <Spend key={`spend:${JSON.stringify(ran)}`} input={ran} />
              <Answer /* 设计复审 g4：方位讲究不是这天的吉凶，用金色条，红色只留给九宫格里的「门水都忌」 */
                tone="ping"
                head={`${exact(main.hq)}：别开门，排水口也别朝这边`}
                say={`${where}大门朝${menXiang(res.shan).dir}（古书叫坐${res.shan}山）。门指大门、院门；排水口指阳台、院子往外排水的口，不是水龙头。${near ? `你家大门是${dir}，和正${near}不同，照常用。` : ''}`}
                rows={[
                  ['怕路和河冲来', <>{nwList(poss(main.sha).split('、'))}<small>{tidy(`${['', '这一方', '这两方'][poss(main.sha).split('、').length] ?? '这几方'}不宜有路、河冲着来，也不宜有高楼压着`)}</small></>],
                  ['路和河从哪边来好', <>{goodG.length ? nwList(goodG) : '见「整张方位图」里标「来水吉」的格子'}<small>{tidy(goodG.length ? `河、沟、路从这几方来，书上说好${goodG.some((x) => x.includes('除外')) ? '。一边分三小段，「除外」的是其中一段，在哪见下面「整张方位图」' : ''}` : '河、沟、路从这些格子的方向来，书上说好')}</small></>],
                  ...(res.jian ? [['门偏一点', <>{res.jian.ok ? '这样偏可以' : '最好别这样偏'}<small>{tidy(res.jian.ok ? `坐${res.shan}兼${res.jian.with}，偏这一点没关系` : res.jian.sha ? `坐${res.shan}兼${res.jian.with}，偏过去就落进「八煞」方` : `坐${res.shan}兼${res.jian.with}，偏几分要用罗盘实地定`)}</small></>] as [string, ReactNode]] : []),
                ]}
              />
              <Todo
                items={[
                  tidy('装修改门、开侧门、改阳台和院子的下水时，照上面避开；已经开在那边的，不必为此拆改。'),
                  <>买房、看房时，留意{nwList(poss(main.sha).split('、'), '、', poss(main.sha).includes('、') ? '这几边' : '边')}有没有路或河直冲。{tidy('已经住在那里的，照常住。')}</>,
                  ...(res.jian && !res.jian.ok ? ['门已经这样偏的，照常住，不必为它改门；还没装的，装正就好。'] : []), // 余项 9
                ]}
              />
              <ShareBar key={JSON.stringify(ran)} tool="大门与水路方位" path="menshui" big={`${exact(main.hq)}：别开门` /* 大字是结论（页面头一句的前半），不是题目 */} lines={[`说的是大门朝${menXiang(res.shan).dir}的房子，排水口也别朝这边`, `怕路和河冲来：${poss(main.sha)}`, ...(goodG.length ? [`路和河从这几方来好：${goodG.join('、')}`] : []), ...(res.jian ? [`门偏一点（坐${res.shan}兼${res.jian.with}）：${res.jian.ok ? '这样偏可以' : '最好别这样偏'}`] : [])]} />
              <AskFang ask="门（或排水口）在哪一边？" spot={openSpot} also={comeSay} tell={(d, spot) => { const r = fangSay(d, spot), no = /([^：，；]+)：别开/.exec(r.say)?.[1]; return no && r.tone === 'ji' ? { ...r, tone: 'xiong', tag: `${no}别开` } : r; }} />
              <More title="整张方位图">
                <PlanGrid
                  caption={`大门朝${menXiang(res.shan).dir}时各方位的讲究`}
                  center={<>房子正中<br />大门朝<span className="alm-nw">{menXiang(res.shan).dir}</span></>}
                  spot={doorSpot}
                />
                {/* .fz-key 在 tools/Fang.css（安灶、修房各工具也用） */}
                <ul className="fz-key">
                  <li><Tag tone="xiong">门水都忌</Tag><span>{tidy("不开门，也不往这边排水")}</span></li>
                  <li><Tag tone="xiong">忌来水</Tag><span>{tidy("不宜有河、路冲着这边来")}</span></li>
                  <li><Tag tone="ji">来水吉</Tag><span>{tidy(`河、沟、路从这边来好${goodG.length ? '；一边三格里有两格以上标着的，结论里才列' : ''}`)}</span></li>
                  <li><Tag tone="ping">来水凶</Tag><span>{tidy("只有《铅弹子》一部书说河、路不宜从这边来；开门不受影响")}</span></li>
                </ul>
              </More>
              {/* 设计复审 g4-54：五个小标题的长段，选了来龙也先收起。它指的开门方位常和结论「别开门」相反，不进结论卡，只在这里说 */}
              <More title="五鬼运财：老书里的招财开门法">
                <h4>是什么</h4>
                <p>{tidy('《铅弹子》里的招财开门法：屋后山势（古书叫「来龙」）配上大门朝向，配成了叫「五鬼临门」，再把门或进出的路开在指定的方位，说能把财带进门。')}</p>
                <h4>要知道什么</h4>
                <p>{tidy('屋后的山脉、高地从哪边一路延伸过来。在上面「屋后山势从哪边来」里选。')}</p>
                <h4>{tidy(ran.place && ran.place !== '家' ? `「${ran.place}」` : '这所房子')}</h4>
                <p>{tidy(!w.long
                  ? `大门朝${menXiang(res.shan).dir}，屋后山势从${fangs(w.needLong)}来，就合这一法；门或进出的路开在${fangs(w.men)}。${menNote}`
                  : w.linmen
                    ? `合这一法：屋后山势从${fangOf(w.long)}来，大门朝${menXiang(res.shan).dir}。门或进出的路开在${fangs(w.men)}。${menNote}`
                    : `不合这一法：屋后山势从${fangOf(w.long)}来的，要大门朝${poss(w.xiangOk)}才合；${where}大门朝${menXiang(res.shan).dir}，不合。`)}</p>
                <h4>怎么用</h4>
                <p>{tidy(w.long && w.linmen
                  ? `装修改门、开侧门、修院子的路时，往${poss(w.men)}开。这几方有河、水沟流进来也好，只是水不宜从这几方流出去。坟地不论门，看这几方有没有水流来。`
                  : '照上面开门、放水的讲究就好，不必为它改门。')}</p>
                <h4>什么时候不用看</h4>
                <p>{tidy('城里的楼房、小区，背后没有山势，不用看这一条；老书说这类房子只看房子本身的格局。')}</p>
              </More>
              <More title="各部古书怎么说开门、放水（黄泉）">
                <p>{tidy('「黄泉」是风水书说的几个不宜开门、不宜放水的方向。上面列的是下面几部书里说到最多的方位（一部书算一次，同一部书说了两处也只算一次；说到次数一样的都列）。')}</p>
                <ul className="dj-list">
                  {hq.silu && <li>{tidy(`四路黄泉（《罗经解定》《铅弹子》）：朝向${fangOf(res.xiang)}，忌${fangs(hq.silu)}方来水、开门。`)}</li>}
                  {hq.dizhi && <li>{tidy(`地支黄泉（《罗经解定》，按朝向）：${fangs(hq.dizhi.join(''))}。`)}</li>}
                  {hq.baihu && <li>{tidy(`白虎黄泉（《罗经解定》）：坐${res.shan}山，${fangs(hq.baihu)}方不宜开门${res.baihuXiang ? `；朝向${fangOf(res.xiang)}，${fangs(res.baihuXiang)}方不宜放水` : ''}。`)}</li>}
                  {hq.j10 && <li>{tidy(`《永吉通书》放水表：黄泉在${fangs(hq.j10[0])}，宜放水到${fangs(hq.j10[1])}。`)}</li>}
                  {/* 卷八壬山、乙山印「黄泉宜某方」疑「忌」字之误，不照印字列（docs/sources/books/B091/xuanfengshui.md） */}
                  {j8.length > 0 && <li>{tidy(`《永吉通书》另一处说坐${res.shan}山：${j8.map(j8Say).join('；')}。`)}</li>}
                </ul>
                <p>{tidy('《铅弹子》另一处说，黄泉之说不可全信。')}</p>
              </More>
              <More title="八个方向来水的吉凶（辅星卦）">
                <p>{tidy(`《铅弹子》的「辅星卦」：从大门朝向起算，给八个方向各配一颗星，贪狼、巨门、武曲、辅弼四颗为吉，水宜从这里流来；其余四颗为凶，水宜从这里流走。只论水和路，不论开门。几种说法相冲的地方，上面的图按「忌」标。`)}</p>
                <div className="dj-table">
                  <table>
                    <thead><tr><th>方位</th><th>星</th><th>来水</th></tr></thead>
                    <tbody>
                      {res.fuxing.map((x) => <tr key={x.gua}><td>{nwList(fangs(x.fang).split('、'))}</td><td><span className="alm-nw">{x.star}</span></td><td>{tidy(x.good ? '吉' : '凶')}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </More>
              <More title="八煞的几种说法">
                <p>{tidy('「八煞」是按房子所在的卦推出的最忌的方向：不宜有水、路冲来，不宜山口进风，也不宜有高的建筑压着。各书把二十四个朝向归卦的办法不同：')}</p>
                <ul className="dj-list">
                  {/* 2026-12-17：三种归卦办法结果一样时合成一句，不列三遍 */}
                  {res.basha.yongji && res.basha.yongji === res.basha.najia && res.basha.najia === res.basha.houtian
                    ? <li>{tidy(`《永吉通书》、《铅弹子》（按纳甲）、按后天八卦三种办法，这个朝向推出来一样：${fangs(res.basha.najia)}。`)}</li>
                    : <>
                      <li>{tidy(res.basha.yongji ? `《永吉通书》：${fangs(res.basha.yongji)}。` : `《永吉通书》只论子午卯酉乾坤艮巽八个正向，坐${res.shan}山不论八煞。`)}</li>
                      {res.basha.najia && <li>{tidy(`《铅弹子》（按纳甲，上面用的这一说）：${fangs(res.basha.najia)}。`)}</li>}
                      {res.basha.houtian && <li>{tidy(`按后天八卦三个方位归一卦：${fangs(res.basha.houtian)}。`)}</li>}
                    </>}
                  {res.basha.xiangSha && <li>{tidy(`另按朝向，${fangs(res.basha.xiangSha)}方忌水流走（《罗经解定》「向忌去、山忌来」）。`)}</li>}
                </ul>
                {res.jian && <p>{tidy(res.jian.ok ? `兼向：坐${res.shan}兼${res.jian.with}可以兼（《铅弹子》）。` : `兼向：坐${res.shan}兼${res.jian.with}书说不可兼${res.jian.sha ? '，兼过去就落进本卦八煞' : ''}（《铅弹子》）。兼几分要用罗盘实地定。`)}</p>}
              </More>
            </>
          );
        })()}
      </div>
    </div>
  );
}
