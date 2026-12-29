import { backIntoView } from '../motion';

export { backIntoView as backTo };

/**
 * 长的折叠块底部的「收起」（2026-12-14 交互自查：只能在顶上收起，读到底要往回翻很远）。
 * 收起所在的 <details>，再把它的标题翻回屏幕、焦点放到标题上。
 */
export function FoldEnd({ label = '收起' }: { label?: string }) {
  return (
    <p className="dj-fold-end no-print">
      <button
        type="button"
        className="fold-end" // 走查 2026-12-20：和选日子、今日页底部的「收起」同一种胶囊（原来典籍是纯文字）
        onClick={(e) => {
          const d = e.currentTarget.closest('details');
          if (!d) return;
          d.open = false;
          backIntoView(d);
          d.querySelector<HTMLElement>(':scope > summary')?.focus({ preventScroll: true });
        }}
      >
        {label}
      </button>
    </p>
  );
}
