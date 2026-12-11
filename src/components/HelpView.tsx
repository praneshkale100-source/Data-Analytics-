import React from 'react';
import { DatasetRecord, NavView } from '../types/dataset';

interface HelpViewProps {
  datasets: DatasetRecord[];
  onSelectDataset: (id: string) => void;
  onNavigate: (view: NavView) => void;
}

export const HelpView: React.FC<HelpViewProps> = ({
  datasets,
  onSelectDataset,
  onNavigate,
}) => {
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-1.5">
        <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
          Help &amp;{' '}
          <span className="bg-gradient-to-r from-accent-cyan to-accent-purple bg-clip-text text-transparent">
            Documentation
          </span>
        </h1>
        <p className="font-body text-body-md text-on-surface-variant max-w-prose">
          Learn how ApexData AI profiles datasets, calculates quality scores, and trains in-browser predictive models.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <article className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-accent-cyan text-[22px]" aria-hidden="true">
              upload_file
            </span>
            <h2 className="font-headline text-headline-sm text-on-surface">
              Supported Dataset Formats
            </h2>
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            Upload comma-separated (`.csv`), tab-separated (`.tsv`), semicolon-delimited, or structured `.json` array files directly in the browser. Files are parsed locally in memory without leaving your device.
          </p>
        </article>

        <article className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-accent-purple text-[22px]" aria-hidden="true">
              verified_user
            </span>
            <h2 className="font-headline text-headline-sm text-on-surface">
              Quality Score Methodology
            </h2>
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            The overall Quality Score starts at 100% and applies weighted penalties for missing cells (1.8×), duplicate full-row signatures (1.4×), and statistical outliers flagged via IQR or Z-score thresholds.
          </p>
        </article>

        <article className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-3 md:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Quick-Switch Sample Datasets
            </h2>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              Instant Profiling
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {datasets
              .filter((d) => d.isPreset)
              .map((ds) => (
                <button
                  key={ds.id}
                  type="button"
                  onClick={() => {
                    onSelectDataset(ds.id);
                    onNavigate('overview');
                  }}
                  className="p-4 rounded-md bg-surface-container-low border border-outline-variant hover:border-accent-cyan text-left flex flex-col gap-1.5 transition-colors cursor-pointer"
                >
                  <span className="font-mono text-mono-sm text-accent-cyan">{ds.name}</span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {ds.headers.length} columns · Click to load &amp; profile
                  </span>
                </button>
              ))}
          </div>
        </article>
      </section>
    </div>
  );
};
