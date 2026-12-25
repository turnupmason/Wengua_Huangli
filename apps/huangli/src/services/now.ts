import { useEffect, useState } from 'react';

/**
 * 过了零点、换了钟点、从后台过一天回来：照新的「现在」重画一遍。
 * 各页都是画的时候现算今天是哪天，没有人叫它再画，就一直停在昨天。hour 给整个 App，minute 给今日页（几点交节、时辰过没过）。
 */
export function useNow(every: 'hour' | 'minute') {
  const read = () => new Date().toString().slice(0, every === 'hour' ? 18 : 21);
  const [, set] = useState(read); // 没变的不重画
  useEffect(() => {
    const look = () => set(read());
    const t = setInterval(look, 15_000);
    document.addEventListener('visibilitychange', look);
    window.addEventListener('pageshow', look);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', look); window.removeEventListener('pageshow', look); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
