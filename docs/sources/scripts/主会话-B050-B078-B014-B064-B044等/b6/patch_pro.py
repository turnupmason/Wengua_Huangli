p = r'D:\Wengua_Huangli\apps\huangli\src\ui\ProView.tsx'
s = open(p, encoding='utf-8').read()


def sub(o, n):
    global s
    assert s.count(o) == 1, (o[:60], s.count(o))
    s = s.replace(o, n)


sub("""        <button type="button" onClick={() => start('ruzhai')}>新建入宅日课<small>入宅 · 安床</small></button>""", """        <button type="button" onClick={() => start('ruzhai')}>新建入宅日课<small>入宅 · 安床</small></button>
        <button type="button" onClick={() => start('zaozang')}>新建造葬日课<small>竖造 · 安葬 · 坐山资料</small></button>""")
sub("import { KE_TYPES, coupleText,", "import { KE_TYPES, SHAN_24, SHAN_JIAN, coupleText, shanText,")
sub("import { fetchEvent } from '../services/api';", "import { fetchEvent, fetchShan } from '../services/api';")
sub("type AlmanacEventAnswer, type AlmanacJudgedData,", "type AlmanacEventAnswer, type AlmanacJudgedData, type AlmanacShanAnswer,")
sub("export function ProView(", """/** 坐山资料（会员）。 */
function useShan(shan: string, jian: string, months: string[], enabled: boolean) {
  const key = enabled && shan && (!SHAN_JIAN[shan] || jian) ? `${shan}:${jian}:${months.join(',')}` : null;
  const [state, setState] = useState<{ key: string | null; data: AlmanacShanAnswer | null; error: boolean }>({ key: null, data: null, error: false });
  useEffect(() => {
    if (!key) return;
    let live = true;
    fetchShan(shan, jian, months).then((data) => live && setState({ key, data, error: false }), () => live && setState({ key, data: null, error: true }));
    return () => {
      live = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? state : { key, data: null, error: false };
}

export function ProView(""")
sub("  const judgedOf = (itemId: string, date: string) =>", "  const shanState = useShan(c.shan?.shan ?? '', c.shan?.jian ?? '', months, member && needs.has('shan'));\n  const judgedOf = (itemId: string, date: string) =>")
sub("""          <label>
            <span>从哪个月起</span>""", """          {needs.has('shan') && (
            <>
              <label>
                <span>坐山</span>
                <select value={c.shan?.shan ?? ''} onChange={(e) => set({ shan: { shan: e.target.value, jian: '' } })}>
                  <option value="">请选择</option>
                  {SHAN_24.map((x) => <option key={x} value={x}>{x}山</option>)}
                </select>
              </label>
              {c.shan?.shan && SHAN_JIAN[c.shan.shan] && (
                <label>
                  <span>兼向</span>
                  <select value={c.shan.jian} onChange={(e) => set({ shan: { shan: c.shan!.shan, jian: e.target.value } })}>
                    <option value="">请选择</option>
                    {SHAN_JIAN[c.shan.shan].map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </label>
              )}
              <p className="pro-why">坐山只用于照录两部通书的坐山表（《永吉通书》卷八、《剋择讲义》二十四山总局），供师傅对照；候选日的吉凶仍按《玉匣记》，不论坐山。</p>
            </>
          )}
          <label>
            <span>从哪个月起</span>""")
sub("""      {type.items.filter((it) => c.items.includes(it.id)).map((it, i) => {""", """      {needs.has('shan') && member && <ShanPanel state={shanState} />}

      {type.items.filter((it) => c.items.includes(it.id)).map((it, i) => {""")
sub("others={ranges.filter((x) => x.it.id !== it.id && c.items.includes(x.it.id) && x.it.ruleEvent).map((x) => ({ it: x.it, days: x.r.days }))} />;",
    "others={ranges.filter((x) => x.it.id !== it.id && c.items.includes(x.it.id) && x.it.ruleEvent).map((x) => ({ it: x.it, days: x.r.days }))} shanDays={it.needs.includes('shan') ? shanState.data : null} />;")
sub("function ItemPanel({ n, it, c, days, error, member, choice, onChoice, others }: { n: number; it: KeItemDef; c: Commission; days: Judged[] | null; error: boolean; member: boolean; choice: { date?: string; hour?: string; note?: string }; onChoice: (p: { date?: string; hour?: string; note?: string }) => void; others: { it: KeItemDef; days: Judged[] | null }[] }) {",
    "function ItemPanel({ n, it, c, days, error, member, choice, onChoice, others, shanDays }: { n: number; it: KeItemDef; c: Commission; days: Judged[] | null; error: boolean; member: boolean; choice: { date?: string; hour?: string; note?: string }; onChoice: (p: { date?: string; hour?: string; note?: string }) => void; others: { it: KeItemDef; days: Judged[] | null }[]; shanDays?: AlmanacShanAnswer | null }) {")
sub("""                    {d.cautions.length > 0 && <small className="c">留意：{d.cautions.join('；')}</small>}""", """                    {d.cautions.length > 0 && <small className="c">留意：{d.cautions.join('；')}</small>}
                    {shanDays?.days[d.date] && (
                      <small className={shanDays.days[d.date][it.id === 'anzang' ? 'anzang' : 'shuzao'] ? 'pro-shan is-on' : 'pro-shan'}>
                        《永吉通书》卷八{shanText(shanDays)}本月{it.id === 'anzang' ? '安葬' : '竖造'}吉日：{shanDays.days[d.date][it.id === 'anzang' ? 'anzang' : 'shuzao'] ? '列入' : '未列'}
                      </small>
                    )}""")
sub("{v.print.couple && v.couple ? ` · ${coupleText(v.couple)}` : ''}", "{v.print.couple && v.couple ? ` · ${coupleText(v.couple)}` : ''}\n            {v.shan ? ` · ${shanText(v.shan)}` : ''}")
s = s.rstrip() + """

/** 坐山资料：两部通书照录，并列显示，不判吉凶（ZHENGLI R35）。 */
function ShanPanel({ state }: { state: { data: AlmanacShanAnswer | null; error: boolean; key: string | null } }) {
  const d = state.data;
  if (!state.key) return <section className="pro-card"><h3>坐山资料</h3><p className="alm-state">先选坐山（四维山并选兼向）。</p></section>;
  if (!d) return <section className="pro-card"><h3>坐山资料</h3><p className="alm-wait">{state.error ? '坐山资料暂时连不上，稍后再试' : '正在调坐山资料…'}</p></section>;
  const y = d.yongji;
  const k = d.kezhe;
  const MON = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  return (
    <section className="pro-card pro-shanpanel">
      <h3>坐山资料 · {shanText(d)}</h3>
      <p className="pro-why">两部通书照录（AI 看图录入，未经人工校对），只供对照，不改候选日吉凶。两书口径不同处并列，由师傅取舍。</p>
      <div className="pro-scroll">
        <table className="pro-shantable">
          <thead><tr><th>年</th><th>《永吉通书》卷八</th><th>《剋择讲义》六十年吉凶神</th></tr></thead>
          <tbody>
            {Object.keys(y.years).map((gz) => (
              <tr key={gz}>
                <td>{gz}年</td>
                <td>{y.years[gz].grade ?? '（未标）'}{y.years[gz].sha.length ? `：${y.years[gz].sha.join(' ')}` : ''}</td>
                <td>{k.years[gz]?.join(' ') ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table className="pro-shantable">
          <thead><tr><th>节气月</th><th>竖造吉日（《永吉》）</th><th>安葬吉日（《永吉》）</th></tr></thead>
          <tbody>
            {Object.keys(y.shuzao).map((m) => (
              <tr key={m}><td>{MON[Number(m)]}月</td><td>{y.shuzao[m]}</td><td>{y.anzang[m] ?? '（原书缺）'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <details>
        <summary>《永吉通书》{y.title}：山论与避忌（{y.pages}）</summary>
        {y.text.map((t) => <p key={t}>{t}</p>)}
        {y.notes.map((t) => <p key={t} className="c">注：{t}</p>)}
      </details>
      <details>
        <summary>《永吉通书》造命名课</summary>
        {y.ke.map((t) => <p key={t}>{t}</p>)}
      </details>
      <details>
        <summary>《剋择讲义》{d.shan}山总局（{k.pages}）</summary>
        <p>{k.basic.join('；')}</p>
        <p>山运：{k.shanyun.join('；')}</p>
        <p>龙运：{k.longyun.join('；')}</p>
        <p>{k.zhengti.join('；')}；{k.liuqi.join('；')}</p>
        <p>{k.tiandi.join('；')}</p>
        <ul>{Object.entries(k.sha).map(([n, v]) => <li key={n}><b>{n}</b> {v}</li>)}</ul>
      </details>
    </section>
  );
}
"""
open(p, 'w', encoding='utf-8').write(s)
print('ok')
