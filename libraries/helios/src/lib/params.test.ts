// Port of the `#[cfg(test)]` cases of `src/params.rs`.
import { describe, expect, it } from 'vitest';
import type { JsonValue, ParamKind, ParamSpec } from '../domain';
import { collect, gridSize, parseAxis, parseValue, valueToText } from './params';

const val = (r: { ok: boolean; value?: unknown }) => (r.ok ? r.value : 'ERR');

const spec = (name: string, kind: ParamKind, required: boolean, auto: boolean, def: JsonValue | null): ParamSpec => ({
  name, kind, default: def, required, description: null, auto_filled: auto,
});

describe('params', () => {
  it('parses each kind', () => {
    expect(val(parseValue('int', ' 12 '))).toBe(12);
    expect(val(parseValue('float', '0.5'))).toBe(0.5);
    expect(val(parseValue('bool', 'true'))).toBe(true);
    expect(val(parseValue('decimal', '1.00'))).toBe('1.00');
    expect(val(parseValue('json', '{"a": 1}'))).toEqual({ a: 1 });
    expect(parseValue('str', '  ')).toEqual({ ok: true, value: undefined });
  });
  it('rejects bad text', () => {
    expect(parseValue('int', '1.5').ok).toBe(false);
    expect(parseValue('bool', 'yes').ok).toBe(false);
    expect(parseValue('decimal', 'abc').ok).toBe(false);
    expect(parseValue('json', '{').ok).toBe(false);
  });
  it('value text round trip', () => {
    expect(valueToText('1.00')).toBe('1.00');
    expect(valueToText(10)).toBe('10');
    expect(valueToText(null)).toBe('');
  });
  it('int range includes end', () => {
    expect(val(parseAxis('int', '5..20..5'))).toEqual([5, 10, 15, 20]);
  });
  it('float range has no binary noise', () => {
    const values = val(parseAxis('float', '0.1..0.5..0.1')) as number[];
    expect(values.length).toBe(5);
    expect(values[2]).toBe(0.3);
  });
  it('decimal range keeps decimals', () => {
    expect(val(parseAxis('decimal', '1.0..2.0..0.5'))).toEqual(['1.0', '1.5', '2.0']);
  });
  it('list form', () => {
    expect(val(parseAxis('int', '5, 10 ,15'))).toEqual([5, 10, 15]);
    expect(parseAxis('int', '5,,10').ok).toBe(false);
    expect(parseAxis('int', '').ok).toBe(false);
  });
  it('range errors', () => {
    expect(parseAxis('int', '5..1..1').ok).toBe(false);
    expect(parseAxis('int', '1..5..0').ok).toBe(false);
    expect(parseAxis('int', '1..5').ok).toBe(false);
    expect(parseAxis('str', 'a..b..c').ok).toBe(false);
    expect(parseAxis('int', '1..100000..1').ok).toBe(false);
  });
  it('collect fills auto and skips empty optional', () => {
    const specs = [
      spec('instrument_id', 'instrument_id', true, true, null),
      spec('bar_type', 'bar_type', true, true, null),
      spec('trade_size', 'decimal', true, false, null),
      spec('period', 'int', false, false, 10),
    ];
    const r = collect(specs, ['', '', '2.5', ''], 'X.SIM', 'X.SIM-1-MINUTE-LAST-EXTERNAL');
    if (!r.ok) throw new Error('expected ok');
    expect(r.value.instrument_id).toBe('X.SIM');
    expect(r.value.bar_type).toBe('X.SIM-1-MINUTE-LAST-EXTERNAL');
    expect(r.value.trade_size).toBe('2.5');
    expect('period' in r.value).toBe(false);
  });
  it('collect reports each bad value', () => {
    const specs = [spec('trade_size', 'decimal', true, false, null), spec('period', 'int', false, false, null)];
    const r = collect(specs, ['', 'x'], 'X', 'Y');
    if (r.ok) throw new Error('expected errors');
    expect(r.error.length).toBe(2);
    expect(r.error[0][0]).toBe(0);
    expect(r.error[1][0]).toBe(1);
  });
  it('grid size multiplies', () => {
    expect(gridSize([3, 4])).toBe(12);
    expect(gridSize([])).toBe(0);
    expect(gridSize([3, 0])).toBe(0);
    expect(gridSize([Number.MAX_SAFE_INTEGER, 2])).toBe(Number.MAX_SAFE_INTEGER);
  });
});
