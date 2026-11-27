/**
 * Public write-ups of the Designer experiment, and when it ran.
 *
 * The experiment ran in a fixed window (June 2026). Stating the window plainly
 * keeps a historical experiment from reading like an ongoing product pitch.
 */

export interface ExperimentWriteUp {
  /** Stable key for React lists. */
  id: string;
  /** Short label, e.g. "Part 1". */
  label: string;
  /** Published essay title on Substack. */
  title: string;
  /** Short editorial subtitle from the essay. */
  subtitle: string;
  /** Human-readable publication date. */
  publishedDate: string;
  /** Concrete summary of what the essay covers. */
  blurb: string;
  href: string;
}

/** When the experiment was run. Shown prominently so the work is not misdated. */
export const EXPERIMENT_PERIOD_LABEL = 'June 2026';

const SUBSTACK_QUERY = '?r=mxsut';

export const EXPERIMENT_WRITE_UPS: readonly ExperimentWriteUp[] = [
  {
    id: 'part-1',
    label: 'Part 1',
    title: 'What Designer is and how it works',
    subtitle: 'The Designer Experiment, Part 1',
    publishedDate: 'June 4, 2026',
    blurb:
      'Why UI generators leave the hardest design choices untouched, and how this experiment pushed AI upstream into problem framing, hypothesis spread, and prototyping.',
    href: `https://kcwolfy.substack.com/p/the-designer-experiment-part-1${SUBSTACK_QUERY}`,
  },
  {
    id: 'part-2',
    label: 'Part 2',
    title: "What worked, what didn't, and what's next",
    subtitle: 'The Designer Experiment, Part 2',
    publishedDate: 'June 17, 2026',
    blurb:
      'What held up in real runs, why building around a visual canvas slowed everything down, and why the next experiment goes headless.',
    href: `https://kcwolfy.substack.com/p/the-designer-experiment-part-two${SUBSTACK_QUERY}`,
  },
];
