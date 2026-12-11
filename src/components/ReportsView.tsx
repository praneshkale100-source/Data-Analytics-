import React, { useMemo, useState } from 'react';
import { DatasetProfile, DatasetRecord } from '../types/dataset';
import { formatColLabel } from '../utils/datasetEngine';

interface ReportsViewProps {
  dataset: DatasetRecord;
  profile: DatasetProfile;
  onExportCsv: () => void;
  onNotify: (msg: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  dataset,
  profile,
  onExportCsv,
  onNotify,
}) => {
  const [includeQuality, setIncludeQuality] = useState(true);
  const [includeSchema, setIncludeSchema] = useState(true);
  const [includeCorrelations, setIncludeCorrelations] = useState(true);

  const markdownReport = useMemo(() => {
    const lines: string[] = [
      `# Executive Data Intelligence Report — ${dataset.name}`,
      `Generated: ${new Date().toISOString().slice(0, 10)} · Format: ${dataset.format}`,
      '',
      '## 1. Executive Summary',
      `- Total Records: ${profile.totalRows.toLocaleString()}`,
      `- Total Features: ${profile.totalColumns} (${profile.numericColumns} numeric, ${profile.categoricalColumns} categorical)`,
      `- Memory Footprint: ${profile.memoryMb} MB`,
      `- Overall Quality Score: ${profile.qualityScore}% (${profile.qualityStatus})`,
      '',
    ];

    if (includeQuality) {
      lines.push('## 2. Data Quality & Remediation Audit');
      lines.push(`- Missing Cells: ${profile.missingPct}% (${profile.missingCells.toLocaleString()} cells)`);
      lines.push(`- Duplicate Rows: ${profile.duplicatePct}% (${profile.duplicateRows.toLocaleString()} rows)`);
      lines.push(`- Validated Cells: ${profile.validCellsPct}%`);
      lines.push('');
    }

    if (includeSchema) {
      lines.push('## 3. Schema Dictionary');
      lines.push('| Column | Type | Missing % | Unique |');
      lines.push('| :--- | :--- | ---: | ---: |');
      for (const col of profile.columns) {
        lines.push(
          `| ${col.name} | ${col.type} | ${col.missingPct.toFixed(1)}% | ${col.uniqueCount.toLocaleString()} |`
        );
      }
      lines.push('');
    }

    if (includeCorrelations && profile.correlations.length > 0) {
      lines.push('## 4. Key Statistical Correlations');
      for (const corr of profile.correlations.slice(0, 6)) {
        lines.push(
          `- ${formatColLabel(corr.colA)} × ${formatColLabel(corr.colB)}: r = ${corr.r.toFixed(2)} (${corr.strength} ${corr.direction})`
        );
      }
      lines.push('');
    }

    return lines.join('\n');
  }, [dataset, profile, includeQuality, includeSchema, includeCorrelations]);

  const downloadBlob = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify(`Downloaded ${filename}`);
  };

  const baseName = dataset.name.replace(/\.[^.]+$/, '');

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
            Executive{' '}
            <span className="bg-gradient-to-r from-accent-cyan to-accent-purple bg-clip-text text-transparent">
              Reports &amp; Exports
            </span>
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-prose">
            Configure report sections and export structured audit artifacts in Markdown, JSON, CSV, or print-ready PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() =>
              downloadBlob(markdownReport, `${baseName}_report.md`, 'text/markdown;charset=utf-8')
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-container-highest transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              article
            </span>
            <span className="font-label text-label-lg">Export Markdown</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadBlob(
                JSON.stringify({ dataset: dataset.name, profile }, null, 2),
                `${baseName}_profile.json`,
                'application/json'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-container-highest transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              data_object
            </span>
            <span className="font-label text-label-lg">Export JSON</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-container-highest transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              table_view
            </span>
            <span className="font-label text-label-lg">Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-gradient-to-r from-primary to-secondary text-on-primary hover:opacity-95 transition-opacity shadow-lg shadow-primary/25 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              print
            </span>
            <span className="font-label text-label-lg">Print / Save PDF</span>
          </button>
        </div>
      </section>

      {/* Section Toggles */}
      <section className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-wrap items-center gap-6 no-print">
        <span className="font-title text-label-lg text-on-surface">Include Sections:</span>
        <label className="inline-flex items-center gap-2 text-body-md text-on-surface cursor-pointer">
          <input
            type="checkbox"
            checked={includeQuality}
            onChange={(e) => setIncludeQuality(e.target.checked)}
            className="accent-primary w-4 h-4"
          />
          <span>Data Quality Audit</span>
        </label>
        <label className="inline-flex items-center gap-2 text-body-md text-on-surface cursor-pointer">
          <input
            type="checkbox"
            checked={includeSchema}
            onChange={(e) => setIncludeSchema(e.target.checked)}
            className="accent-primary w-4 h-4"
          />
          <span>Schema Dictionary ({profile.totalColumns} columns)</span>
        </label>
        <label className="inline-flex items-center gap-2 text-body-md text-on-surface cursor-pointer">
          <input
            type="checkbox"
            checked={includeCorrelations}
            onChange={(e) => setIncludeCorrelations(e.target.checked)}
            className="accent-primary w-4 h-4"
          />
          <span>Statistical Correlations</span>
        </label>
      </section>

      {/* Live Report Document Preview */}
      <article className="bg-surface-container border border-outline-variant rounded-lg p-6 lg:p-8 flex flex-col gap-6">
        <header className="border-b border-outline-variant pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-label text-label-md text-accent-cyan uppercase tracking-wider">
              ApexData AI · Automated Intelligence Audit
            </p>
            <h2 className="font-headline text-headline-lg text-on-surface mt-1">
              {dataset.name}
            </h2>
          </div>
          <div className="text-left sm:text-right">
            <span className="font-mono text-mono-sm text-on-surface-variant block">
              Quality Score: <strong className="text-success">{profile.qualityScore}%</strong>
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              {profile.totalRows.toLocaleString()} records · {profile.memoryMb} MB
            </span>
          </div>
        </header>

        {includeQuality && (
          <section className="flex flex-col gap-3">
            <h3 className="font-headline text-headline-sm text-on-surface">
              Data Health &amp; Completeness
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant">
                <span className="text-body-sm text-on-surface-variant block">Valid Cells</span>
                <span className="font-headline text-headline-md text-success tabular-nums">
                  {profile.validCellsPct}%
                </span>
              </div>
              <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant">
                <span className="text-body-sm text-on-surface-variant block">Missing Cells</span>
                <span className="font-headline text-headline-md text-warning tabular-nums">
                  {profile.missingPct}%
                </span>
              </div>
              <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant">
                <span className="text-body-sm text-on-surface-variant block">Duplicate Rows</span>
                <span className="font-headline text-headline-md text-on-surface tabular-nums">
                  {profile.duplicatePct}%
                </span>
              </div>
            </div>
          </section>
        )}

        {includeSchema && (
          <section className="flex flex-col gap-3">
            <h3 className="font-headline text-headline-sm text-on-surface">
              Column Schema Dictionary
            </h3>
            <div className="bg-surface-container-low border border-outline-variant rounded-md overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-container">
                      <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant">Column</th>
                      <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant">Type</th>
                      <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant text-right">Missing</th>
                      <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant text-right">Unique</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {profile.columns.map((col) => (
                      <tr key={col.name}>
                        <td className="px-4 py-2 font-body text-body-md text-on-surface">{col.name}</td>
                        <td className="px-4 py-2 font-mono text-mono-sm text-accent-cyan">{col.type}</td>
                        <td className="px-4 py-2 font-mono text-mono-sm text-on-surface-variant tabular-nums text-right">
                          {col.missingPct.toFixed(1)}%
                        </td>
                        <td className="px-4 py-2 font-mono text-mono-sm text-on-surface tabular-nums text-right">
                          {col.uniqueCount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {includeCorrelations && profile.correlations.length > 0 && (
          <section className="flex flex-col gap-3">
            <h3 className="font-headline text-headline-sm text-on-surface">
              Key Feature Correlations
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {profile.correlations.slice(0, 6).map((c) => (
                <div
                  key={`${c.colA}-${c.colB}`}
                  className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant flex items-center justify-between"
                >
                  <span className="font-body text-body-md text-on-surface">
                    {formatColLabel(c.colA)} × {formatColLabel(c.colB)}
                  </span>
                  <span className="font-mono text-mono-sm text-accent-cyan tabular-nums">
                    r = {c.r.toFixed(2)} ({c.strength})
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
};
