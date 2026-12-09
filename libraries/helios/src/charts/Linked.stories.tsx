import { createSignal, Show } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { Panel } from '../components/Panel';
import { chartFrame } from '../storybook/chartFrame';
import { fakeService, goldRun } from '../storybook/market';
import { withHosts } from '../storybook/withHosts';
import { ariaLabel, EquitySeries, EquityView, readoutTexts } from './equity';
import { EquityChart } from './EquityChart';
import { PriceLink } from './link';
import { PriceChart } from './PriceChart';
import { MINUTE_NS, resample } from './resample';
import { RangeSync } from './sync';

const RUN = goldRun();
const DATA = EquitySeries.fromRows(RUN.equity);
const HOURS = resample(RUN.bars, 60 * MINUTE_NS);

/** The overview of a run in the app: the price chart above the equity card, linked; a second price chart follows the view. */
function Linked() {
  const link = new PriceLink();
  const sync = new RangeSync();
  const view = new EquityView();
  const [readout, setReadout] = createSignal<number>();
  const minutes = fakeService({ catalog: RUN.bars, markers: RUN.markers, rowMinutes: 15, limit: 20_000, latency: 200 });
  // A context chart: no fills, so that a short pane keeps its price scale.
  const hourly = fakeService({ catalog: HOURS, markers: [], barMinutes: 60, latency: 120 });
  const texts = () => readoutTexts(DATA, view.unit(), readout());
  return (
    <div class="grid h-full min-h-0 gap-2" style={{ 'grid-template-rows': '3fr 2fr 3fr' }}>
      <Panel title="Price · XAUUSD.SIM · run of 1m bars" class="min-h-0" padded={false} bodyClass="relative">
        <PriceChart runId="run-xau-1m" fetchData={minutes.fetchData} fetchWindow={minutes.fetchWindow} link={link} sync={sync} barLimit={20_000} />
      </Panel>
      <Panel title="Price · the same run as 1h bars (follows the view)" class="min-h-0" padded={false} bodyClass="relative">
        <PriceChart runId="run-xau-1h" fetchData={hourly.fetchData} fetchWindow={hourly.fetchWindow} sync={sync} />
      </Panel>
      <Panel
        title="Equity and drawdown"
        class="min-h-0"
        padded={false}
        bodyClass="relative"
        actions={
          <>
            <span class="flex items-center gap-4 text-xs text-text-1">
              <span class="inline-flex items-center gap-1.5">
                <i class="block h-0.5 w-3 bg-(--chart-crosshair)" />
                Worst 3 drawdowns
              </span>
              <span class="inline-flex items-center gap-1.5">
                <i class="block h-3 w-3 border-x border-accent-2 bg-glass-2" />
                Price chart view
              </span>
            </span>
            <Show when={texts()}>
              {(t) => (
                <span class="flex gap-4 whitespace-nowrap text-xs text-text-1" data-readout="equity">
                  <span>{t()[0]}</span>
                  <span>
                    Equity <b class="font-medium text-text-0">{t()[1]}</b>
                  </span>
                  <span>
                    Drawdown <b class="font-medium text-text-0">{t()[2]}</b>
                  </span>
                </span>
              )}
            </Show>
          </>
        }
      >
        <EquityChart data={DATA} episodes={RUN.worst} bench={RUN.bench} view={view} logOk onReadout={setReadout} link={link} label={ariaLabel(DATA, RUN.currency)} />
      </Panel>
    </div>
  );
}

const meta = {
  title: 'Helios/Charts/Linked',
  component: Linked,
  tags: ['autodocs'],
  decorators: [chartFrame(720), withHosts, (Story) => <div class="p-4"><Story /></div>],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '`PriceLink` connects the price chart and the equity chart: the equity chart draws the view of the price chart as a band, the crosshair follows the pointer in both, ' +
          'and a click on the equity curve shows that time in the price chart (it reads a new catalog window when its window does not hold the time). ' +
          '`RangeSync` makes the second price chart follow the time range of the chart that the user works with (the leader), whatever the timeframes.',
      },
    },
  },
} satisfies Meta<typeof Linked>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'The run overview of the app. Pan or zoom either price chart; hover or click the equity curve.' } } },
};
