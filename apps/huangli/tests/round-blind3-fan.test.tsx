// @vitest-environment jsdom
/** 盲审第三轮「台湾人开店、拜拜、繁体字」（t17m）改过的几处。资料虚构。 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';
import { ownNamesIn, setLang, toFanFor } from '../src/domain/fanti';
import { BirthPlace, birthTz } from '../src/ui/BirthInput';
import { shenNames } from '../src/ui/TodayExtras';
import { SHENDAN } from '../src/domain/shendanData';

afterEach(() => { cleanup(); setLang('jian', false); localStorage.clear(); vi.restoreAllMocks(); });

/** 台湾的字集（Big5）里没有的字，转成繁体以后就不该再出现。 */
const BIG5 = (() => {
  const d = new TextDecoder('big5'), out = new Set<string>();
  for (let a = 0x81; a <= 0xfe; a++) for (let b = 0x40; b <= 0xfe; b++) { const c = d.decode(new Uint8Array([a, b])); if ([...c].length === 1 && /\p{Script=Han}/u.test(c)) out.add(c); }
  return out;
})();
const left = (s: string) => [...s].filter((c) => /\p{Script=Han}/u.test(c) && !BIG5.has(c)).join('');

describe('繁体下不剩简体字（t17m-4）', () => {
  it('Big5 字集认得出简体字', () => {
    expect(BIG5.size).toBeGreaterThan(13_000);
    expect(left('开业、选日子')).toBe('开业选');
    expect(left('開業、選日子、廟裡')).toBe('');
  });

  it('定过「开工」「领证」以后，页面上别处的这几个字照转；自己写的店名、人家原样', () => {
    localStorage.setItem('huangli.picked.info.v1', JSON.stringify({ 'kaiye|2027-02-20': { n: '开工' }, 'jiaqu|2027-03-01': { n: '领证' }, 'zhuangxiu|2027-03-02': { n: '装修开工' }, 'kaiye|2027-03-03': { n: '叶记开业' }, 'banjia|2027-03-04': { n: '阿杰家搬家' } }));
    render(<><p id="a">开工已定2月20日（周六），看年后<b>开工</b>的日子，领证、装修开工、开工红包</p><p id="b" title="开工哪天好">叶记开业、阿杰家搬家</p></>);
    const own = (...n: string[]) => ownNamesIn(null, null, null, JSON.stringify(Object.fromEntries(n.map((x, i) => [i, { n: x }]))));
    expect(own('注册公司', '开公司', '公司搬家', '理发店开业', '回老家', '登记结婚')).toEqual([]);
    expect(own('叶氏贸易公司签约')).toEqual(['叶氏贸易公司']);
    setLang('fan', false);
    expect(document.querySelector('#a')!.textContent).toMatch(/^開工已定2月20日（週六），看年後開工的日子，.+、裝修開工、開工紅包$/);
    expect(document.querySelector('#b')!.getAttribute('title')).toBe('開工哪天好');
    expect(document.querySelector('#b')!.textContent).toBe('叶记開業、阿杰家搬家');
  });

  /**
   * 界面、判语里写的每个字都转得动。白名单都不是漏转的简体字：
   * 粤语、闽南话口语字；拆字、偏旁（起名）；书上的异体字和生僻字；繁简同形、台湾字集没收的（〇、麽 等）。
   */
  const OK = '辶嘞咗喺嫲嘢哋诶嘅揾攞啲啱枱嚟嗰脷瞓揸𣍐攑唞啉攰糍咔噔噼犟腚亖叒叕〇氵艹纟钅宀龥睺麽覩呪顬菓槩鿿瘮繮蟎夲癀炁爲竈厠眞饊仏屓𧕮幺珏瞤砛牀峯羣衞筓尅俢';
  it('源码里的字逐个转过，剩下的都在白名单里', () => {
    const walk = (p: string): string[] => (statSync(p).isDirectory() ? readdirSync(p).flatMap((x) => walk(`${p}/${x}`)) : /\.tsx?$/.test(p) && !/fanti|jianti/.test(p) ? [p] : []);
    const all = [...walk('src'), ...walk('server')].map((f) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')).join('');
    const tw = toFanFor('tw'), bad = [...new Set(all.match(/\p{Script=Han}/gu))].filter((c) => left(tw(c)) && !OK.includes(tw(c)) && !OK.includes(c));
    expect(bad).toEqual([]);
  });

  it('字间夹着不断行记号的词也照词转；台湾的说法统一', () => {
    const tw = toFanFor('tw');
    expect(tw([...'用密码登录'].join('\u2060')).replace(/\u2060/g, '')).toBe('用密碼登入');
    expect(tw('登\u2060录')).toBe('登\u2060入');
    expect(tw('招牌、桌椅、设备哪天能到')).toBe('招牌、桌椅、設備哪天能到');
    expect(tw('只存在这台设备上')).toBe('只存在這台裝置上');
    expect([tw('保存'), tw('填好点「保存」'), tw('签合同'), tw('发个消息'), tw('放到桌面'), tw('扫墓、上坟')]).toEqual(['儲存', '填好點「儲存」', '簽合約', '傳個訊息', '放到主畫面', '掃墓']);
    expect(tw('不适合同一天办')).toBe('不適合同一天辦');
    for (const s of ['天德三合同位', '與六合同位', '契合同心', '當合同心之侯', '上古合同於道', '與日共合同舍', '聚合同宿']) expect(tw(s), s).toBe(s); // 古书里「合」「同」是两个字，不是契约
    expect([tw('他登上坟顶'), tw('到合同宫')]).toEqual(['他登上墳頂', '到合同宮']);
    expect(toFanFor('hk')('签合同')).toBe('簽合同');
  });
});

it('搜「开工」和搜「开市」「年后开工」同一个答案；装修、动工、新店开张也找得到（t17m-1）', () => {
  const at = new Date('2027-02-08T09:00:00'), r = (q: string) => searchEvents(q, at);
  const kai = r('開工');
  expect(kai.none).toContain('初四到初八，照习俗的日子办就好');
  for (const q of ['开工', '開市', '年後開工', '店里开工', '开工大吉']) { expect(r(q).none, q).toBe(kai.none); expect(r(q).hits[0], q).toMatchObject({ id: 'kaiye', said: '年后开工' }); expect(r(q).more?.map((x) => x.href), q).toContain('#/pick?e=kaiye'); }
  expect(kai.hits.map((h) => h.id)).toEqual(['kaiye', 'zhuangxiu', 'dongtu']);
  expect(r('装修开工').hits[0].id).toBe('zhuangxiu');
  expect(r('开业').none).toBeUndefined();
}, 60_000);

describe('出生地默认当地（t17m-7）', () => {
  const at = (off: number, hol: string) => { vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(off); localStorage.setItem('huangli.holiday', JSON.stringify(hol)); };
  const value = () => (screen.getByRole('combobox', { name: /你的出生地/ }) as HTMLSelectElement).value;
  function Form({ t, z }: { t?: string; z?: string }) {
    const [f, set] = useState({ t, z });
    return <><input aria-label="时刻" value={f.t ?? ''} onChange={(e) => set({ t: e.target.value, z: birthTz(f.z, f.t) })} /><BirthPlace who="你" date="1979-08-01" time={f.t} tz={f.z} onTz={(v) => set({ ...f, z: v })} /></>;
  }
  it('台湾、港澳默认当地，填了时刻也还是当地，不多说换算', () => {
    at(-480, 'tw'); const { container } = render(<Form />);
    expect(value()).toBe('Asia/Taipei');
    fireEvent.change(screen.getByLabelText('时刻'), { target: { value: '08:30' } });
    expect(value()).toBe('Asia/Taipei');
    cleanup();
    at(-480, 'hk'); render(<Form />); expect(value()).toBe('Asia/Hong_Kong');
    expect(container.textContent).not.toContain('填上出生时刻');
  });
  it('以前存过时刻、没选出生地的不改；大陆照旧；在海外的照旧要选', () => {
    at(-480, 'tw'); render(<Form t="08:30" />); expect(value()).toBe(''); cleanup();
    at(-480, 'tw'); render(<Form z="" />); expect(value()).toBe(''); cleanup();
    at(-480, 'cn'); render(<Form />); expect(value()).toBe(''); cleanup();
    at(300, 'tw'); render(<Form />); expect(value()).toBe('?');
  });
});

it('农历三月廿三写得出妈祖（t17m-L6）', () => {
  expect(shenNames(SHENDAN, 3, 23)).toEqual(['天妃娘娘（妈祖）诞']);
});
