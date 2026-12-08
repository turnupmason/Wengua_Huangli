/**
 * 典籍检索的小件：繁简字表展开、白话→古书用词提示、分段笔记取篇名。
 */
import { termPattern, variantTable } from '../server/knowledge';
import { searchHints } from '../src/domain/dianji';
import { noteTitle } from '../src/domain/dianjiClean';

describe('繁简通查', () => {
  const v = variantTable(
    JSON.stringify({
      chars: {
        0: { z: '发', fan: '發', fan_all: [{ z: '發' }, { z: '髮' }] },
        1: { z: '开', fan: '開' },
        2: { z: '人', fan: '人' },
      },
    }),
  );
  it('一简多繁：简体查得到各个繁体，繁体也查得到简体', () => {
    expect(termPattern('发', v).test('理髮')).toBe(true);
    expect(termPattern('发', v).test('發財')).toBe(true);
    expect(termPattern('髮', v).test('发')).toBe(true);
    expect(termPattern('開人', v).test('开人')).toBe(true);
    expect(termPattern('开', v).test('关')).toBe(false);
  });
  it('没有异写的字不进表；正则符号照字面查', () => {
    expect(v.has('人')).toBe(false);
    expect(termPattern('a.b', v).test('axb')).toBe(false);
    expect(termPattern('[发]', v).test('[發]')).toBe(true);
  });
});

describe('白话提示', () => {
  it('开业→开市、开张；搬家→移徙、入宅；没有就空', () => {
    expect(searchHints('开业 吉日')).toEqual([{ word: '开业', alts: ['开市', '开张'] }]);
    expect(searchHints('搬家').map((h) => h.alts)).toEqual([['移徙', '入宅']]);
    expect(searchHints('结婚')[0].alts).toContain('嫁娶');
    expect(searchHints('装修')[0].alts).toEqual(['修造', '动土']);
    expect(searchHints('签约')[0].alts).toEqual(['立券交易']);
    expect(searchHints('涉害')).toEqual([]);
  });
});

describe('分段笔记的篇名', () => {
  it('跳过「正文」「目录」与接上篇的小标题，去编号、括注', () => {
    expect(noteTitle('## 正文\n### 〇、目录\n### 一、天道\n### 二、地道')).toBe('天道');
    expect(noteTitle('## 正文\n### 一、二十一 官杀（续）\n### 二、二十二 伤官')).toBe('二十二 伤官');
    expect(noteTitle('## 版本信息（据图照实）\n## 全书篇目表\n## 罗经层次总表（据目次）')).toBe('罗经层次总表');
    expect(noteTitle('### 二、§3「姓名要遵循五格数理规则」')).toBe('姓名要遵循五格数理规则');
    expect(noteTitle('## 正文\n只有正文')).toBe('');
  });
});
