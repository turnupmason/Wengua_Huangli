/**
 * 打字不丢字（盲测十二甲、乙都报过）：Safari 派发 input 时，第一个监听器一跑完就先清微任务。
 * 这时若有东西刚加载好（字典、分数表）去 setState，React 按「正在输入」当场重画，拿旧字盖掉刚打的那个，onChange 还没来得及读。
 * 所以在最外层夹住这一下：hold 之后、release 之前，写回旧值的都不作数。不事后补写，拼音打到一半也不断。
 */
let held: (() => void) | null = null;
export function hold(e: Event) {
  held?.(); held = null;
  const el = e.target;
  if (el instanceof HTMLSelectElement) { const at = el.selectedIndex; held = () => { if (el.selectedIndex !== at) el.selectedIndex = at; }; return; }
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return;
  const key = /^(checkbox|radio)$/.test(el.type) ? 'checked' : 'value', own = Object.getOwnPropertyDescriptor(el, key);
  if (!own?.configurable || !own.get) return; // 不是 React 管着的格子
  Object.defineProperty(el, key, { ...own, set() { /* 旧值，不收 */ } });
  held = () => Object.defineProperty(el, key, own);
}
export function release() { held?.(); held = null; }
/** 两个监听器要紧挨着、抢在所有别的前头。 */
export function keepTyped() {
  for (const k of ['input', 'change', 'click']) { window.addEventListener(k, hold, true); window.addEventListener(k, release, true); }
}
