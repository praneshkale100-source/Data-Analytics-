import React, { useState } from 'react';
import { AppSettings, DatasetProfile, DatasetRecord } from '../types/dataset';

interface DataQualityViewProps {
  dataset: DatasetRecord;
  profile: DatasetProfile;
  settings: AppSettings;
  canReset: boolean;
  onImputeAll: () => void;
  onImputeColumn: (columnName: string) => void;
  onRemoveDuplicates: () => void;
  onDropColumn: (columnName: string) => void;
  onResetDataset: () => void;
  onExportCsv: () => void;
}

export const DataQualityView: React.FC<DataQualityViewProps> = ({
  dataset,
  profile,
  settings,
  canReset,
  onImputeAll,
  onImputeColumn,
  onRemoveDuplicates,
  onDropColumn,
  onResetDataset,
  onExportCsv,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'issues' | 'clean'>('all');

  const filteredColumns = profile.columns.filter((col) => {
    const matchesSearch = col.name.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (statusFilter === 'issues') return col.missingPct > 0 || col.outlierCount > 0;
    if (statusFilter === 'clean') return col.missingPct === 0 && col.outlierCount === 0;
    return true;
  });

  const issueColsCount = profile.columns.filter(
    (c) => c.missingPct > 0 || c.outlierCount > 0
  ).length;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
            Data Quality &amp;{' '}
            <span className="bg-gradient-to-r from-accent-cyan to-accent-purple bg-clip-text text-transparent">
              Remediation
            </span>
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-prose">
            Inspect column completeness, impute missing cells, deduplicate records, and export a production-ready dataset.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {canReset && (
            <button
              type="button"
              onClick={onResetDataset}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-container-highest transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                restart_alt
              </span>
              <span className="font-label text-label-lg">Reset Original</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-gradient-to-r from-primary to-secondary text-on-primary hover:opacity-95 transition-opacity shadow-lg shadow-primary/25 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              download
            </span>
            <span className="font-label text-label-lg">Export Cleaned CSV</span>
          </button>
        </div>
      </section>

      {/* Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <article className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-2">
          <span className="font-body text-body-sm text-on-surface-variant">Overall Quality Score</span>
          <div className="flex items-baseline justify-between">
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">
              {profile.qualityScore}%
            </span>
            <span
              className={`font-label text-label-md ${
                profile.qualityStatus === 'Good' ? 'text-success' : 'text-warning'
              }`}
            >
              {profile.qualityStatus}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden mt-1">
            <div
              className="h-full rounded-full bg-gradient-to-r from-success to-accent-cyan"
              style={{ width: `${profile.qualityScore}%` }}
            />
          </div>
        </article>

        <article className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-2">
          <span className="font-body text-body-sm text-on-surface-variant">Missing Cells</span>
          <div className="flex items-baseline justify-between">
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">
              {profile.missingPct}%
            </span>
            <span className="font-mono text-mono-sm text-warning tabular-nums">
              {profile.missingCells.toLocaleString()} cells
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            Strategy: {settings.defaultImputeNumeric} / {settings.defaultImputeCategorical}
          </p>
        </article>

        <article className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-2">
          <span className="font-body text-body-sm text-on-surface-variant">Duplicate Rows</span>
          <div className="flex items-baseline justify-between">
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">
              {profile.duplicateRows.toLocaleString()}
            </span>
            <span
              className={`font-mono text-mono-sm tabular-nums ${
                profile.duplicateRows === 0 ? 'text-success' : 'text-warning'
              }`}
            >
              {profile.duplicatePct}%
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            Exact full-row signature match
          </p>
        </article>

        <article className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-2">
          <span className="font-body text-body-sm text-on-surface-variant">Columns With Flags</span>
          <div className="flex items-baseline justify-between">
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">
              {issueColsCount}
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              of {profile.totalColumns} total
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            Outlier rule: {settings.outlierMethod === 'zscore_3' ? '3σ Z-Score' : settings.outlierMethod === 'iqr_3_0' ? '3.0× IQR' : '1.5× IQR'}
          </p>
        </article>
      </section>

      {/* Automated Remediation Pipeline Strip */}
      <section className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-sm text-on-surface">
            Automated Cleaning Pipeline
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Apply one-click transformations to {dataset.name} and immediately re-profile schema health.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onImputeAll}
            disabled={profile.missingCells === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              auto_fix_high
            </span>
            <span className="font-label text-label-lg">
              {profile.missingCells === 0 ? 'All Nulls Imputed' : 'Impute All Missing'}
            </span>
          </button>

          <button
            type="button"
            onClick={onRemoveDuplicates}
            disabled={profile.duplicateRows === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-container-highest transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              filter_list_off
            </span>
            <span className="font-label text-label-lg">
              {profile.duplicateRows === 0 ? 'No Duplicates' : 'Deduplicate Rows'}
            </span>
          </button>
        </div>
      </section>

      {/* Column Health Table */}
      <section className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 p-1 rounded-md bg-surface-container-low border border-outline-variant self-start">
            {(
              [
                { id: 'all', label: `All (${profile.columns.length})` },
                { id: 'issues', label: `Flagged (${issueColsCount})` },
                { id: 'clean', label: `Healthy (${profile.columns.length - issueColsCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-sm font-label text-label-md transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter columns..."
              aria-label="Filter columns"
              className="w-full pl-9 pr-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-accent-cyan"
            />
          </div>
        </div>

        <div className="bg-surface-container-low border border-outline-variant rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container">
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">Column</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">Type</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">Completeness</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant text-right">Missing</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant text-right">Outliers</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredColumns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center font-body text-body-md text-on-surface-variant">
                      No columns match the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredColumns.map((col) => {
                    const completeness = Math.max(0, 100 - col.missingPct);
                    return (
                      <tr
                        key={col.name}
                        className="hover:bg-surface-container-high/50 transition-colors"
                      >
                        <td className="px-4 py-3 font-body text-body-md text-on-surface">
                          {col.name}
                        </td>
                        <td
                          className={`px-4 py-3 font-mono text-mono-sm ${
                            col.isNumeric ? 'text-accent-cyan' : 'text-accent-purple'
                          }`}
                        >
                          {col.type}
                        </td>
                        <td className="px-4 py-3 min-w-[160px]">
                          <div className="flex items-center gap-2.5">
                            <div className="flex-1 h-2 rounded-full bg-surface-container-highest overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  completeness === 100
                                    ? 'bg-success'
                                    : completeness >= 95
                                      ? 'bg-accent-cyan'
                                      : 'bg-warning'
                                }`}
                                style={{ width: `${completeness}%` }}
                              />
                            </div>
                            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums w-12 text-right">
                              {completeness.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                        <td
                          className={`px-4 py-3 font-mono text-mono-sm tabular-nums text-right ${
                            col.missingPct === 0 ? 'text-success' : 'text-warning'
                          }`}
                        >
                          {col.missingPct.toFixed(1)}%
                        </td>
                        <td className="px-4 py-3 font-mono text-mono-sm text-on-surface-variant tabular-nums text-right">
                          {col.outlierCount.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            {col.missingPct > 0 && (
                              <button
                                type="button"
                                onClick={() => onImputeColumn(col.name)}
                                className="px-2.5 py-1 rounded-sm bg-primary/20 text-accent-cyan hover:bg-primary/30 font-label text-label-md cursor-pointer whitespace-nowrap"
                              >
                                Impute
                              </button>
                            )}
                            {profile.totalColumns > 2 && (
                              <button
                                type="button"
                                onClick={() => onDropColumn(col.name)}
                                className="px-2.5 py-1 rounded-sm bg-error-container/60 text-on-error-container hover:bg-error-container font-label text-label-md cursor-pointer whitespace-nowrap"
                              >
                                Drop
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
