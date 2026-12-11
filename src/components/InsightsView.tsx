import React, { useState } from 'react';
import { DataInsight, DatasetProfile, DatasetRecord, NavView } from '../types/dataset';

interface InsightsViewProps {
  dataset: DatasetRecord;
  profile: DatasetProfile;
  onNavigate: (view: NavView) => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  dataset,
  profile,
  onNavigate,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | DataInsight['category']>('all');

  const filteredInsights = profile.insights.filter(
    (ins) => categoryFilter === 'all' || ins.category === categoryFilter
  );

  const badgeStyle = (severity: DataInsight['severity']) => {
    switch (severity) {
      case 'warning':
        return 'bg-warning-container text-on-warning-container border-warning/30';
      case 'success':
        return 'bg-success-container text-on-success-container border-success/30';
      case 'purple':
        return 'bg-secondary-container text-on-secondary-container border-accent-purple/30';
      default:
        return 'bg-primary-container text-on-primary-container border-primary/40';
    }
  };

  const iconForCategory = (cat: DataInsight['category']) => {
    switch (cat) {
      case 'quality':
        return 'verified_user';
      case 'correlation':
        return 'hub';
      case 'anomaly':
        return 'warning';
      case 'distribution':
        return 'bar_chart';
      case 'recommendation':
        return 'tips_and_updates';
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
            Automated{' '}
            <span className="bg-gradient-to-r from-accent-cyan to-accent-purple bg-clip-text text-transparent">
              Intelligence &amp; Findings
            </span>
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-prose">
            Statistical discoveries, anomaly flags, correlation drivers, and cleaning recommendations extracted from {dataset.name}.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-md bg-surface-container border border-outline-variant self-start md:self-auto">
          {(
            [
              { id: 'all', label: 'All Findings' },
              { id: 'quality', label: 'Quality' },
              { id: 'correlation', label: 'Correlations' },
              { id: 'anomaly', label: 'Anomalies' },
              { id: 'recommendation', label: 'Segments' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 rounded-sm font-label text-label-md transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter === tab.id
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Insight Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredInsights.map((insight) => (
          <article
            key={insight.id}
            className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-md bg-surface-container-high border border-outline-variant text-accent-cyan flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {iconForCategory(insight.category)}
                    </span>
                  </div>
                  <span className="font-body text-body-sm text-on-surface-variant capitalize">
                    {insight.category} · {insight.timestamp}
                  </span>
                </div>
                {insight.metric && (
                  <span
                    className={`px-2.5 py-0.5 rounded-full border font-mono text-mono-sm tabular-nums shrink-0 ${badgeStyle(
                      insight.severity
                    )}`}
                  >
                    {insight.metric}
                  </span>
                )}
              </div>

              <h2 className="font-headline text-headline-sm text-on-surface">
                {insight.title}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                {insight.description}
              </p>
            </div>

            {insight.actionView && (
              <div className="pt-3 border-t border-outline-variant flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate(insight.actionView!)}
                  className="inline-flex items-center gap-1.5 font-label text-label-md text-accent-cyan hover:underline cursor-pointer"
                >
                  <span>Inspect in Workspace</span>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            )}
          </article>
        ))}
      </section>

      {/* Categorical Concentration Breakdown */}
      <section className="bg-surface-container border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
        <header className="flex items-center justify-between gap-3">
          <h2 className="font-headline text-headline-sm text-on-surface">
            Key Categorical Segment Concentration
          </h2>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            {profile.categoricalColumns} Categorical Features
          </span>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {profile.columns
            .filter((c) => !c.isNumeric && c.topValues.length > 0)
            .slice(0, 6)
            .map((col) => (
              <div
                key={col.name}
                className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-on-surface">{col.name}</span>
                  <span className="font-mono text-mono-sm text-accent-purple">
                    {col.uniqueCount} unique
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  {col.topValues.slice(0, 3).map((tv) => (
                    <div key={tv.value} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface truncate">{tv.value}</span>
                        <span className="font-mono text-on-surface-variant tabular-nums">
                          {tv.pct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-primary to-accent-purple"
                          style={{ width: `${tv.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
};
