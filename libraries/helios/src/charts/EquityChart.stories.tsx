import { createEffect, createSignal, For, Show, type JSX } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { Button } from '../components/Button';
import { Checkbox, Segmented } from '../components/Fields';
import { Panel } from '../components/Panel';
import * as fmt from '../lib/fmt';
import { chartFrame } from '../storybook/chartFrame';
import { goldRun } from '../storybook/market';
import { withHosts } from '../storybook/withHosts';
import { ariaLabel, EquitySeries, EquityView, readoutTexts, type Unit } from './equity';
import { EquityChart } from './EquityChart';

const RUN = goldRun();
const DATA = EquitySeries.fromRows(RUN.equity);
const LOG_OK = DATA.equity.every((v) => v > 0);

/** The readout of the app card: date, equity and drawdown under the crosshair (the last point when the pointer is away). */
function Readout(props: { data: EquitySeries; unit: Unit; index: number | undefined }) {
  return (
    <Show when={readoutTexts(props.data, props.unit, props.index)}>
      {(texts) => (
        <span class="flex gap-4 whitespace-nowrap text-xs text-text-1" data-readout="equity">
          <span>{texts()[0]}</span>
          <span>
            Equity <b class="font-medium text-text-0">{texts()[1]}</b>
          </span>
          <span>
            Drawdown <b class="font-medium text-text-0">{texts()[2]}</b>
          </span>
        </span>
      )}
    </Show>
  );
}

interface DemoProps {
  /** The large chart: five marks, a taller equity pane, the zoom to a selected drawdown. */
  full: boolean;
  unit: Unit;
  log: boolean;
  /** Draw the buy and hold line (forces the unit percent). */
  bench: boolean;
  /** Mark the worst drawdowns (the large chart can turn them off). */
  marks: boolean;
  /** Place in the list of worst drawdowns to zoom to (large chart). -1 for none. */
  selected: number;
}

/** One chart in the card of the app, with the readout in the title bar. */
function Demo(props: DemoProps) {
  const view = new EquityView();
  // The controls of the story drive the shared view.
  createEffect(() => {
    view.setUnit(props.unit);
    view.setLog(props.log);
    view.setBench(props.bench);
    view.setMarks(props.marks);
    view.setSelected(props.selected >= 0 ? props.selected : undefined);
  });
  const [readout, setReadout] = createSignal<number>();
  return (
    <Panel
      title="Equity and drawdown"
      class="h-full"
      padded={false}
      bodyClass="relative"
      actions={<Readout data={DATA} unit={view.unit()} index={readout()} />}
    >
      <EquityChart data={DATA} episodes={RUN.worst} bench={RUN.bench} view={view} logOk={LOG_OK} onReadout={setReadout} full={props.full} label={ariaLabel(DATA, RUN.currency)} />
    </Panel>
  );
}

const meta = {
  title: 'Helios/Charts/EquityChart',
  component: Demo,
  tags: ['autodocs'],
  decorators: [chartFrame(420), withHosts],
  parameters: {
    layout: 'padded',
    // The demo drives a shared `EquityView`: only its settings are controls.
    controls: { include: ['full', 'unit', 'log', 'bench', 'marks', 'selected'] },
    docs: {
      description: {
        component:
          'Equity curve (baseline fill around the start value) and drawdown in two panes with one time axis and one crosshair. ' +
          'The worst drawdowns get a ranked circle at the trough and a bracket from the peak to the recovery. ' +
          'An `EquityView` holds the unit, scale, buy-and-hold, marks and selection, so several charts of a run stay in step; `onReadout` reports the index under the crosshair. ' +
          'The chart takes the focus (`role="img"`, named by `label`): Left/Right pan, +/- zoom, 0 fits. ' +
          'Data: the seeded XAUUSD momentum backtest (3 334 hourly equity rows, 100 000 USD start).',
      },
    },
  },
  args: { full: false, unit: 'currency', log: false, bench: false, marks: true, selected: -1 },
  argTypes: {
    unit: { control: { type: 'inline-radio' }, options: ['currency', 'percent'] },
    full: { control: 'boolean' },
    log: { control: 'boolean' },
    bench: { control: 'boolean' },
    marks: { control: 'boolean' },
    selected: { control: { type: 'number', min: -1, max: 4, step: 1 } },
  },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'The small chart of the run overview: three ranked drawdowns and the readout in the title bar.' } } },
};

export const LogScale: Story = {
  parameters: { docs: { description: { story: 'A logarithmic price scale (the equity stays above zero).' } } },
  args: { log: true },
};

export const Drawdowns: Story = {
  parameters: { docs: { description: { story: 'The large chart zoomed to the deepest drawdown, with 20 days of margin; the band shows the selection.' } } },
  args: { full: true, selected: 0 },
};

export const BuyAndHold: Story = {
  parameters: { docs: { description: { story: 'The buy and hold line of the instrument, in percent (it forces the unit percent and a linear scale).' } } },
  args: { full: true, unit: 'percent', bench: true },
};

export const Full: Story = {
  parameters: { docs: { description: { story: 'The large panel of the tab Equity and risk, with its controls, like the app.' } } },
  render: () => {
    const view = new EquityView();
    const [readout, setReadout] = createSignal<number>();
    const unitKey = () => (view.unit() === 'currency' ? 'ccy' : 'pct');
    const pickUnit = (key: string) => {
      if (key === 'ccy') {
        if (view.bench()) return;
        view.setUnit('currency');
      } else {
        view.setUnit('percent');
        view.setLog(false);
      }
    };
    const setBench = (on: boolean) => {
      view.setBench(on);
      // Buy and hold is a percent line: it turns the unit to percent and the scale to linear.
      if (on) {
        view.setUnit('percent');
        view.setLog(false);
      }
    };
    const actions: JSX.Element = (
      <>
        <Segmented label="Unit" value={unitKey()} onChange={pickUnit} options={[['ccy', RUN.currency], ['pct', '%']]} />
        <Segmented label="Scale" value={view.log() ? 'log' : 'linear'} onChange={(k) => view.setLog(k === 'log' && view.unit() === 'currency')} options={[['linear', 'Linear'], ['log', 'Log']]} />
        <span data-tip="The change of the close price since the first bar, with no fees and no leverage.">
          <Checkbox checked={view.bench()} onChange={setBench} label="Buy and hold" />
        </span>
        <Checkbox checked={view.marks()} onChange={view.setMarks} label="Worst 5" />
        <Readout data={DATA} unit={view.unit()} index={readout()} />
        <Button small variant="outline" title="Show the whole run" onClick={() => view.fitAll()}>
          Fit
        </Button>
      </>
    );
    return (
      <div class="flex flex-col gap-2 h-full">
        <Panel title="Equity and drawdown" class="flex-1" padded={false} bodyClass="relative" actions={actions}>
          <EquityChart data={DATA} episodes={RUN.worst} bench={RUN.bench} view={view} logOk={LOG_OK} onReadout={setReadout} full label={ariaLabel(DATA, RUN.currency)} />
          <Show when={view.bench()}>
            <span class="pointer-events-none absolute left-2 top-1.5 z-[3] rounded-xs bg-(--chart-bg) px-1 text-xs text-text-1">Buy and hold: no fees, no leverage</span>
          </Show>
        </Panel>
        <div class="flex flex-wrap items-center gap-2 text-xs text-text-1" role="group" aria-label="Worst drawdowns">
          <span>Worst drawdowns:</span>
          <For each={RUN.worst}>
            {(ep, i) => (
              <Button small variant={view.selected() === i() ? 'primary' : 'outline'} onClick={() => view.setSelected(i())}>
                {`#${i() + 1} ${fmt.pct(ep.depth, 2)}`}
              </Button>
            )}
          </For>
        </div>
      </div>
    );
  },
};

export const LinkedReadout: Story = {
  parameters: { docs: { description: { story: 'Two charts share one `EquityView` and one readout: a unit change in one shows in the other, and the crosshair of either drives the readout.' } } },
  render: () => {
    const view = new EquityView();
    const [readout, setReadout] = createSignal<number>();
    return (
      <div class="flex flex-col gap-2 h-full">
        <div class="flex items-center gap-3 text-xs text-text-1">
          <Segmented label="Unit" value={view.unit()} onChange={(k) => view.setUnit(k as Unit)} options={[['currency', RUN.currency], ['percent', '%']]} />
          <Readout data={DATA} unit={view.unit()} index={readout()} />
        </div>
        <div class="grid grid-cols-2 gap-2 flex-1 min-h-0">
          <Panel title="Overview" class="h-full" padded={false} bodyClass="relative">
            <EquityChart data={DATA} episodes={RUN.worst} bench={RUN.bench} view={view} logOk={LOG_OK} onReadout={setReadout} label={ariaLabel(DATA, RUN.currency)} />
          </Panel>
          <Panel title="Equity and risk" class="h-full" padded={false} bodyClass="relative">
            <EquityChart data={DATA} episodes={RUN.worst} bench={RUN.bench} view={view} logOk={LOG_OK} onReadout={setReadout} full label={ariaLabel(DATA, RUN.currency)} />
          </Panel>
        </div>
      </div>
    );
  },
};
