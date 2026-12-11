import React, { useEffect, useMemo, useState } from 'react';
import { DatasetProfile, DatasetRecord } from '../types/dataset';
import { formatColLabel, trainLinearModel } from '../utils/datasetEngine';

interface PredictionViewProps {
  dataset: DatasetRecord;
  profile: DatasetProfile;
}

export const PredictionView: React.FC<PredictionViewProps> = ({ dataset, profile }) => {
  const numericCols = useMemo(
    () => profile.columns.filter((c) => c.isNumeric && !c.name.toLowerCase().endsWith('_id')),
    [profile.columns]
  );

  const defaultTarget = useMemo(() => {
    const preferred = numericCols.find(
      (c) =>
        c.name.includes('purchase') ||
        c.name.includes('mrr') ||
        c.name.includes('revenue') ||
        c.name.includes('cost')
    );
    return preferred?.name || numericCols[0]?.name || '';
  }, [numericCols]);

  const [targetCol, setTargetCol] = useState<string>(defaultTarget);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [simValues, setSimValues] = useState<Record<string, number>>({});

  useEffect(() => {
    setTargetCol(defaultTarget);
  }, [defaultTarget, dataset.id]);

  useEffect(() => {
    const available = numericCols
      .filter((c) => c.name !== targetCol)
      .slice(0, 4)
      .map((c) => c.name);
    setSelectedFeatures(available);

    const defaults: Record<string, number> = {};
    for (const c of numericCols) {
      defaults[c.name] = Number((c.median ?? c.mean ?? 0).toFixed(2));
    }
    setSimValues(defaults);
  }, [targetCol, numericCols]);

  const model = useMemo(() => {
    if (!targetCol || selectedFeatures.length === 0) return null;
    return trainLinearModel(dataset.rows, targetCol, selectedFeatures);
  }, [dataset.rows, targetCol, selectedFeatures]);

  const toggleFeature = (name: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(name)
        ? prev.length > 1
          ? prev.filter((f) => f !== name)
          : prev
        : [...prev, name]
    );
  };

  const simulatedPrediction = useMemo(() => {
    if (!model) return null;
    let total = model.intercept;
    for (const coef of model.coefficients) {
      total += coef.weight * (simValues[coef.feature] ?? 0);
    }
    return total;
  }, [model, simValues]);

  // Bounds for actual vs predicted plot
  const plotBounds = useMemo(() => {
    if (!model || model.predictions.length === 0) return { min: 0, max: 1 };
    const vals = model.predictions.flatMap((p) => [p.actual, p.predicted]);
    return { min: Math.min(...vals), max: Math.max(...vals) };
  }, [model]);

  if (numericCols.length < 2) {
    return (
      <div className="bg-surface-container border border-outline-variant rounded-lg p-8 text-center flex flex-col items-center gap-3">
        <span className="material-symbols-outlined text-accent-purple text-[36px]">psychology</span>
        <h1 className="font-headline text-headline-md text-on-surface">
          Insufficient Numeric Features for Regression
        </h1>
        <p className="font-body text-body-md text-on-surface-variant max-w-md">
          Predictive modeling requires at least two non-ID numeric columns in {dataset.name}. Upload a dataset with multiple numeric columns to train a model.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
            Predictive{' '}
            <span className="bg-gradient-to-r from-accent-cyan to-accent-purple bg-clip-text text-transparent">
              Modeling Workbench
            </span>
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-prose">
            Train a regularized multi-feature linear regression model directly on {dataset.name} and test what-if scenarios in real time.
          </p>
        </div>
      </section>

      {/* Configuration & Evaluation Row */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: Target & Feature Picker */}
        <div className="xl:col-span-5 bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <header className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-accent-cyan text-[22px]" aria-hidden="true">
              tune
            </span>
            <h2 className="font-headline text-headline-sm text-on-surface">
              Model Configuration
            </h2>
          </header>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface-variant">
              Target Variable (Predict)
            </span>
            <select
              value={targetCol}
              onChange={(e) => setTargetCol(e.target.value)}
              className="px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface focus:outline-none focus:border-accent-cyan"
            >
              {numericCols.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-col gap-2">
            <span className="font-label text-label-md text-on-surface-variant">
              Predictor Features ({selectedFeatures.length} selected)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
              {numericCols
                .filter((c) => c.name !== targetCol)
                .map((col) => {
                  const checked = selectedFeatures.includes(col.name);
                  return (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() => toggleFeature(col.name)}
                      className={`px-3 py-2 rounded-md border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        checked
                          ? 'bg-primary/15 border-primary text-on-surface'
                          : 'bg-surface-container-low border-outline-variant text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      <span className="font-mono text-mono-sm truncate">{col.name}</span>
                      <span className="material-symbols-outlined text-[16px] shrink-0">
                        {checked ? 'check_box' : 'check_box_outline_blank'}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Right: Metrics + Actual vs Predicted Plot */}
        <div className="xl:col-span-7 bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-accent-purple text-[22px]" aria-hidden="true">
                psychology
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Model Fit &amp; Validation
              </h2>
            </div>
            {model && (
              <span className="font-mono text-mono-sm text-on-surface-variant">
                n = {model.sampleSize.toLocaleString()} complete rows
              </span>
            )}
          </header>

          {model ? (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant">
                  <span className="font-body text-body-sm text-on-surface-variant block">
                    R² Score
                  </span>
                  <span className="font-headline text-headline-md text-accent-cyan tabular-nums">
                    {(model.rSquared * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant">
                  <span className="font-body text-body-sm text-on-surface-variant block">
                    RMSE
                  </span>
                  <span className="font-headline text-headline-md text-on-surface tabular-nums">
                    {model.rmse.toLocaleString()}
                  </span>
                </div>
                <div className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant">
                  <span className="font-body text-body-sm text-on-surface-variant block">
                    MAE
                  </span>
                  <span className="font-headline text-headline-md text-on-surface tabular-nums">
                    {model.mae.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="bg-surface-container-low border border-outline-variant rounded-md p-3">
                <svg viewBox="0 0 600 180" className="w-full h-44" role="img" aria-label="Actual versus predicted plot">
                  <line x1="40" y1="160" x2="570" y2="20" stroke="#475569" strokeDasharray="4 4" />
                  {model.predictions.map((pt, i) => {
                    const span = plotBounds.max - plotBounds.min || 1;
                    const cx = 40 + ((pt.actual - plotBounds.min) / span) * 530;
                    const cy = 160 - ((pt.predicted - plotBounds.min) / span) * 140;
                    return (
                      <circle
                        key={i}
                        cx={cx}
                        cy={cy}
                        r="3.5"
                        fill="#A855F7"
                        fillOpacity="0.72"
                      />
                    );
                  })}
                  <text x="40" y="174" fill="#94A3B8" fontSize="10" fontFamily="Fira Code">
                    Actual vs Predicted ({targetCol}) · Dashed line = Ideal 1:1 Fit
                  </text>
                </svg>
              </div>
            </>
          ) : (
            <p className="font-body text-body-md text-on-surface-variant py-8 text-center">
              Not enough non-missing rows across selected features to fit a model. Impute missing values in Data Quality first.
            </p>
          )}
        </div>
      </section>

      {/* Feature Importance + Interactive What-If Simulator */}
      {model && (
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          <div className="xl:col-span-6 bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Normalized Feature Importance
            </h2>
            <div className="flex flex-col gap-3">
              {[...model.coefficients]
                .sort((a, b) => b.importancePct - a.importancePct)
                .map((coef) => (
                  <div key={coef.feature} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-body-sm">
                      <span className="font-mono text-on-surface">{coef.feature}</span>
                      <span className="font-mono text-accent-cyan tabular-nums">
                        {coef.importancePct}% (β = {coef.weight >= 0 ? '+' : ''}
                        {coef.weight.toFixed(2)})
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-accent-purple"
                        style={{ width: `${coef.importancePct}%` }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          </div>

          <div className="xl:col-span-6 bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Interactive What-If Simulator
                </h2>
                <span className="font-mono text-mono-sm text-accent-cyan">Live Inference</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {model.coefficients.map((coef) => {
                  const colProf = profile.columns.find((c) => c.name === coef.feature);
                  const min = colProf?.min ?? 0;
                  const max = colProf?.max ?? 100;
                  const val = simValues[coef.feature] ?? 0;
                  return (
                    <label
                      key={coef.feature}
                      className="p-3 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-variant truncate">
                          {formatColLabel(coef.feature)}
                        </span>
                        <span className="font-mono text-on-surface tabular-nums">
                          {val.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={(max - min) / 100 || 0.1}
                        value={val}
                        onChange={(e) =>
                          setSimValues((prev) => ({
                            ...prev,
                            [coef.feature]: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-primary cursor-pointer"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="p-4 rounded-md bg-surface-container-low border border-primary/40 flex items-center justify-between gap-4">
              <div>
                <span className="font-body text-body-sm text-on-surface-variant block">
                  Predicted {formatColLabel(targetCol)}
                </span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Based on {selectedFeatures.length} active predictors
                </span>
              </div>
              <span className="font-headline text-headline-lg text-accent-cyan tabular-nums">
                {simulatedPrediction !== null
                  ? simulatedPrediction.toLocaleString(undefined, { maximumFractionDigits: 2 })
                  : '—'}
              </span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
