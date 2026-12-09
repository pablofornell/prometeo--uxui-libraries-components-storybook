/**
 * Parameter form generated from the `ParamSpec` list of a strategy. Port of `components/param_form.rs`.
 *
 * The kind of a parameter selects the input. A parameter that the service fills (`auto_filled`)
 * is not shown.
 */
import { createSignal, For, Show, type Accessor, type Setter } from 'solid-js';
import type { JsonValue, ParamKind, ParamSpec } from '../domain';
import * as params from '../lib/params';
import { Badge } from './Badge';
import { Field, TextArea, TextInput } from './Fields';
import { Select } from './Select';

/** State of one parameter input. */
export interface ParamItem {
  spec: ParamSpec;
  /** Text in the input. */
  text: Accessor<string>;
  setText: Setter<string>;
  /** Message of the last failed check. */
  error: Accessor<string | undefined>;
  setError: Setter<string | undefined>;
}

/** State of a whole parameter form. */
export interface ParamState {
  items: ParamItem[];
  /** Checks all inputs and builds the parameter map. Shows the error of each bad input; returns `undefined` then. */
  collect(instrumentId: string, barType: string): Record<string, JsonValue> | undefined;
}

/** Builds the state of a form (Rust: `ParamState::new`). A value in `initial` wins over the default. */
export function createParamState(specs: readonly ParamSpec[], initial: Record<string, JsonValue> = {}): ParamState {
  const items: ParamItem[] = specs.map((spec) => {
    const [text, setText] = createSignal(
      spec.name in initial ? params.valueToText(initial[spec.name]) : params.defaultText(spec),
    );
    const [error, setError] = createSignal<string | undefined>(undefined);
    return { spec, text, setText, error, setError };
  });
  return {
    items,
    collect(instrumentId, barType) {
      items.forEach((i) => i.setError(undefined));
      const result = params.collect(
        items.map((i) => i.spec),
        items.map((i) => i.text()),
        instrumentId,
        barType,
      );
      if (result.ok) return result.value;
      for (const [index, message] of result.error) items[index].setError(message);
      return undefined;
    },
  };
}

/** Short name of a parameter kind. */
export function kindLabel(kind: ParamKind): string {
  switch (kind) {
    case 'instrument_id':
      return 'instrument';
    case 'bar_type':
      return 'bar type';
    default:
      return kind;
  }
}

const BOOL_OPTIONS: [string, string][] = [
  ['', '(default)'],
  ['true', 'true'],
  ['false', 'false'],
];

/** One input for one parameter. */
export function ParamInput(props: { item: ParamItem }) {
  const item = props.item;
  const spec = item.spec;
  const placeholder = spec.required && spec.default === null ? 'required' : params.defaultText(spec);
  const input = () => {
    switch (spec.kind) {
      case 'bool':
        return <Select value={item.text()} onChange={item.setText} options={BOOL_OPTIONS} />;
      case 'json':
        return <TextArea value={item.text()} onChange={item.setText} rows={3} placeholder={placeholder} />;
      case 'int':
      case 'float':
      case 'decimal':
        return <TextInput value={item.text()} onChange={item.setText} placeholder={placeholder} mono />;
      default:
        return <TextInput value={item.text()} onChange={item.setText} placeholder={placeholder} />;
    }
  };
  return (
    <Field label={spec.name} hint={spec.description ?? ''} required={spec.required} error={item.error()}>
      {input()}
    </Field>
  );
}

/** The form: one input for each visible parameter. */
export function ParamForm(props: { state: ParamState }) {
  const visible = () => props.state.items.filter((i) => !i.spec.auto_filled);
  const auto = () =>
    props.state.items.filter((i) => i.spec.auto_filled).map((i) => `${i.spec.name} (${kindLabel(i.spec.kind)})`);
  return (
    <div class="flex flex-col gap-3">
      <Show when={auto().length > 0}>
        <p class="flex flex-wrap items-center gap-1.5 text-text-1 text-xs">
          Filled from the run configuration:
          <For each={auto()}>{(name) => <Badge tone="neutral">{name}</Badge>}</For>
        </p>
      </Show>
      <div class="grid gap-x-4 gap-y-3 grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
        <For each={visible()}>{(item) => <ParamInput item={item} />}</For>
      </div>
    </div>
  );
}
