import { type Signal, createEffect, createSignal, on } from "solid-js";

/**
 * Local state for a controlled component in a story: starts from an arg, follows the Controls panel when that arg
 * changes, and lets the component update it on user input (so a Checkbox or Select stays interactive).
 */
export function argSignal<T>(source: () => T): Signal<T> {
  const [value, setValue] = createSignal<T>(source());
  createEffect(
    on(source, (v) => {
      setValue(() => v);
    }, { defer: true }),
  );
  return [value, setValue];
}
