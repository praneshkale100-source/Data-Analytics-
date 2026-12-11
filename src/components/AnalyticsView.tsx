import React, { useMemo, useState, useEffect } from 'react';
import { AppSettings, DatasetProfile, DatasetRecord } from '../types/dataset';
import { formatColLabel } from '../utils/datasetEngine';

interface AnalyticsViewProps {
  dataset: DatasetRecord;
  profile: DatasetProfile;
  settings: AppSettings;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  dataset,
  profile,
  settings,
}) => {
  const numericCols = useMemo(
    () => profile.columns.filter((c) => c.isNumeric),
    [profile.columns]
  );
  const nonIdNumericCols = useMemo(
    () => numericCols.filter((c) => !c.name.toLowerCase().endsWith('_id')),
    [numericCols]
  );

  const [distCol, setDistCol] = useState<string>(
    nonIdNumericCols[0]?.name || profile.columns[0]?.name || ''
  );
  const [xCol, setXCol] = useState<string>(
    nonIdNumericCols[0]?.name || numericCols[0]?.name || ''
  );
  const [yCol, setYCol] = useState<string>(
    nonIdNumericCols[1]?.name || nonIdNumericCols[0]?.name || ''
  );
  const [hoveredBin, setHoveredBin] = useState<number | null>(null);

  useEffect(() => {
    if (!profile.columns.some((c) => c.name === distCol)) {
      setDistCol(nonIdNumericCols[0]?.name || profile.columns[0]?.name || '');
    }
    if (!numericCols.some((c) => c.name === xCol)) {
      setXCol(nonIdNumericCols[0]?.name || numericCols[0]?.name || '');
    }
    if (!numericCols.some((c) => c.name === yCol)) {
      setYCol(nonIdNumericCols[1]?.name || nonIdNumericCols[0]?.name || '');
    }
  }, [profile.columns, numericCols, nonIdNumericCols, distCol, xCol, yCol]);

  const activeDistProfile = profile.columns.find((c) => c.name === distCol);

  // Build histogram bins or categorical bars
  const distributionBars = useMemo(() => {
    if (!activeDistProfile) return [];
    if (!activeDistProfile.isNumeric) {
      return activeDistProfile.topValues.map((tv) => ({
        label: tv.value,
        count: tv.count,
        pct: tv.pct,
      }));
    }

    const vals: number[] = [];
    for (const r of dataset.rows) {
      const raw = r[activeDistProfile.name];
      if (raw !== null && raw !== undefined && raw !== '') {
        const num = Number(String(raw).replace(/[$,%\s,]/g, ''));
        if (Number.isFinite(num)) vals.push(num);
      }
    }
    if (vals.length === 0) return [];
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const binCount = 10;
    const step = (max - min) / binCount || 1;
    const bins = Array.from({ length: binCount }, (_, idx) => {
      const start = min + idx * step;
      const end = start + step;
      return {
        label: `${start.toLocaleString(undefined, { maximumFractionDigits: 0 })}–${end.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
        count: 0,
        pct: 0,
      };
    });

    for (const v of vals) {
      const idx = Math.min(binCount - 1, Math.floor((v - min) / step));
      bins[idx].count += dataset.scaleFactor || 1;
    }

    const total = vals.length * (dataset.scaleFactor || 1);
    return bins.map((b) => ({
      ...b,
      count: Math.round(b.count),
      pct: total > 0 ? (b.count / total) * 100 : 0,
    }));
  }, [activeDistProfile, dataset.rows, dataset.scaleFactor]);

  const maxBarCount = Math.max(1, ...distributionBars.map((b) => b.count));

  // Build scatter points for X vs Y
  const scatterData = useMemo(() => {
    if (!xCol || !yCol) return { points: [], minX: 0, maxX: 1, minY: 0, maxY: 1 };
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < dataset.rows.length && pts.length < 160; i++) {
      const xv = Number(dataset.rows[i][xCol]);
      const yv = Number(dataset.rows[i][yCol]);
      if (Number.isFinite(xv) && Number.isFinite(yv)) {
        pts.push({ x: xv, y: yv });
      }
    }
    if (pts.length === 0) return { points: [], minX: 0, maxX: 1, minY: 0, maxY: 1 };
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    return {
      points: pts,
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
    };
  }, [dataset.rows, xCol, yCol]);

  const precision = settings.decimalPrecision;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
            Statistical{' '}
            <span className="bg-gradient-to-r from-accent-cyan to-accent-purple bg-clip-text text-transparent">
              Analytics Studio
            </span>
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-prose">
            Explore variable distributions, bivariate relationships, and Pearson correlation matrices across {dataset.name}.
          </p>
        </div>
      </section>

      {/* Top Charts Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Distribution Histogram / Bar Chart */}
        <div className="xl:col-span-7 bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-accent-cyan text-[22px]" aria-hidden="true">
                bar_chart
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Feature Distribution
              </h2>
            </div>

            <select
              aria-label="Select feature for distribution"
              value={distCol}
              onChange={(e) => setDistCol(e.target.value)}
              className="px-3 py-1.5 rounded-md bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface focus:outline-none focus:border-accent-cyan cursor-pointer"
            >
              {profile.columns.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          </header>

          {/* Bar Chart Visual */}
          <div className="bg-surface-container-low border border-outline-variant rounded-md p-4 flex flex-col gap-3 flex-1 justify-between">
            <div className="h-56 flex items-end gap-2 pt-6">
              {distributionBars.map((bar, idx) => {
                const heightPct = Math.max(4, (bar.count / maxBarCount) * 100);
                const isHovered = hoveredBin === idx;
                return (
                  <div
                    key={bar.label}
                    onMouseEnter={() => setHoveredBin(idx)}
                    onMouseLeave={() => setHoveredBin(null)}
                    className="flex-1 h-full flex flex-col justify-end items-center gap-1.5 group relative"
                  >
                    {isHovered && (
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-surface-container-highest border border-outline-variant text-[11px] font-mono text-on-surface whitespace-nowrap z-10 pointer-events-none">
                        {bar.count.toLocaleString()} ({bar.pct.toFixed(1)}%)
                      </div>
                    )}
                    <div
                      className="w-full rounded-t-sm bg-gradient-to-t from-primary to-accent-cyan transition-opacity duration-150 group-hover:opacity-90"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
              {distributionBars.map((bar) => (
                <span
                  key={bar.label}
                  className="flex-1 text-center font-mono text-[10px] text-on-surface-variant truncate"
                  title={bar.label}
                >
                  {bar.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Correlation Pairs Card */}
        <div className="xl:col-span-5 bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-accent-purple text-[22px]" aria-hidden="true">
                hub
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Top Feature Correlations
              </h2>
            </div>
            <span className="font-mono text-mono-sm text-on-surface-variant">Pearson r</span>
          </header>

          <div className="flex flex-col gap-2.5 flex-1 overflow-y-auto max-h-72">
            {profile.correlations.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-variant py-6 text-center">
                Need at least two non-ID numeric features to compute correlations.
              </p>
            ) : (
              profile.correlations.slice(0, 7).map((pair) => {
                const absR = Math.abs(pair.r);
                const isSelected =
                  (xCol === pair.colA && yCol === pair.colB) ||
                  (xCol === pair.colB && yCol === pair.colA);
                return (
                  <button
                    key={`${pair.colA}-${pair.colB}`}
                    type="button"
                    onClick={() => {
                      setXCol(pair.colA);
                      setYCol(pair.colB);
                    }}
                    className={`w-full text-left p-3 rounded-md border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-surface-container-high border-accent-cyan'
                        : 'bg-surface-container-low border-outline-variant hover:bg-surface-container-high/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-body text-body-sm text-on-surface truncate">
                        {formatColLabel(pair.colA)} × {formatColLabel(pair.colB)}
                      </span>
                      <span
                        className={`font-mono text-mono-sm tabular-nums ${
                          pair.r >= 0 ? 'text-accent-cyan' : 'text-accent-purple'
                        }`}
                      >
                        {pair.r >= 0 ? `+${pair.r.toFixed(2)}` : pair.r.toFixed(2)}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pair.r >= 0 ? 'bg-accent-cyan' : 'bg-accent-purple'
                        }`}
                        style={{ width: `${Math.min(100, absR * 100)}%` }}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Bivariate Scatter Plot */}
      {numericCols.length >= 2 && (
        <section className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-accent-cyan text-[22px]" aria-hidden="true">
                scatter_plot
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Bivariate Relationship Explorer
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-1.5 text-body-sm text-on-surface-variant">
                <span>X:</span>
                <select
                  value={xCol}
                  onChange={(e) => setXCol(e.target.value)}
                  className="px-2.5 py-1.5 rounded-md bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface"
                >
                  {numericCols.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-1.5 text-body-sm text-on-surface-variant">
                <span>Y:</span>
                <select
                  value={yCol}
                  onChange={(e) => setYCol(e.target.value)}
                  className="px-2.5 py-1.5 rounded-md bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface"
                >
                  {numericCols.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </header>

          <div className="bg-surface-container-low border border-outline-variant rounded-md p-4">
            <svg viewBox="0 0 760 240" className="w-full h-56" role="img" aria-label={`Scatter plot of ${xCol} versus ${yCol}`}>
              {/* Subtle grid */}
              {[40, 100, 160, 200].map((yPos) => (
                <line
                  key={yPos}
                  x1="48"
                  y1={yPos}
                  x2="740"
                  y2={yPos}
                  stroke="#1E2B58"
                  strokeDasharray="4 4"
                />
              ))}
              {scatterData.points.map((pt, idx) => {
                const spanX = scatterData.maxX - scatterData.minX || 1;
                const spanY = scatterData.maxY - scatterData.minY || 1;
                const cx = 56 + ((pt.x - scatterData.minX) / spanX) * 672;
                const cy = 205 - ((pt.y - scatterData.minY) / spanY) * 175;
                return (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r="4"
                    fill="#22D3EE"
                    fillOpacity="0.68"
                    stroke="#2563EB"
                    strokeWidth="1"
                  />
                );
              })}
              <text x="56" y="232" fill="#94A3B8" fontSize="11" fontFamily="Fira Code">
                {xCol}: {scatterData.minX.toLocaleString(undefined, { maximumFractionDigits: 1 })} →{' '}
                {scatterData.maxX.toLocaleString(undefined, { maximumFractionDigits: 1 })}
              </text>
              <text x="540" y="232" fill="#94A3B8" fontSize="11" fontFamily="Fira Code">
                {yCol}: {scatterData.minY.toLocaleString(undefined, { maximumFractionDigits: 1 })} →{' '}
                {scatterData.maxY.toLocaleString(undefined, { maximumFractionDigits: 1 })}
              </text>
            </svg>
          </div>
        </section>
      )}

      {/* Descriptive Statistics Table */}
      <section className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
        <header className="flex items-center justify-between gap-3">
          <h2 className="font-headline text-headline-sm text-on-surface">
            Numeric Descriptive Statistics
          </h2>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            {numericCols.length} Numeric Features
          </span>
        </header>

        <div className="bg-surface-container-low border border-outline-variant rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container">
                  <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant">Feature</th>
                  <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant text-right">Min</th>
                  <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant text-right">P25</th>
                  <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant text-right">Median</th>
                  <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant text-right">Mean</th>
                  <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant text-right">P75</th>
                  <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant text-right">Max</th>
                  <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant text-right">Std Dev</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {numericCols.map((col) => (
                  <tr key={col.name} className="hover:bg-surface-container-high/50 transition-colors">
                    <td className="px-4 py-2.5 font-body text-body-md text-on-surface">{col.name}</td>
                    <td className="px-4 py-2.5 font-mono text-mono-sm text-on-surface-variant tabular-nums text-right">
                      {col.min?.toLocaleString(undefined, { maximumFractionDigits: precision })}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-mono-sm text-on-surface-variant tabular-nums text-right">
                      {col.p25?.toLocaleString(undefined, { maximumFractionDigits: precision })}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-mono-sm text-accent-cyan tabular-nums text-right">
                      {col.median?.toLocaleString(undefined, { maximumFractionDigits: precision })}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-mono-sm text-on-surface tabular-nums text-right">
                      {col.mean?.toLocaleString(undefined, { maximumFractionDigits: precision })}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-mono-sm text-on-surface-variant tabular-nums text-right">
                      {col.p75?.toLocaleString(undefined, { maximumFractionDigits: precision })}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-mono-sm text-on-surface-variant tabular-nums text-right">
                      {col.max?.toLocaleString(undefined, { maximumFractionDigits: precision })}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-mono-sm text-accent-purple tabular-nums text-right">
                      {col.stdDev?.toLocaleString(undefined, { maximumFractionDigits: precision })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
