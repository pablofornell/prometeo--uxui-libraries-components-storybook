/**
 * argTypes helpers for the Datum stories. Stories only: the library barrel does not export it.
 */
import type { InputType } from "storybook/internal/types";

/**
 * Props that are documented in the docs table but have no control: data arrays, accessors, refs and the component
 * props that a story drives through its own sample args. `category` groups them in the table.
 */
export function docOnly<K extends string>(keys: readonly K[], category?: string): Record<K, InputType> {
  return Object.fromEntries(keys.map((k) => [k, { control: false, ...(category ? { table: { category } } : {}) }])) as Record<K, InputType>;
}
