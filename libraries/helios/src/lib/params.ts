/**
 * Parsing and formatting of strategy parameter values, and the value lists of a sweep.
 * Port of `src/params.rs`. The form shows every value as text; these functions convert
 * between that text and JSON values.
 *
 * Difference from Rust: JavaScript has one number type, so a float JSON value `1.0` shows as `1`.
 */
import type { JsonValue, ParamKind, ParamSpec } from '../domain';

/** Limit of values in one sweep axis. The limit protects the browser from a huge text. */
export const MAX_AXIS_VALUES = 1000;

/** Result type: a value or a message for the user. */
export type Result<T, E = string> = { ok: true; value: T } | { ok: false; error: E };
const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
const fail = <E>(error: E): Result<never, E> => ({ ok: false, error });

/** Returns the text that the form shows for a JSON value. */
export function valueToText(value: JsonValue | undefined): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'boolean' || typeof value === 'number') return String(value);
  return JSON.stringify(value);
}

/** Returns the default text of a parameter. */
export const defaultText = (spec: ParamSpec): string => valueToText(spec.default);

const INT = /^[+-]?\d+$/;
const FLOAT = /^[+-]?((\d+\.?\d*|\.\d+)([eE][+-]?\d+)?|inf|infinity|nan)$/i;
/** Rust `str::parse::<f64>()`: returns `undefined` when the text is not a float. */
const parseF64 = (text: string): number | undefined => {
  if (!FLOAT.test(text)) return undefined;
  const t = text.toLowerCase().replace(/^\+/, '');
  if (t.endsWith('nan')) return NaN;
  if (t.endsWith('inf') || t.endsWith('infinity')) return t.startsWith('-') ? -Infinity : Infinity;
  return Number(text);
};

function floatValue(n: number): Result<JsonValue> {
  return Number.isFinite(n) ? ok(n) : fail('The number is not finite.');
}

/** Parses form text into a JSON value of the given kind. Empty text gives `undefined`: the caller omits the parameter. */
export function parseValue(kind: ParamKind, text: string): Result<JsonValue | undefined> {
  const t = text.trim();
  if (t === '') return ok(undefined);
  switch (kind) {
    case 'int':
      return INT.test(t) ? ok(Number(t)) : fail(`"${t}" is not a whole number.`);
    case 'float': {
      const n = parseF64(t);
      return n === undefined ? fail(`"${t}" is not a number.`) : floatValue(n);
    }
    case 'bool':
      if (t === 'true') return ok(true);
      if (t === 'false') return ok(false);
      return fail('Use true or false.');
    case 'decimal':
      return parseF64(t) === undefined ? fail(`"${t}" is not a decimal number.`) : ok(t);
    case 'str':
    case 'instrument_id':
    case 'bar_type':
      return ok(t);
    case 'json':
      try {
        return ok(JSON.parse(t) as JsonValue);
      } catch (error) {
        return fail(`Invalid JSON: ${(error as Error).message}`);
      }
  }
}

/** Returns `true` when a sweep can vary a parameter of this kind with a list of values. */
export const isSweepable = (kind: ParamKind): boolean =>
  kind === 'int' || kind === 'float' || kind === 'decimal' || kind === 'bool' || kind === 'str';

/** Counts the decimals in a number text such as `0.25`. */
const decimalsOf = (text: string): number => {
  const dot = text.indexOf('.');
  return dot < 0 ? 0 : text.length - dot - 1;
};

function rangeValues(kind: ParamKind, text: string): Result<JsonValue[]> {
  const parts = text.split('..').map((p) => p.trim());
  if (parts.length !== 3) return fail('Write a range as start..end..step.');
  const nums: number[] = [];
  for (const part of parts) {
    const n = parseF64(part);
    if (n === undefined) return fail(`"${part}" is not a number.`);
    nums.push(n);
  }
  const [start, end, step] = nums;
  if (step <= 0 || !Number.isFinite(step)) return fail('The step must be greater than zero.');
  if (end < start) return fail('The end must not be below the start.');
  const count = Math.floor((end - start) / step + 1e-9) + 1;
  if (count > MAX_AXIS_VALUES) return fail(`The range has ${count} values; the limit is ${MAX_AXIS_VALUES}.`);
  const decimals = Math.max(decimalsOf(parts[0]), decimalsOf(parts[2]), decimalsOf(parts[1]));
  const values: JsonValue[] = [];
  for (let index = 0; index < count; index++) {
    const n = start + step * index;
    if (kind === 'int') values.push(Math.round(n));
    else if (kind === 'decimal') values.push(n.toFixed(decimals));
    else {
      // Round away binary noise such as 0.30000000000000004.
      const factor = 10 ** decimals;
      const v = floatValue(Math.round(n * factor) / factor);
      if (!v.ok) return v;
      values.push(v.value);
    }
  }
  return ok(values);
}

/**
 * Parses the value list of one sweep axis: a comma separated list (`5, 10, 15`) or a range
 * (`5..20..5`). A range includes the end value when the step reaches it.
 */
export function parseAxis(kind: ParamKind, text: string): Result<JsonValue[]> {
  const t = text.trim();
  if (t === '') return fail('Write at least one value.');
  if (t.includes('..')) {
    if (kind !== 'int' && kind !== 'float' && kind !== 'decimal') return fail('A range works only for numbers.');
    return rangeValues(kind, t);
  }
  const values: JsonValue[] = [];
  for (const item of t.split(',')) {
    const r = parseValue(kind, item);
    if (!r.ok) return r;
    if (r.value === undefined) return fail('A value in the list is empty.');
    values.push(r.value);
  }
  if (values.length > MAX_AXIS_VALUES) return fail(`The list has more than ${MAX_AXIS_VALUES} values.`);
  return ok(values);
}

/**
 * Builds the parameter map of a run from the form texts (one text per spec, in order).
 * An auto-filled spec gets the instrument id or the bar type. An empty optional value is
 * omitted, so the service uses the default. On failure: `[specIndex, message][]`.
 */
export function collect(
  specs: readonly ParamSpec[],
  texts: readonly string[],
  instrumentId: string,
  barType: string,
): Result<Record<string, JsonValue>, [number, string][]> {
  const params: Record<string, JsonValue> = {};
  const errors: [number, string][] = [];
  specs.forEach((spec, index) => {
    if (spec.auto_filled) {
      params[spec.name] = spec.kind === 'bar_type' ? barType : instrumentId;
      return;
    }
    const r = parseValue(spec.kind, texts[index] ?? '');
    if (!r.ok) errors.push([index, r.error]);
    else if (r.value !== undefined) params[spec.name] = r.value;
    else if (spec.required && spec.default === null) errors.push([index, 'Enter a value.']);
  });
  return errors.length === 0 ? ok(params) : fail(errors);
}

/** Returns the number of runs of a grid. An empty grid has 0 runs. The count saturates at `Number.MAX_SAFE_INTEGER`. */
export function gridSize(axisLengths: readonly number[]): number {
  if (axisLengths.length === 0) return 0;
  return axisLengths.reduce((total, len) => Math.min(total * len, Number.MAX_SAFE_INTEGER), 1);
}
