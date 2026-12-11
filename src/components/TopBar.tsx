import React, { useState, useRef, useEffect } from 'react';
import { DatasetRecord, NavView } from '../types/dataset';

interface TopBarProps {
  activeView: NavView;
  datasets: DatasetRecord[];
  activeDataset: DatasetRecord;
  onSelectDataset: (id: string) => void;
  onToggleMobileMenu: () => void;
  onNavigate: (view: NavView) => void;
  onExportCsv: () => void;
}

const VIEW_LABELS: Record<NavView, string> = {
  overview: 'Overview & Dataset',
  'data-quality': 'Data Quality',
  analytics: 'Analytics',
  'ai-insights': 'AI Insights',
  prediction: 'Prediction',
  reports: 'Reports',
  settings: 'Settings',
  help: 'Help & Support',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  datasets,
  activeDataset,
  onSelectDataset,
  onToggleMobileMenu,
  onNavigate,
  onExportCsv,
}) => {
  const [datasetMenuOpen, setDatasetMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const datasetRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (datasetRef.current && !datasetRef.current.contains(e.target as Node)) {
        setDatasetMenuOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="h-16 border-b border-outline-variant bg-surface px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          id="mobile-menu-btn"
          type="button"
          onClick={onToggleMobileMenu}
          aria-label="Toggle navigation"
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-container-high text-on-surface border border-outline-variant cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            menu
          </span>
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-body-md min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="font-body text-body-md text-accent-cyan hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            Dashboard
          </button>
          <span
            className="material-symbols-outlined text-on-surface-variant text-[16px] shrink-0"
            aria-hidden="true"
          >
            chevron_right
          </span>
          <span className="font-body text-body-md text-on-surface truncate">
            {VIEW_LABELS[activeView]}
          </span>
        </nav>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {/* Active Dataset Switcher */}
        <div className="relative hidden sm:block" ref={datasetRef}>
          <button
            type="button"
            onClick={() => setDatasetMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant hover:bg-surface-container-high transition-colors duration-150 cursor-pointer"
            title="Switch active dataset"
          >
            <span className="w-2 h-2 rounded-full bg-success shrink-0" aria-hidden="true" />
            <span id="active-dataset-pill" className="font-mono text-mono-sm text-on-surface max-w-[200px] truncate">
              {activeDataset.name}
            </span>
            <span className="material-symbols-outlined text-on-surface-variant text-[16px]" aria-hidden="true">
              expand_more
            </span>
          </button>

          {datasetMenuOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-md bg-surface-container border border-outline-variant shadow-xl py-1.5 z-40">
              <p className="px-3 py-1.5 font-label text-label-sm text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">
                Available Datasets
              </p>
              <div className="max-h-60 overflow-y-auto py-1">
                {datasets.map((ds) => {
                  const selected = ds.id === activeDataset.id;
                  return (
                    <button
                      key={ds.id}
                      type="button"
                      onClick={() => {
                        onSelectDataset(ds.id);
                        setDatasetMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-body-sm transition-colors cursor-pointer ${
                        selected
                          ? 'bg-primary/15 text-on-surface'
                          : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                      }`}
                    >
                      <span className="font-mono text-mono-sm truncate">{ds.name}</span>
                      {selected && (
                        <span className="material-symbols-outlined text-success text-[16px] shrink-0" aria-hidden="true">
                          check
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* User Account Menu */}
        <div className="relative" ref={userRef}>
          <button
            type="button"
            onClick={() => setUserMenuOpen((prev) => !prev)}
            className="inline-flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full bg-surface-container border border-outline-variant hover:bg-surface-container-high transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <span className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-secondary text-on-primary font-label text-label-md flex items-center justify-center shrink-0">
              P
            </span>
            <span className="font-label text-label-md text-on-surface hidden sm:inline">
              Pranesh
            </span>
            <span
              className="material-symbols-outlined text-on-surface-variant text-[18px]"
              aria-hidden="true"
            >
              expand_more
            </span>
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-md bg-surface-container border border-outline-variant shadow-xl py-1.5 z-40">
              <div className="px-3 py-2 border-b border-outline-variant">
                <p className="font-title text-label-lg text-on-surface">Pranesh Kale</p>
                <p className="font-body text-body-sm text-on-surface-variant truncate">
                  Data Science Lead
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onExportCsv();
                  setUserMenuOpen(false);
                }}
                className="w-full px-3 py-2 text-left flex items-center gap-2.5 font-body text-body-sm text-on-surface hover:bg-surface-container-high cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px] text-accent-cyan" aria-hidden="true">
                  download
                </span>
                <span>Export Active CSV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('settings');
                  setUserMenuOpen(false);
                }}
                className="w-full px-3 py-2 text-left flex items-center gap-2.5 font-body text-body-sm text-on-surface hover:bg-surface-container-high cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
                  settings
                </span>
                <span>Workspace Settings</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('help');
                  setUserMenuOpen(false);
                }}
                className="w-full px-3 py-2 text-left flex items-center gap-2.5 font-body text-body-sm text-on-surface hover:bg-surface-container-high cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
                  help
                </span>
                <span>Documentation</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
