import React from 'react';
import { AppSettings, DatasetRecord, TimeframeRange } from '../types/dataset';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  datasets: DatasetRecord[];
  activeDatasetId: string;
  onSelectDataset: (id: string) => void;
  onDeleteDataset: (id: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  datasets,
  activeDatasetId,
  onSelectDataset,
  onDeleteDataset,
}) => {
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-1.5">
        <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
          Workspace{' '}
          <span className="bg-gradient-to-r from-accent-cyan to-accent-purple bg-clip-text text-transparent">
            Settings
          </span>
        </h1>
        <p className="font-body text-body-md text-on-surface-variant max-w-prose">
          Configure statistical profiling rules, default imputation methods, and manage loaded datasets.
        </p>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Profiling & Cleaning Preferences */}
        <div className="xl:col-span-6 bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-5">
          <header className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-accent-cyan text-[22px]" aria-hidden="true">
              tune
            </span>
            <h2 className="font-headline text-headline-sm text-on-surface">
              Profiling &amp; Imputation Rules
            </h2>
          </header>

          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface-variant">
                Outlier Detection Threshold
              </span>
              <select
                value={settings.outlierMethod}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    outlierMethod: e.target.value as AppSettings['outlierMethod'],
                  })
                }
                className="px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
              >
                <option value="iqr_1_5">1.5× Interquartile Range (Standard)</option>
                <option value="iqr_3_0">3.0× Interquartile Range (Extreme Only)</option>
                <option value="zscore_3">3σ Z-Score Standard Deviations</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface-variant">
                Default Numeric Imputation Strategy
              </span>
              <select
                value={settings.defaultImputeNumeric}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    defaultImputeNumeric: e.target.value as AppSettings['defaultImputeNumeric'],
                  })
                }
                className="px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
              >
                <option value="median">Median (Robust to Outliers)</option>
                <option value="mean">Arithmetic Mean</option>
                <option value="zero">Zero Fill (0)</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface-variant">
                Default Categorical Imputation Strategy
              </span>
              <select
                value={settings.defaultImputeCategorical}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    defaultImputeCategorical: e.target.value as AppSettings['defaultImputeCategorical'],
                  })
                }
                className="px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
              >
                <option value="mode">Most Frequent Category (Mode)</option>
                <option value="unknown">Explicit &quot;Unknown&quot; Label</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface-variant">
                  Default Timeframe
                </span>
                <select
                  value={settings.defaultRange}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      defaultRange: e.target.value as TimeframeRange,
                    })
                  }
                  className="px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
                >
                  <option value="7d">7 Days</option>
                  <option value="30d">30 Days</option>
                  <option value="90d">90 Days</option>
                  <option value="all">All Time</option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface-variant">
                  Decimal Precision
                </span>
                <select
                  value={settings.decimalPrecision}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      decimalPrecision: Number(e.target.value) as 1 | 2 | 3,
                    })
                  }
                  className="px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
                >
                  <option value={1}>1 decimal place</option>
                  <option value={2}>2 decimal places</option>
                  <option value={3}>3 decimal places</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        {/* Dataset Library */}
        <div className="xl:col-span-6 bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-accent-purple text-[22px]" aria-hidden="true">
                folder_data
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Dataset Library
              </h2>
            </div>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              {datasets.length} Loaded
            </span>
          </header>

          <div className="flex flex-col gap-3">
            {datasets.map((ds) => {
              const active = ds.id === activeDatasetId;
              return (
                <div
                  key={ds.id}
                  className={`p-4 rounded-md border flex items-center justify-between gap-3 ${
                    active
                      ? 'bg-surface-container-high border-primary'
                      : 'bg-surface-container-low border-outline-variant'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-mono text-mono-sm text-on-surface truncate">{ds.name}</p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {ds.format} · {ds.headers.length} columns ·{' '}
                      {ds.isPreset ? 'Sample Extract' : 'Uploaded File'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectDataset(ds.id)}
                      disabled={active}
                      className={`px-3 py-1.5 rounded-sm font-label text-label-md cursor-pointer ${
                        active
                          ? 'bg-success-container text-on-success-container cursor-default'
                          : 'bg-primary text-on-primary hover:bg-primary-container'
                      }`}
                    >
                      {active ? 'Active' : 'Load'}
                    </button>
                    {!ds.isPreset && (
                      <button
                        type="button"
                        onClick={() => onDeleteDataset(ds.id)}
                        className="p-1.5 rounded-sm text-on-surface-variant hover:text-error hover:bg-error-container/30 cursor-pointer"
                        aria-label={`Remove ${ds.name}`}
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
