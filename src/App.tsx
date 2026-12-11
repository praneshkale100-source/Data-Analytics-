import React, { useEffect, useMemo, useState } from 'react';
import { getInitialDatasets } from './data/sampleDatasets';
import {
  AppSettings,
  DatasetRecord,
  NavView,
  TimeframeRange,
} from './types/dataset';
import {
  exportDatasetToCsv,
  parseCsvText,
  profileDataset,
} from './utils/datasetEngine';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewView } from './components/OverviewView';
import { DataQualityView } from './components/DataQualityView';
import { AnalyticsView } from './components/AnalyticsView';
import { InsightsView } from './components/InsightsView';
import { PredictionView } from './components/PredictionView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { HelpView } from './components/HelpView';

const DEFAULT_SETTINGS: AppSettings = {
  defaultRange: '7d',
  outlierMethod: 'iqr_1_5',
  defaultImputeNumeric: 'median',
  defaultImputeCategorical: 'mode',
  decimalPrecision: 2,
  compactTables: false,
};

const SETTINGS_STORAGE_KEY = 'apexdata_ai_settings_v1';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // Ignore storage read errors
    }
    return DEFAULT_SETTINGS;
  });

  const [initialPresets] = useState<DatasetRecord[]>(() => getInitialDatasets());
  const [datasets, setDatasets] = useState<DatasetRecord[]>(initialPresets);
  const [activeDatasetId, setActiveDatasetId] = useState<string>(initialPresets[0].id);
  const [activeView, setActiveView] = useState<NavView>('overview');
  const [range, setRange] = useState<TimeframeRange>(settings.defaultRange);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isProfiling, setIsProfiling] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'info' | 'error' } | null>(
    null
  );

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage write errors
    }
  }, [settings]);

  const showToast = (message: string, type: 'info' | 'error' = 'info') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const activeDataset = useMemo(
    () => datasets.find((d) => d.id === activeDatasetId) || datasets[0],
    [datasets, activeDatasetId]
  );

  const profile = useMemo(
    () => profileDataset(activeDataset, settings, range),
    [activeDataset, settings, range]
  );

  const canResetActive = useMemo(() => {
    const preset = initialPresets.find((p) => p.id === activeDataset.id);
    if (!preset) return false;
    return (
      preset.rows.length !== activeDataset.rows.length ||
      preset.headers.length !== activeDataset.headers.length ||
      activeDataset.lastProfiledLabel === 'Cleaned just now'
    );
  }, [activeDataset, initialPresets]);

  const handleFileUpload = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (ext === 'xlsx' || ext === 'xls') {
      showToast(
        'Binary Excel files (.xlsx/.xls) should be saved as UTF-8 CSV or JSON for browser profiling.',
        'error'
      );
      return;
    }

    try {
      setIsProfiling(true);
      const text = await file.text();
      const { headers, rows } = parseCsvText(text);
      const newRecord: DatasetRecord = {
        id: `upload-${Date.now()}`,
        name: file.name,
        format: ext === 'json' ? 'JSON Array' : ext === 'tsv' ? 'UTF-8 TSV' : 'UTF-8 CSV',
        uploadedAt: new Date().toISOString(),
        lastProfiledLabel: 'Just now',
        isPreset: false,
        scaleFactor: 1,
        headers,
        rows,
      };
      setDatasets((prev) => [newRecord, ...prev]);
      setActiveDatasetId(newRecord.id);
      setRange('all');
      showToast(`Profiled ${file.name} (${rows.length.toLocaleString()} rows, ${headers.length} columns)`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to parse uploaded file.',
        'error'
      );
    } finally {
      setTimeout(() => setIsProfiling(false), 260);
    }
  };

  const handleReprofile = () => {
    setIsProfiling(true);
    setTimeout(() => {
      setDatasets((prev) =>
        prev.map((ds) =>
          ds.id === activeDataset.id
            ? { ...ds, lastProfiledLabel: 'Just now' }
            : ds
        )
      );
      setIsProfiling(false);
      showToast(`Re-profiled ${activeDataset.name}`);
    }, 320);
  };

  const updateActiveDataset = (updater: (ds: DatasetRecord) => DatasetRecord) => {
    setDatasets((prev) =>
      prev.map((ds) => (ds.id === activeDataset.id ? updater(ds) : ds))
    );
  };

  const getFillValue = (colName: string) => {
    const colProf = profile.columns.find((c) => c.name === colName);
    if (!colProf) return '';
    if (colProf.isNumeric) {
      if (settings.defaultImputeNumeric === 'zero') return 0;
      if (settings.defaultImputeNumeric === 'mean') {
        return Number((colProf.mean ?? 0).toFixed(settings.decimalPrecision));
      }
      return Number((colProf.median ?? 0).toFixed(settings.decimalPrecision));
    }
    if (settings.defaultImputeCategorical === 'unknown') return 'Unknown';
    return colProf.topValues[0]?.value ?? 'Unknown';
  };

  const handleImputeAll = () => {
    const fills: Record<string, string | number> = {};
    for (const col of profile.columns) {
      if (col.missingPct > 0) {
        fills[col.name] = getFillValue(col.name);
      }
    }
    updateActiveDataset((ds) => ({
      ...ds,
      lastProfiledLabel: 'Cleaned just now',
      rows: ds.rows.map((row) => {
        const next = { ...row };
        for (const key of Object.keys(fills)) {
          if (next[key] === null || next[key] === undefined || next[key] === '') {
            next[key] = fills[key];
          }
        }
        return next;
      }),
    }));
    showToast(`Imputed missing cells across ${Object.keys(fills).length} columns`);
  };

  const handleImputeColumn = (colName: string) => {
    const fillVal = getFillValue(colName);
    updateActiveDataset((ds) => ({
      ...ds,
      lastProfiledLabel: 'Cleaned just now',
      rows: ds.rows.map((row) =>
        row[colName] === null || row[colName] === undefined || row[colName] === ''
          ? { ...row, [colName]: fillVal }
          : row
      ),
    }));
    showToast(`Imputed missing values in ${colName}`);
  };

  const handleRemoveDuplicates = () => {
    updateActiveDataset((ds) => {
      const seen = new Set<string>();
      const deduped = ds.rows.filter((row) => {
        const key = ds.headers.map((h) => String(row[h] ?? '')).join('\u0001');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      return {
        ...ds,
        lastProfiledLabel: 'Cleaned just now',
        rows: deduped,
      };
    });
    showToast(`Removed duplicate rows from ${activeDataset.name}`);
  };

  const handleDropColumn = (colName: string) => {
    if (activeDataset.headers.length <= 2) return;
    updateActiveDataset((ds) => ({
      ...ds,
      lastProfiledLabel: 'Cleaned just now',
      headers: ds.headers.filter((h) => h !== colName),
      rows: ds.rows.map((r) => {
        const copy = { ...r };
        delete copy[colName];
        return copy;
      }),
    }));
    showToast(`Dropped column ${colName}`);
  };

  const handleResetDataset = () => {
    const original = initialPresets.find((p) => p.id === activeDataset.id);
    if (!original) return;
    setDatasets((prev) =>
      prev.map((ds) => (ds.id === original.id ? original : ds))
    );
    showToast(`Restored original ${original.name}`);
  };

  const handleDeleteDataset = (id: string) => {
    setDatasets((prev) => {
      const remaining = prev.filter((d) => d.id !== id);
      if (activeDatasetId === id && remaining.length > 0) {
        setActiveDatasetId(remaining[0].id);
      }
      return remaining;
    });
    showToast('Removed uploaded dataset');
  };

  const handleExportCsv = () => {
    const csv = exportDatasetToCsv(activeDataset);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const baseName = activeDataset.name.replace(/\.[^.]+$/, '');
    a.download = `${baseName}_cleaned.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${baseName}_cleaned.csv`);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-on-background">
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        onFileUpload={handleFileUpload}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeView={activeView}
          datasets={datasets}
          activeDataset={activeDataset}
          onSelectDataset={(id) => {
            setActiveDatasetId(id);
            showToast(`Loaded ${datasets.find((d) => d.id === id)?.name || 'dataset'}`);
          }}
          onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
          onNavigate={setActiveView}
          onExportCsv={handleExportCsv}
        />

        <main className="flex-1 p-6 lg:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
          {activeView === 'overview' && (
            <OverviewView
              dataset={activeDataset}
              profile={profile}
              range={range}
              onChangeRange={setRange}
              onReprofile={handleReprofile}
              isProfiling={isProfiling}
              onFileUpload={handleFileUpload}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'data-quality' && (
            <DataQualityView
              dataset={activeDataset}
              profile={profile}
              settings={settings}
              canReset={canResetActive}
              onImputeAll={handleImputeAll}
              onImputeColumn={handleImputeColumn}
              onRemoveDuplicates={handleRemoveDuplicates}
              onDropColumn={handleDropColumn}
              onResetDataset={handleResetDataset}
              onExportCsv={handleExportCsv}
            />
          )}

          {activeView === 'analytics' && (
            <AnalyticsView dataset={activeDataset} profile={profile} settings={settings} />
          )}

          {activeView === 'ai-insights' && (
            <InsightsView
              dataset={activeDataset}
              profile={profile}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'prediction' && (
            <PredictionView dataset={activeDataset} profile={profile} />
          )}

          {activeView === 'reports' && (
            <ReportsView
              dataset={activeDataset}
              profile={profile}
              onExportCsv={handleExportCsv}
              onNotify={(msg) => showToast(msg)}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={(next) => {
                setSettings(next);
                showToast('Preferences saved');
              }}
              datasets={datasets}
              activeDatasetId={activeDataset.id}
              onSelectDataset={(id) => {
                setActiveDatasetId(id);
                setActiveView('overview');
              }}
              onDeleteDataset={handleDeleteDataset}
            />
          )}

          {activeView === 'help' && (
            <HelpView
              datasets={datasets}
              onSelectDataset={(id) => setActiveDatasetId(id)}
              onNavigate={setActiveView}
            />
          )}
        </main>
      </div>

      {/* Transient Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-md border shadow-xl flex items-center gap-2.5 max-w-sm ${
            toast.type === 'error'
              ? 'bg-error-container border-error text-on-error-container'
              : 'bg-surface-container-high border-primary/50 text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
            {toast.type === 'error' ? 'error' : 'check_circle'}
          </span>
          <span className="font-body text-body-sm">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-2 text-on-surface-variant hover:text-on-surface cursor-pointer"
            aria-label="Dismiss notification"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}
    </div>
  );
}
