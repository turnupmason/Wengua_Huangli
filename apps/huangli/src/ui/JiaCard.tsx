/**
 * 「我家」资料卡（1.15.0 相主扶山，D-0011）：事主生日、女主人生日、住宅坐山。
 * 只存在这台设备；服务器只收推出来的生年干支与坐山。
 */
import { useState } from 'react';
import { useJia, zhuOf, type Jia } from '../services/jia';

/** 从子起顺时针，每山 15°，子山居 0°（352.5°–7.5°）。 */
const RING = [...'子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬'];
const SHAN_ORDER = [...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'];
const xiangOf = (s: string) => RING[(RING.indexOf(s) + 12) % 24];
/** 大门（向）的度数 → 坐山（背后那一山）。 */
export const shanFromFacing = (deg: number) => RING[Math.round((((deg + 180) % 360) + 360) % 360 / 15) % 24];

export function jiaSummary(j: Jia): string {
  const z = zhuOf(j);
  if (!z) return '';
  return [z.gz && `事主${z.gz}年生`, z.nv && `女主人${z.nv}年生`, z.shan && `${z.shan}山${xiangOf(z.shan)}向`].filter(Boolean).join(' · ');
}

export function JiaCard() {
  const [jia, save] = useJia();
  const [deg, setDeg] = useState('');
  const set = (k: keyof Jia, v: string) => save({ ...jia, [k]: v || undefined });
  const sum = jiaSummary(jia);
  return (
    <details className="alm-jia">
      <summary>
        <b>我家</b>
        {sum ? <span>{sum}（点击修改）</span> : <span className="alm-jia-empty">点击填事主生辰与住宅坐向，选日更准</span>}
      </summary>
      <div className="alm-jia-body">
        <p className="alm-jia-note">择日传统上要「相主扶山」：日子要配合事主的生年（人），也要配合住宅的坐向（地）。动土装修以坐向为主，婚嫁、开业、出行、搬家等以人为主。生日只存在这台设备上。</p>
        <label>
          <span>事主（家长）生日</span>
          <input type="date" value={jia.birth ?? ''} onChange={(e) => set('birth', e.target.value)} />
        </label>
        <label>
          <span>出生时刻（选填）</span>
          <input type="time" value={jia.time ?? ''} onChange={(e) => set('time', e.target.value)} />
        </label>
        <label>
          <span>女主人生日（安床、安灶用，选填）</span>
          <input type="date" value={jia.nvBirth ?? ''} onChange={(e) => set('nvBirth', e.target.value)} />
        </label>
        <label>
          <span>住宅坐山</span>
          <select value={jia.shan ?? ''} onChange={(e) => set('shan', e.target.value)}>
            <option value="">不填</option>
            {SHAN_ORDER.map((s) => <option key={s} value={s}>{s}山{xiangOf(s)}向</option>)}
          </select>
        </label>
        <div className="alm-jia-compass">
          <p>不知道坐山？站在屋里面朝大门往外看，用手机指南针量出大门朝向的度数，填在这里。手机拿平、离开铁器电器一米以上，读数稳定再记；用指南针默认的磁北即可。住公寓的，量自家大门的朝向。</p>
          <input inputMode="decimal" placeholder="例如 175" value={deg} onChange={(e) => setDeg(e.target.value)} aria-label="大门朝向度数" />
          <button type="button" disabled={!/^\d{1,3}(\.\d+)?$/.test(deg) || Number(deg) >= 360} onClick={() => set('shan', shanFromFacing(Number(deg)))}>算坐山</button>
          <p className="alm-jia-small">背后的方向就是坐山。这里只定到「哪一山」；手机读数常有几度误差，离两山交界不到 3° 时，最好请人到现场用罗盘复核。</p>
        </div>
        {sum && <button type="button" className="alm-jia-clear" onClick={() => save({})}>清除我家资料</button>}
      </div>
    </details>
  );
}
