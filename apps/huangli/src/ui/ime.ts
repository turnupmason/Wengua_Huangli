import { useState } from 'react';

/**
 * 边打边找的框：输入法还在组字、框里有没选定的拼音（「ban j」）时，照组字以前的字找，不急着说没找到（盲审七 y32f）。
 * q 是拿去找的字，raw 是正在组字；on 摊在 input 上，和格子自己的 onChange、onBlur 不冲突。done：有的浏览器组完字不再报一次输入，要补的给它。
 */
export function useIme(typed: string, done?: (v: string) => void) {
  const [before, setBefore] = useState<string | null>(null), raw = before !== null && /[a-zㄅ-ㄯ]/i.test(typed.replace(before, ''));
  return { q: raw ? before! : typed, raw, on: {
    onCompositionStart: (e: { currentTarget: HTMLInputElement }) => setBefore(e.currentTarget.value),
    onCompositionEnd: (e: { currentTarget: HTMLInputElement }) => { setBefore(null); done?.(e.currentTarget.value); },
    onBlurCapture: () => setBefore(null),
  } };
}
