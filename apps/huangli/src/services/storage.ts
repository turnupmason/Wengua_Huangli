/**
 * 浏览器不让存东西的（iPhone「阻止所有 Cookie」、Chrome 禁了 Cookie）：碰一下 localStorage 就抛错，几十处读法漏接一处，整页就打不开。
 * 换成一个空的：读什么都没有；存的时候照样抛错，各处「没能存下来」照说。main.tsx 头一个引，赶在别的模块前面。
 */
const blocked = { length: 0, key: () => null, getItem: () => null, setItem() { throw new Error('storage blocked'); }, removeItem() {}, clear() {} };
for (const k of ['localStorage', 'sessionStorage'] as const) {
  try { window[k].getItem(''); } catch { try { Object.defineProperty(window, k, { value: Object.create(blocked), configurable: true }); } catch { /* 换不了，照旧 */ } }
}
export {};
