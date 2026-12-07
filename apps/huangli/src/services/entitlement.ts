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

export function useEntitlement(): { state: EntitlementState; signedIn: boolean; detail: EntitlementAnswer | null; refresh: () => void } {
  const [state, setState] = useState<EntitlementState>('checking');
  const [signedIn, setSignedIn] = useState(false);
  const [detail, setDetail] = useState<EntitlementAnswer | null>(null);
  const seq = useRef(0);
  const last = useRef<EntitlementState>('checking');
  const refresh = useCallback(() => {
    const n = ++seq.current;
    // 已确认过的状态在重查时保留，不闪回「查询中」；只有从未确认过才显示查询中。
    if (last.current === 'error') setState('checking');
    fetchEntitlement().then(
      (a) => {
        if (n !== seq.current) return;
        const next: EntitlementState = a.status === 'member' ? 'member' : 'free';
        if (next !== last.current) forgetMemberAlmanac();
        last.current = next;
        setState(next);
        setSignedIn(a.signedIn);
        setDetail(a);
      },
      () => {
        if (n !== seq.current) return;
        if (last.current === 'checking' || last.current === 'error') {
          last.current = 'error';
          setState('error');
        }
      },
    );
  }, []);
  useEffect(() => {
    refresh();
    const again = () => document.visibilityState === 'visible' && refresh();
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', again);
    window.addEventListener('huangli:auth-changed', refresh);
    return () => {
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', again);
      window.removeEventListener('huangli:auth-changed', refresh);
    };
  }, [refresh]);
  return { state, signedIn, detail, refresh };
}
