/** Chart that overlays the equity curves of several runs. Port of `CompareChart` in `charts/compare.rs`. */
import { createEffect, onCleanup } from 'solid-js';
import { curvePoints, type Curve } from './compare';
import { Chart } from './lwc';
import { ChartTheme, percentFormat, watchTheme } from './theme';

export interface CompareChartProps {
  /** One line for each run, colored by its place in the list (`seriesVar(index)`). */
  curves: readonly Curve[];
  /** `true` to show the return in percent since the first point, so that runs of other sizes compare. */
  normalize: boolean;
}

/** Lines for several runs in one chart. A change of the curves, the unit or the theme builds the chart again. */
export function CompareChart(props: CompareChartProps) {
  const themeVersion = watchTheme();
  let host!: HTMLDivElement;
  let chart: Chart | undefined;

  createEffect(() => {
    const curves = props.curves;
    const normalize = props.normalize;
    themeVersion();
    // Drop the old chart. Then build the new chart.
    chart?.remove();
    chart = undefined;
    const theme = ChartTheme.read();
    const next = Chart.create(host, theme.chartOptions());
    if (!next) return;
    curves.forEach((curve, index) => {
      const options = { ...theme.lineOptions(index), title: curve.label, ...(normalize ? { priceFormat: percentFormat() } : {}) };
      next.addSeries('Line', options, 0).setData(curvePoints(curve, normalize));
    });
    next.fit();
    chart = next;
  });

  onCleanup(() => {
    chart?.remove();
    chart = undefined;
  });

  return (
    <div class="relative h-full w-full min-h-0">
      <div ref={host} class="absolute inset-0" />
    </div>
  );
}
