/**
 * 本机存不进去的两种情形，一处管。main.tsx 头一个引，赶在别的模块前面。
 * 1. 浏览器不让存（iPhone「阻止所有 Cookie」、Chrome 禁了 Cookie）：碰一下 localStorage 就抛错，几十处读法漏接一处，整页就打不开。换成一个空的：读什么都没有。
 * 2. 存满了：先把能重新取的几样清掉，再存一次。
 * 还是存不下的照旧抛错，另喊一声 huangli:full，由 Feel 说「没能存下来」：「去掉」「改」这些没各自看成没成的，不让人以为成了。
 */
const full = (key: string): never => { window.dispatchEvent(new CustomEvent('huangli:full', { detail: key })); throw new Error('storage full'); };
const blocked = { length: 0, key: () => null, getItem: () => null, setItem: full, removeItem() {}, clear() {} };
for (const k of ['localStorage', 'sessionStorage'] as const) {
  try { window[k].getItem(''); } catch { try { Object.defineProperty(window, k, { value: Object.create(blocked), configurable: true }); } catch { /* 换不了，照旧 */ } }
}
/** 取回来的黄历、算好的等级：丢了再取就有（keep.ts STORE_KEYS 里 cache 那几样大的）。 */
const AGAIN = /^huangli\.(days|ziliao|month|event|often|leafz|digest|hour)\.v/;
const put = Storage.prototype.setItem;
Storage.prototype.setItem = function (key: string, value: string) {
  try { put.call(this, key, value); } catch (e) {
    if (AGAIN.test(key)) throw e;
    for (const k of Object.keys(this).filter((x) => AGAIN.test(x))) this.removeItem(k);
    try { put.call(this, key, value); } catch { full(key); }
  }
};
export {};
