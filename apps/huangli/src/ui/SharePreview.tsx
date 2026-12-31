/** 分享图预览窗里的内容：图、换个样子、换一句、带不带二维码、发或存。点了分享才取，连样式一起，不占首屏（ShareButtons.tsx SharePreview 是外壳）。 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { deliverPng, lookAt, looksOf, nextOf, noQr, putWords, redrawOf, saidOf, setLook, setNoQr, shortOf, tipOf, wordsOf, type Looks } from '../domain/shareDelivery';
import { PAD } from '../domain/products';
import { inChat } from '../services/platform';
import { scrollBehavior } from './motion';
import { tidy, tidyUser } from './tidy';
import './share-preview.css';

function Pic({ file, alt, hide }: { file: File | null; alt: string; hide?: boolean }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!file) return setUrl('');
    if (inChat()) { // 微信里只能长按存图，长按认的是 data: 的图，blob: 的存不下来
      const r = new FileReader();
      r.onload = () => setUrl(String(r.result));
      r.readAsDataURL(file);
      return () => { r.onload = null; };
    }
    const u = URL.createObjectURL(file), im = new Image();
    let on = true;
    const put = () => { if (on) setUrl(u); };
    im.src = u;
    if (im.decode) im.decode().then(put, put); else put(); // 画好了再换上，旧图先留着，弹层不缩一下又长高（盲审五 w46m-L2）
    return () => { on = false; URL.revokeObjectURL(u); };
  }, [file]);
  return url ? <img src={url} alt={alt} aria-hidden={hide || undefined} /> : <span className="share-pic-wait" />;
}

/** 一张图有几个样子：今日图三个；选日子的一短一长；推算、日课单只有一张。 */
const open = (src: File) => {
  const short = shortOf.get(src), one = short ?? src, again = redrawOf.get(one);
  const looks: Looks = looksOf.get(src) ?? { names: [''], draw: async () => (await again?.()) ?? null, ...(short && { long: async () => (await redrawOf.get(src)?.()) ?? null }) };
  const at = Math.min(looks.names.length - 1, looks.at ?? lookAt());
  return { looks, at, qr: !!again, pics: looks.names.map((_, i) => (i === at ? one : null)), long: short ? src : null };
};

export default function SharePreviewBox({ file, close }: { file: File; close: () => void }) {
  // 「换一句」换的是整份：话变了，几个样子都重画
  const [src, setSrc] = useState(file);
  const first = useMemo(() => open(file), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [looks, setLooks] = useState(first.looks);
  const [at, setAt] = useState(first.at);
  const [pics, setPics] = useState<(File | null)[]>(first.pics);
  const [long, setLong] = useState<File | null>(first.long);
  const [tall, setTall] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(''), [fresh, setNew] = useState('');
  const cur = tall ? long : pics[at];
  const many = looks.names.length > 1 && !tall;

  // 眼前这张先出；别的样子接着在后面画，翻过去就有
  useEffect(() => {
    const i = pics[at] ? pics.indexOf(null) : at;
    if (i < 0) return;
    let live = true;
    const t = setTimeout(() => void looks.draw(i).then((f) => { if (live && f) setPics((ps) => ps.map((p, k) => (k === i ? f : p))); }, () => {}), 30);
    return () => { live = false; clearTimeout(t); };
  }, [pics, looks, at]);

  // 左右翻：滑到哪张就是哪张；点名字的先算数，滚的时候路过的不算
  const strip = useRef<HTMLDivElement>(null);
  const aim = useRef(-1);
  const slide = (i: number, behavior: ScrollBehavior) => {
    const el = strip.current, it = el?.children[i] as HTMLElement | undefined;
    if (el && it) el.scrollTo?.({ left: it.offsetLeft - (el.clientWidth - it.offsetWidth) / 2, behavior });
  };
  useLayoutEffect(() => { if (many) slide(at, 'instant'); }, [many]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (i: number) => { setAt(i); setLook(i); setMsg(''); };
  const onScroll = () => {
    const el = strip.current!, mid = el.scrollLeft + el.clientWidth / 2;
    const i = [...el.children].reduce((m, c, k, all) => { const far = (x: Element) => Math.abs((x as HTMLElement).offsetLeft + (x as HTMLElement).offsetWidth / 2 - mid); return far(c) < far(all[m]) ? k : m; }, 0);
    if (aim.current >= 0) { if (i === aim.current) aim.current = -1; return; }
    if (i !== at) pick(i);
  };

  const canShare = !!cur && !!navigator.canShare?.({ files: [cur] }), hold = !canShare && inChat(); // 微信里点「存成图片」没反应，只能长按
  const deliver = async () => {
    if (!cur) return;
    const r = await deliverPng(cur);
    if (r === 'shared') return close();
    // u2：浏览器拦下下载时页面查不到，不说「已保存」，只说交给了浏览器、没看到怎么办；预览留着好长按或右键存
    const press = window.matchMedia?.('(pointer: coarse)').matches ? '长按' : '右键点'; // 手机说手机的，电脑说电脑的（N13-7）
    if (r === 'saved') setMsg(`图片已存到「下载」里；没找到的话，${press}上面的图片保存`);
    if (r === 'fail') setMsg(`没能保存：请${press}上面的图片存下来`);
  };
  /** 重画：先画好眼前这张再换上去，不闪空；别的标成没画，后面接着画。 */
  const redo = async (l: Looks, make?: () => Promise<File | null>) => {
    setBusy(true);
    const f = await (make ?? (() => (tall ? l.long!() : l.draw(at))))().catch(() => null);
    setBusy(false);
    if (!f) return setMsg('没能重画，请再点一次');
    setMsg('');
    setPics(l.names.map((_, i) => (!tall && i === at ? f : null)));
    setLong(tall ? f : null);
  };
  const words = wordsOf.get(file);
  const copy = () => putWords(words!).then((left) => setMsg(left ? '没能复制。关上这张图，到页面最下面再点「复制文字」' : '文字已复制'), () => setMsg('没能复制，请稍后再试'));
  const flipQr = () => { setNoQr(!noQr()); void redo(looks); };
  // 天天发的，不想每天开头都一样：换成当天别的一句（N13g-3）
  const next = nextOf.get(src);
  const another = () => redo(looks, async () => {
    const f = await next!.go();
    if (!f) return null;
    const l = open(f).looks;
    setSrc(f); setLooks(l); setTimeout(() => setMsg('换了一句')); setNew(saidOf.get(f) ?? '');
    return tall ? l.long!() : f;
  });
  // 第十轮 p38-6：短版发小红书、朋友圈不被裁；要全的换长图，点了才画
  const swap = async () => {
    setMsg(tall ? '已换成短版' : ''); // 读屏听得出换了（盲审五 w20m-3）
    if (tall || long) { if (!tall) setMsg('已换成长图'); return setTall(!tall); }
    setBusy(true);
    const f = await looks.long!().catch(() => null);
    setBusy(false);
    if (!f) return setMsg('没能画出来，请再点一次');
    setLong(f); setTall(true); setMsg('已换成长图');
  };
  return (
    <div className="share-preview-box">
      {many ? (
        <>
          <div className="share-strip" ref={strip} onScroll={onScroll} onPointerDown={() => { aim.current = -1; }}>
            {looks.names.map((n, i) => <Pic key={i} file={pics[i]} alt={[`要分享的图片，${n}`, pics[i] && saidOf.get(pics[i])].filter(Boolean).join('：')} hide={i !== at} />)}
          </div>
          <div className="share-looks" role="group" aria-label="换个样子">
            {looks.names.map((n, i) => <button key={i} type="button" aria-pressed={i === at} onClick={() => { aim.current = i; pick(i); slide(i, scrollBehavior()); }}>{n}</button>)}
          </div>
        </>
      ) : <div className={`share-one${tall ? ' is-tall' : ''}`}><Pic file={cur} alt={['要分享的图片', cur && saidOf.get(cur)].filter(Boolean).join('：')} /></div>}
      <p className="share-preview-tip" role="status"><span>{msg ? <>{tidy(`${msg.replace(/。$/, '')}。`)}{msg === '换了一句' && <span className="sr">{fresh}</span>}</> : tidyUser(hold ? `${tipOf.get(src) ?? ''}长按图片，就能发给朋友、存进相册。` : tipOf.get(src) ?? `${PAD ? '' : '手机上'}长按图片也能存。`)}</span>{next && <button type="button" className="dj-inline" disabled={busy} onClick={another}>{next.say}</button>}{first.qr && <button type="button" className="dj-inline" disabled={busy} onClick={flipQr}>{noQr() ? '带上二维码' : '不带二维码'}</button>}{words && <button type="button" className="dj-inline" onClick={() => void copy()}>复制文字</button>}</p>
      <div className="share-preview-btns">
        {!hold && <button type="button" onClick={deliver} disabled={!cur}>{canShare ? '分享' : '存成图片'}</button>}
        {looks.long && (tall || !at) /* 长图只有撕页一种，挑了大字的不给（盲审六 x58f-6） */ && <button type="button" className="is-plain" disabled={busy} onClick={swap}>{tall ? '换短版' : '换长图'}</button>}
        <button type="button" className="is-plain" onClick={close}>关闭</button>
      </div>
    </div>
  );
}
