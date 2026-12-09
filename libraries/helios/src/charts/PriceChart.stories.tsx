import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { chartFrame } from '../storybook/chartFrame';
import { backtest, fakeService, goldRun, type FakeServiceOptions } from '../storybook/market';
import { withHosts } from '../storybook/withHosts';
import { PriceChart } from './PriceChart';
import { MINUTE_NS, resample } from './resample';

interface DemoProps {
  /** Run id (a new id loads the data again). */
  runId: string;
  /** Store the rows merged into buckets of this many minutes (0: store the minute bars as they are). */
  rowMinutes: number;
  /** Chart bar limit of the settings: the size of one window read. */
  barLimit: number;
  /** Latency of the fake service in ms. */
  latency: number;
}

/** The 200 000-bar XAUUSD minute series behind a fake service. Merged rows make the chart read windows. */
function Demo(props: DemoProps & Partial<FakeServiceOptions>) {
  const run = goldRun();
  const service = fakeService({
    catalog: run.bars,
    markers: run.markers,
    rowMinutes: props.rowMinutes || undefined,
    limit: props.barLimit,
    latency: props.latency,
    windowError: props.windowError,
    dataError: props.dataError,
  });
  return <PriceChart runId={props.runId} fetchData={service.fetchData} fetchWindow={service.fetchWindow} barLimit={props.barLimit} />;
}

const meta = {
  title: 'Helios/Charts/PriceChart',
  component: Demo,
  tags: ['autodocs'],
  decorators: [chartFrame(420), withHosts],
  parameters: {
    layout: 'padded',
    controls: { include: ['runId', 'rowMinutes', 'barLimit', 'latency'] },
    docs: {
      description: {
        component:
          'Candles, volume and fill markers of one run (Lightweight Charts 5.2.1). The stories serve a seeded 200 000-bar XAUUSD minute series through fake `fetchData` / `fetchWindow` functions. ' +
          'A run with merged rows opens at the timeframe of the backtest and reads a window of the catalog around the last fill; `< Earlier` / `Later >` move the window. ' +
          'Drag or wheel-zoom the chart; the arrow keys pan, `+`/`-` zoom and `0` fits.',
      },
    },
  },
  args: { runId: 'run-xau-1m', rowMinutes: 15, barLimit: 20_000, latency: 180 },
  argTypes: {
    runId: { control: 'text' },
    rowMinutes: { control: { type: 'select' }, options: [0, 5, 15, 30, 60] },
    barLimit: { control: { type: 'number', min: 1_000, max: 50_000, step: 1_000 } },
    latency: { control: { type: 'number', min: 0, max: 3_000, step: 50 } },
  },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'A run of 200 000 one-minute bars that the sidecar stored as 15-minute rows: the chart opens at 15m and reads 1m windows from the catalog around the last fill.' } } },
};

const FIVE = resample(goldRun().bars.slice(0, 100_000), 5 * MINUTE_NS);

const FIVE_RUN = backtest(FIVE, { seed: 9, spacing: 24, gap: 2, hold: [6, 72], lookback: 48, equityEvery: 12 });

export const StoredBars: Story = {
  parameters: { docs: { description: { story: 'A run on 5-minute bars that stores every bar: no window, the timeframe bar resamples the rows in the browser.' } } },
  args: { runId: 'run-xau-5m' },
  render: () => {
    const service = fakeService({ catalog: FIVE, markers: FIVE_RUN.markers, barMinutes: 5, latency: 120 });
    return <PriceChart runId="run-xau-5m" fetchData={service.fetchData} fetchWindow={service.fetchWindow} />;
  },
};

const BUSY = backtest(resample(goldRun().bars, 15 * MINUTE_NS), { seed: 21, spacing: 1, gap: 1, hold: [1, 4], lookback: 16, equityEvery: 4 });

export const ManyFills: Story = {
  parameters: { docs: { description: { story: 'A busy run (7 668 fills): the chart draws no markers while more than 1 500 are in view, and says so. Zoom out (wheel) to see the hint, in again to see the markers.' } } },
  args: { runId: 'run-xau-busy' },
  render: () => {
    const service = fakeService({ catalog: BUSY.bars, markers: BUSY.markers, barMinutes: 15, latency: 120 });
    return <PriceChart runId="run-xau-busy" fetchData={service.fetchData} fetchWindow={service.fetchWindow} />;
  },
};

export const CatalogReadFails: Story = {
  parameters: { docs: { description: { story: 'The catalog read fails: the chart falls back to the stored 15m rows, turns the window timeframes off and offers Retry.' } } },
  args: { runId: 'run-xau-no-catalog' },
  render: (args) => <Demo {...args} windowError={{ code: 'catalog_not_found', message: 'No catalog at /data/catalog.' }} />,
};

export const Error: Story = {
  parameters: { docs: { description: { story: 'The run data cannot load: `fetchData` rejects with an `ApiError` and the chart shows `code: message`.' } } },
  args: { runId: 'run-xau-missing' },
  render: (args) => <Demo {...args} dataError={{ code: 'run_not_found', message: 'The run run-xau-missing has no artifact files.' }} />,
};
