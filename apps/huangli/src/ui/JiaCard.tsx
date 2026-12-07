/**
 * 「我家」资料卡（1.15.0 相主扶山，D-0011）：家长生日、女主人生日、房子大门朝向（内部存坐山）。
 * 只存在这台设备；服务器只收推出来的生年干支与坐山。界面只说大门朝哪边，不让用户懂「坐山」。
 */
import { useState } from 'react';
import { SHAN_RING, menXiang, zhuPlain } from '../domain/almanacShared';
import { useJia, zhuOf, type Jia } from '../services/jia';

/** 大门朝向的度数 → 坐山（背后那一山）。 */
export const shanFromFacing = (deg: number) => SHAN_RING[Math.round((((deg + 180) % 360) + 360) % 360 / 15) % 24];
/** 按大门朝向从北起顺时针排的选项。 */
const OPTIONS = SHAN_RING.map((_, i) => SHAN_RING[(i + 12) % 24]);
const deg = (x: number) => `${Number.isInteger(x) ? x : x.toFixed(1)}°`;

export function jiaSummary(j: Jia): string {
  const z = zhuOf(j);
  return z ? zhuPlain(z) : '';
}

export function JiaCard() {
  const [jia, save] = useJia();
  const [input, setInput] = useState('');
  const set = (k: keyof Jia, v: string) => save({ ...jia, [k]: v || undefined });
  const sum = jiaSummary(jia);
  const ok = /^\d{1,3}(\.\d+)?$/.test(input) && Number(input) < 360;
  return (
    <details className="alm-jia">
      <summary>
        <b>我家</b>
        {sum ? <span>{sum}（点击修改）</span> : <span className="alm-jia-empty">点击填家长生日和房子朝向，挑日子更准</span>}
      </summary>
      <div className="alm-jia-body">
        <p className="alm-jia-note">按老规矩，挑日子要看两样：家里人的生年，和房子的朝向。装修动土主要看房子朝向，结婚、开业、出行、搬家主要看人。生日只存在这台设备上。</p>
        <label>
          <span>家长生日</span>
          <input type="date" value={jia.birth ?? ''} onChange={(e) => set('birth', e.target.value)} />
        </label>
        <label>
          <span>出生时刻（选填，只在立春当天出生时有用）</span>
          <input type="time" value={jia.time ?? ''} onChange={(e) => set('time', e.target.value)} />
        </label>
        <label>
          <span>女主人生日（选填，安床、安灶用）</span>
          <input type="date" value={jia.nvBirth ?? ''} onChange={(e) => set('nvBirth', e.target.value)} />
        </label>
        <div className="alm-jia-compass">
          <span className="alm-jia-label">房子大门朝哪个方向</span>
          <p>站在屋里，面朝大门往外看，打开手机指南针，把看到的度数填进来（住公寓的，量自家大门）：</p>
          <input inputMode="decimal" placeholder="例如 175" value={input} onChange={(e) => setInput(e.target.value)} aria-label="大门朝向度数" />
          <button type="button" disabled={!ok} onClick={() => set('shan', shanFromFacing(Number(input)))}>确定</button>
          <p className="alm-jia-small">手机拿平，离开铁器、电器一米以上，读数稳定了再记；用指南针默认的读数即可。手机常有几度误差，刚好落在两个方向交界附近时，最好请人到现场用罗盘复核。</p>
        </div>
        <label>
          <span>也可以直接选</span>
          <select value={jia.shan ?? ''} onChange={(e) => set('shan', e.target.value)}>
            <option value="">不填</option>
            {OPTIONS.map((s) => {
              const m = menXiang(s);
              return <option key={s} value={s}>大门朝{m.dir}（{deg(m.from)}–{deg(m.to)}）</option>;
            })}
          </select>
        </label>
        {sum && <button type="button" className="alm-jia-clear" onClick={() => save({})}>清除我家资料</button>}
      </div>
    </details>
  );
}
