/**
 * 「分享图片」「复制文字」两个按钮：今日页与选日子同一套样式、同一套提示（第四轮 E-25：下载、复制后没有提示；E-27：两处样式两套）。
 * link：选日子另给「复制链接」（第五轮 E-43：只想发链接的）。
 * 第六轮 E-11：「分享图片」先出预览（电脑上点了直接下载、发之前看不到图），预览里再点「分享」或「保存图片」；手机上也可以长按图片存相册。
 * 第六轮回归 E-11：预览层 SharePreview 挂在 App 上，全站的分享图（选日子、今日、合婚、解梦、起名、日课单图）都走它。
 */
import { useEffect, useRef, useState } from 'react';
import { PREVIEW_EVENT, deliverPng, nextOf, noQr, redrawOf, setNoQr, setPreviewReady, shortOf, showPreview, tipOf } from '../domain/shareDelivery';
import { inChat } from '../services/platform';
import { tidy, tidyUser } from './tidy';

/** 全站一个分享图预览层（App 里挂一次）。 */
export function SharePreview() {
  const [shot, setShot] = useState<{ file: File; url: string; long?: File } | null>(null);
  const [msg, setMsg] = useState('');
  const dlg = useRef<HTMLDivElement>(null);
  const back = useRef<Element | null>(null);
  // 关预览时那几个定时器和监听：页面卸载就清掉（原来卸载后还会跑，第十轮 F4 转来）
  const stopClose = useRef(() => {});
  useEffect(() => () => stopClose.current(), []);
  useEffect(() => {
    // 画图那会儿按钮是灰的，焦点已经掉到页面上：记着最后停过的那一个，关了还给它（只用键盘的人不用从页首再走一遍）
    let last: EventTarget | null = null;
    const seen = (e: FocusEvent) => { last = e.target; };
    document.addEventListener('focusin', seen);
    const on = (e: Event) => {
      const file = (e as CustomEvent<File>).detail;
      back.current = document.activeElement === document.body ? last as Element | null : document.activeElement;
      setMsg('');
      const short = shortOf.get(file); // 第十一轮 r38-3：有短版的先出短版
      setShot({ file: short ?? file, url: URL.createObjectURL(short ?? file), long: short && file });
    };
    window.addEventListener(PREVIEW_EVENT, on);
    setPreviewReady(true);
    return () => (document.removeEventListener('focusin', seen), window.removeEventListener(PREVIEW_EVENT, on), setPreviewReady(false));
  }, []);
  useEffect(() => {
    if (!shot) return;
    dlg.current?.focus();
    document.documentElement.classList.add('preview-open');
    return () => {
      document.documentElement.classList.remove('preview-open');
      URL.revokeObjectURL(shot.url);
    };
  }, [shot]);
  const shut = () => {
    setShot(null);
    (back.current as HTMLElement | null)?.focus?.();
  };
  // 第七轮 x13、x19、k9：浏览器「返回」（iPhone 右滑）先关预览，不留在下一页上挡住按钮；换页（hashchange）也关。
  // 打开时压一条同地址的记录（不发 hashchange，页面不重建），返回就只退掉这一条。
  const open = !!shot;
  useEffect(() => {
    if (!open) return;
    history.pushState({ ...(history.state ?? {}), sharePreview: 1 }, '', location.href);
    window.addEventListener('popstate', shut);
    window.addEventListener('hashchange', shut);
    return () => (window.removeEventListener('popstate', shut), window.removeEventListener('hashchange', shut));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  // 点「关闭」：先关，再退掉打开时压的那一条（不然要多按一次返回）
  // 第九轮 D6（m3-B7、n2-B2、n3-B1、n4-B2、y2-B4）：back 是异步的——关掉后马上改地址打开另一天，晚到的 back 把新地址退回原来那天（还滚到原来的位置）。
  // 退之前记下地址；退回来时如果中间已经换过地址，就照换过的那个打开（replace，不多压一条）
  const close = () => {
    shut();
    if (!history.state?.sharePreview) return;
    const at = location.href;
    let wanted = '';
    // 用事件里的 newURL（换地址和退回的先后不一定，事件到的时候 location 可能已被退回）
    const onHash = (e: HashChangeEvent) => { if (e.newURL !== at) wanted = e.newURL; };
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (fn: () => void, ms: number) => { timers.push(setTimeout(fn, ms)); };
    const done = () => { window.removeEventListener('hashchange', onHash); window.removeEventListener('popstate', onPop); clearTimeout(t); };
    const onPop = () => later(() => { done(); if (!wanted) return; if (location.href !== wanted) location.replace(wanted); for (const ms of [60, 300]) later(() => { if (location.href === wanted) window.scrollTo({ top: 0, behavior: 'instant' }); }, ms); /* 新打开的那天从顶上看（退回时恢复的是原来那天的位置） */ }, 80);
    const t = setTimeout(done, 3000);
    stopClose.current = () => { done(); timers.forEach(clearTimeout); };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('popstate', onPop);
    history.back();
  };
  // 微信里只能长按存图，长按认的是 data: 的图，blob: 的存不下来
  const [data, setData] = useState('');
  useEffect(() => {
    setData('');
    if (!shot || !inChat()) return;
    const r = new FileReader();
    r.onload = () => setData(String(r.result));
    r.readAsDataURL(shot.file);
    return () => { r.onload = null; };
  }, [shot]);
  const canShare = !!shot && typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [shot.file] });
  const deliver = async () => {
    if (!shot) return;
    const r = await deliverPng(shot.file);
    if (r === 'shared') return close();
    // u2：浏览器拦下下载时页面查不到，不说「已保存」，只说交给了浏览器、没看到怎么办；预览留着好长按或右键存
    const press = window.matchMedia?.('(pointer: coarse)').matches ? '长按' : '右键点'; // 手机说手机的，电脑说电脑的（N13-7）
    if (r === 'saved') setMsg(`图片已存到「下载」里；没找到的话，${press}上面的图片保存`);
    if (r === 'fail') setMsg(`没能保存：请${press}上面的图片存下来`);
  };
  // 第十轮 p38-6：今日图另有 3:4 短版，发小红书、朋友圈不被裁
  const more = shot && (shot.long ?? shortOf.get(shot.file));
  const swap = () => {
    if (shot && more) setShot({ file: more, url: URL.createObjectURL(more), long: shot.long ? undefined : shot.file });
  };
  const redraw = shot && redrawOf.get(shot.file);
  const next = shot && nextOf.get(shot.long ?? shot.file);
  const flipQr = async () => {
    if (!shot || !redraw) return;
    setNoQr(!noQr());
    const [a, b] = await Promise.all([redraw(), more ? redrawOf.get(more)?.() ?? more : undefined]);
    if (!a) return setMsg('没能重画，请再点一次');
    if (b && !shot.long) shortOf.set(a, b);
    if (next) nextOf.set((shot.long && b) || a, next);
    setShot({ file: a, url: URL.createObjectURL(a), long: shot.long && (b ?? undefined) });
  };
  // 天天发的，不想每天开头都一样：换成当天别的一句（N13g-3）；看着短版就还给短版
  const another = async () => {
    const f = await next!().catch(() => null), short = f && shortOf.get(f);
    if (!f) return setMsg('没能重画，请再点一次');
    const file = (shot!.long && short) || f;
    setShot({ file, url: URL.createObjectURL(file), long: file === f ? undefined : f });
  };
  if (!shot) return null;
  return (
    <div className="share-preview" role="dialog" aria-modal="true" aria-label="分享图片预览" tabIndex={-1} ref={dlg} onKeyDown={e => {
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab') return;
      const buttons = e.currentTarget.querySelectorAll('button');
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (e.target === e.currentTarget || e.target === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="share-preview-box">
        <img src={data || shot.url} alt="要分享的图片" />
        <p className="share-preview-tip" role="status">{msg ? tidy(msg) : tidyUser(canShare || !inChat() ? tipOf.get(shot.file) ?? '手机上长按图片也能存。' : `${tipOf.get(shot.file) ?? ''}长按图片，就能发给朋友、存进相册。`)}{next && <button type="button" className="dj-inline" onClick={another}>换一句</button>}{redraw && <button type="button" className="dj-inline" onClick={flipQr}>{noQr() ? '带上二维码' : '不带二维码'}</button>}</p>
        <div className="share-preview-btns">
          {(canShare || !inChat()) && <button type="button" onClick={deliver}>{canShare ? '分享' : '保存图片'}</button>}
          {more && <button type="button" className="is-plain" onClick={swap}>{shot.long ? '换长图' : '换短版'}</button>}
          <button type="button" className="is-plain" onClick={close}>关闭</button>
        </div>
      </div>
    </div>
  );
}

/** disabled：要分享的内容还没取到（第五轮 M-18：断网时今日页没数据，按钮仍可按）。image：画好的 PNG 文件。 */
/** quick：日期卡里那个「分享 ›」，只有一个字样，点了直接出图（第十轮复测 p38-9：原来只是滚下去，还要再点一次）。 */
export function ShareButtons({ image, text, link, disabled, quick }: { quick?: string; image?: () => Promise<File | null>; text: () => string | Promise<string>; link?: () => Promise<string>; disabled?: boolean }) {
  // 同一句提示再次出现，也从这次操作重新计时。
  const [notice, setNotice] = useState<{ text: string } | null>(null);
  const flash = (text: string) => setNotice({ text });
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  // 画图要等字体，按钮先写「正在生成…」，免得以为没点上
  const [busy, setBusy] = useState(false);
  const onImage = async () => {
    setBusy(true);
    try {
      const file = await image!();
      if (!file) throw new Error('no-image');
      // 没有预览层时（单测）直接分享或下载；下载了不说「已保存」（u2）
      const r = await showPreview(file);
      if (r === 'saved') flash('图片已存到「下载」里');
      if (r === 'fail') flash('没能保存图片，请稍后再试');
    } catch {
      flash('没能生成图片，请稍后再试');
    } finally {
      setBusy(false);
    }
  };
  const [manual, setManual] = useState('');
  const copying = useRef(0);
  useEffect(() => {
    if (disabled) { setManual(''); setNotice(null); }
    return () => { copying.current++; };
  }, [disabled]);
  const copy = async (get: () => string | Promise<string>, ok: string) => {
    const id = ++copying.current;
    setManual('');
    setNotice(null);
    try {
      // 同一次点击只生成一次内容。Safari 要在用户手势内写入，不能先等待签名链接。
      const value = Promise.resolve(get());
      let clipboard: Clipboard | undefined;
      try { clipboard = navigator.clipboard; } catch { /* 受限页面仍允许手动复制 */ }
      if (typeof ClipboardItem !== 'undefined' && clipboard?.write) {
        const blob = value.then(t => new Blob([t], { type: 'text/plain' }));
        // 浏览器可能拒绝构造或写入，根本不读取传进去的 Promise。
        void blob.catch(() => {});
        try {
          await clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
          if (id === copying.current) flash(ok);
          return;
        } catch { /* 复用同一份内容尝试纯文本写入 */ }
      }
      const content = await value;
      if (id !== copying.current) return;
      try {
        if (!clipboard?.writeText) return setManual(content);
        await clipboard.writeText(content);
        if (id === copying.current) flash(ok);
      } catch {
        // 剪贴板被拒绝与网络无关。保留可手选的内容，不自动调起系统分享。
        if (id === copying.current) setManual(content);
      }
    } catch {
      if (id === copying.current) flash('没能复制，内容暂时没准备好，请稍后重试。');
    }
  };
  if (quick) return <><button type="button" className="leaf-fang" onClick={onImage} disabled={disabled || busy} aria-busy={busy}>{busy ? '正在生成…' : <span className="alm-nw">{quick}<span className="go" aria-hidden="true"> ›</span></span> /* 字大了「›」不单独落到下一行 */}</button>{notice && <small role="status">{tidy(notice.text)}</small>}</>;
  return (
    <div className="today-share">
      {image && <button type="button" onClick={onImage} disabled={disabled || busy} aria-busy={busy}>{busy ? '正在生成…' : '分享图片'}</button>}
      <button type="button" className={image ? 'is-plain' : ''} onClick={() => copy(text, '已复制，粘贴到聊天里就能发出去')} disabled={disabled}>复制文字</button>
      {link && <button type="button" className="is-plain" onClick={() => copy(link, '链接已复制，对方点开就是这一天')}>复制链接</button>}
      <p role="status" className={notice || manual ? '' : 'sr'}>{tidy(manual ? '没能复制，请点下方文字全选后手动复制。' : notice?.text)}</p>
      {manual && !disabled && (
        <div className="share-manual">
          <textarea readOnly rows={4} aria-label="手动复制内容" value={manual}
            onFocus={e => e.currentTarget.select()} onClick={e => e.currentTarget.select()} />
          <button type="button" className="is-plain" onClick={() => setManual('')}>收起文字</button>
        </div>
      )}
    </div>
  );
}
