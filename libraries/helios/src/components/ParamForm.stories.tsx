import { createSignal, Show } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import type { JsonValue, ParamSpec } from '../domain';
import { withHosts } from '../storybook/withHosts';
import { Button } from './Button';
import { createParamState, ParamForm } from './ParamForm';

/** The config class of Nautilus' `EMACrossBracket` example, as the sidecar reports it. */
const EMA_CROSS_BRACKET: ParamSpec[] = [
  { name: 'instrument_id', kind: 'instrument_id', default: null, required: true, description: null, auto_filled: true },
  { name: 'bar_type', kind: 'bar_type', default: null, required: true, description: null, auto_filled: true },
  { name: 'trade_size', kind: 'decimal', default: null, required: true, description: 'Position size per trade, in units of the instrument.', auto_filled: false },
  { name: 'fast_ema_period', kind: 'int', default: 10, required: false, description: 'Bars of the fast EMA.', auto_filled: false },
  { name: 'slow_ema_period', kind: 'int', default: 20, required: false, description: 'Bars of the slow EMA.', auto_filled: false },
  { name: 'atr_period', kind: 'int', default: 20, required: false, description: 'Bars of the ATR used for the bracket.', auto_filled: false },
  { name: 'bracket_distance_atr', kind: 'float', default: 3.0, required: false, description: 'Stop and target distance, in ATRs.', auto_filled: false },
  { name: 'close_positions_on_stop', kind: 'bool', default: true, required: false, description: 'Flatten when the strategy stops.', auto_filled: false },
  { name: 'order_id_tag', kind: 'str', default: '001', required: false, description: null, auto_filled: false },
  { name: 'external_order_claims', kind: 'json', default: null, required: false, description: 'List of instrument ids whose external orders the strategy claims.', auto_filled: false },
];

function Demo(props: { specs: ParamSpec[]; initial?: Record<string, JsonValue> }) {
  const state = createParamState(props.specs, props.initial);
  const [result, setResult] = createSignal<string>();
  return (
    <div class="flex flex-col gap-4 w-[720px]">
      <ParamForm state={state} />
      <div class="flex items-center gap-3">
        <Button
          variant="primary"
          icon="check"
          onClick={() => {
            const map = state.collect('XAUUSD.SIM', 'XAUUSD.SIM-1-MINUTE-LAST-EXTERNAL');
            setResult(map ? JSON.stringify(map) : 'Fix the marked fields.');
          }}
        >
          Check parameters
        </Button>
        <Show when={result()}>
          <code class="text-2xs text-text-1 break-all">{result()}</code>
        </Show>
      </div>
    </div>
  );
}

const meta = {
  title: 'Helios/Forms/ParamForm',
  component: Demo,
  tags: ['autodocs'],
  decorators: [withHosts],
  parameters: {
    layout: 'padded',
    controls: { include: ['specs', 'initial'] },
    docs: {
      description: {
        component:
          'The generated form for the config class of a Nautilus strategy: one input per `ParamSpec`, in a grid of 220 px columns or wider. Decimals, ints and floats get a mono text input, ' +
          'bools a select, strings a text input and JSON a text area; required fields carry a star and descriptions become hints. ' +
          'Auto-filled parameters (instrument, bar type) are listed as badges instead of inputs. State lives in `createParamState(specs, initial)`; ' +
          '`state.collect(instrument, barType)` returns the typed map, or marks each bad field and returns nothing.',
      },
    },
  },
  args: { specs: EMA_CROSS_BRACKET },
  argTypes: {
    specs: { control: false, description: 'Parameter specs reported by the sidecar.' },
    initial: { control: 'object', description: 'Saved values; they win over the defaults.' },
  },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithInitialValues: Story = {
  parameters: { docs: { description: { story: 'The values of a saved run win over the defaults of the specs.' } } },
  args: { initial: { trade_size: '0.10', fast_ema_period: 8, slow_ema_period: 34, close_positions_on_stop: false } },
};

export const Error: Story = {
  parameters: { docs: { description: { story: 'Bad text in three fields; press "Check parameters" to run `collect` and mark them.' } } },
  args: { initial: { trade_size: 'abc', fast_ema_period: '2.5', external_order_claims: '[EURUSD' } as Record<string, JsonValue> },
};
