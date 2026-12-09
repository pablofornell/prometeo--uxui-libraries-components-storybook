/** Progress bar. Port of `components/progress.rs`. */

export interface ProgressBarProps {
  /** A ratio from 0 to 1. */
  fraction: number;
  /** Names what progresses, for a screen reader. */
  label?: string;
  class?: string;
  /** Classes for the color of the bar. The default is the green of the brand. */
  fill?: string;
}

/** A thin progress bar with the role `progressbar`. */
export function ProgressBar(props: ProgressBarProps) {
  const clamped = () => Math.min(Math.max(props.fraction, 0), 1);
  return (
    <div
      class={`h-1.5 w-full bg-accent-soft rounded-pill overflow-hidden ${props.class ?? ''}`}
      role="progressbar"
      aria-label={props.label || undefined}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={String(Math.round(clamped() * 100))}
    >
      <div class={`h-full ${props.fill || 'bg-brand-2'}`} style={{ width: `${(clamped() * 100).toFixed(1)}%` }} />
    </div>
  );
}
