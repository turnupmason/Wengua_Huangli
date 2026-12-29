/**
 * 会员状态（修旧版「权益加载时序」，见 docs/HANDOFF.md 第四节）。
 *
 * 旧版（Wengua_Meihua@1549c7c TempleView.tsx:574）渲染时同步读本机缓存 membership.isMember()；刚登录时服务器的
 * 会员同步还没回来，isMember() 为 false，点「婚嫁」会直接弹开通页而不是显示生肖选择（AlmanacPage.pick），
 * 稍后再进才正常。这是读代码得出的推断，未在真实账号上复现（需要测试账号，见 HANDOFF 待验证项）。
 *
 * 这里把状态分成四种，并且以服务器答复为准：
 *   checking 查询中：事项可以先选，记下来，等确认后自动生效（不弹开通页）
 *   free     已确认免费：显示会员说明
 *   member   已确认会员
 *   error    查询失败：保留免费内容，给「重试」
 * 回到前台、网络恢复、登录状态变化时自动重查；原页面的事项和日期不丢。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchEntitlement, forgetMemberAlmanac } from './api';
import type { EntitlementAnswer } from '../domain/almanacShared';

export type EntitlementState = 'checking' | 'free' | 'member' | 'error';

/**
 * 上次确认的会员状态记在本机（第五轮 M-17 y4：关了重开、断网时看过的选日子结果不在）：
 * 重开时服务器答复和上次一样就不清本机存的会员结果；断网查不到、上次是会员的，先当会员，只给本机存过的结果看。
 */
const LAST_KEY = 'huangli.ent.last';
const savedState = (): 'free' | 'member' | null => {
  try {
    const s = localStorage.getItem(LAST_KEY);
    return s === 'member' || s === 'free' ? s : null;
  } catch {
    return null;
  }
};
// 仅供查询期间估算占位高度，不能据此解锁内容或跳过服务器校验。
export const wasMember = () => savedState() === 'member';
/** 版面照会员的排：确认了的，或正在核对、上次是会员的。会员内容仍由服务器核过才给。 */
export const looksMember = (s: EntitlementState) => s === 'member' || (s === 'checking' && wasMember());

const saveState = (s: 'free' | 'member') => {
  try {
    localStorage.setItem(LAST_KEY, s);
  } catch {
    /* 私密窗口：只是重开时多清一次 */
  }
};

export function useEntitlement(): { state: EntitlementState; signedIn: boolean; detail: EntitlementAnswer | null; refresh: () => Promise<EntitlementAnswer | null> } {
  const [state, setState] = useState<EntitlementState>('checking');
  const [signedIn, setSignedIn] = useState(false);
  const [detail, setDetail] = useState<EntitlementAnswer | null>(null);
  const seq = useRef(0);
  const last = useRef<EntitlementState>('checking');
  const refresh = useCallback(() => {
    const n = ++seq.current;
    // 已确认过的状态在重查时保留，不闪回「查询中」；只有从未确认过才显示查询中。
    if (last.current === 'error') setState('checking');
    // 断开的移动网络可能一直没有响应，连初次登录和「恢复购买」也要能重试。
    let timer: number | undefined;
    const deadline = new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => reject(Error('entitlement-timeout')), 15000);
    });
    return Promise.race([fetchEntitlement(), deadline]).finally(() => window.clearTimeout(timer)).then(
      (a) => {
        if (n !== seq.current) return null;
        const next = a.status === 'member' ? 'member' : 'free';
        const was = last.current === 'member' || last.current === 'free' ? last.current : savedState();
        if (was && next !== was) forgetMemberAlmanac();
        saveState(next);
        last.current = next;
        setState(next);
        setSignedIn(a.signedIn);
        setDetail(a);
        return a;
      },
      () => {
        if (n !== seq.current) return null;
        if (last.current === 'checking' || last.current === 'error') {
          const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
          last.current = offline && savedState() === 'member' ? 'member' : 'error';
          setState(last.current);
        }
        return null;
      },
    );
  }, []);
  useEffect(() => {
    refresh();
    const again = () => document.visibilityState === 'visible' && refresh();
    // 点了页面上的「重试」（common.tsx retryAll），会员状态也一起再问：原来正文好了，页脚还写着没取到
    const failed = () => last.current === 'error' && refresh();
    window.addEventListener('online', refresh);
    window.addEventListener('huangli:again', failed);
    document.addEventListener('visibilitychange', again);
    window.addEventListener('huangli:auth-changed', refresh);
    return () => {
      window.removeEventListener('online', refresh);
      window.removeEventListener('huangli:again', failed);
      document.removeEventListener('visibilitychange', again);
      window.removeEventListener('huangli:auth-changed', refresh);
    };
  }, [refresh]);
  return { state, signedIn, detail, refresh };
}
