import React from 'react';
import { NavView } from '../types/dataset';

interface SidebarProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  onFileUpload: (file: File) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const MAIN_NAV: Array<{ id: NavView; label: string; icon: string }> = [
  { id: 'overview', label: 'Overview & Dataset', icon: 'home' },
  { id: 'data-quality', label: 'Data Quality', icon: 'verified_user' },
  { id: 'analytics', label: 'Analytics', icon: 'analytics' },
  { id: 'ai-insights', label: 'AI Insights', icon: 'auto_awesome' },
  { id: 'prediction', label: 'Prediction', icon: 'psychology' },
  { id: 'reports', label: 'Reports', icon: 'description' },
];

const TOOLS_NAV: Array<{ id: NavView; label: string; icon: string }> = [
  { id: 'settings', label: 'Settings', icon: 'settings' },
  { id: 'help', label: 'Help & Support', icon: 'help' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onNavigate,
  onFileUpload,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileUpload(file);
      e.target.value = '';
      onCloseMobile();
    }
  };

  const handleNavClick = (view: NavView) => {
    onNavigate(view);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-col gap-6">
        {/* Brand Mark */}
        <div className="flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => handleNavClick('overview')}
            className="flex items-center gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan rounded-md"
          >
            <div className="w-10 h-10 rounded-md bg-gradient-to-br from-accent-cyan via-primary to-secondary flex items-center justify-center shadow-lg shadow-primary/30 shrink-0">
              <span className="material-symbols-outlined text-on-primary text-[22px]" aria-hidden="true">
                bar_chart
              </span>
            </div>
            <div>
              <p className="font-headline text-title-md text-on-surface leading-tight whitespace-nowrap">
                ApexData AI
              </p>
              <p className="font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                Data Intelligence
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Main Navigation */}
        <nav aria-label="Main Navigation" className="flex flex-col gap-1.5">
          <p className="px-3 pb-1 font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
            Main Navigation
          </p>
          {MAIN_NAV.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-left transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
                  isActive
                    ? 'bg-gradient-to-r from-primary to-primary-container text-on-primary shadow-lg shadow-primary/25'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="font-label text-label-lg truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Settings & Tools */}
        <nav aria-label="Settings and Tools" className="flex flex-col gap-1.5">
          <p className="px-3 pb-1 font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
            Settings &amp; Tools
          </p>
          {TOOLS_NAV.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-left transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
                  isActive
                    ? 'bg-gradient-to-r from-primary to-primary-container text-on-primary shadow-lg shadow-primary/25'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="font-label text-label-lg truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Upload Dataset Card */}
      <div className="flex flex-col gap-4 pt-6">
        <article className="bg-surface-container border border-primary/40 rounded-lg p-4 flex flex-col gap-3">
          <header className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-primary/20 text-accent-cyan flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                auto_awesome
              </span>
            </div>
            <div className="min-w-0">
              <h3 className="font-title text-label-lg text-on-surface">Upload Dataset</h3>
              <p className="font-body text-body-sm text-on-surface-variant text-balance">
                CSV, TSV, or JSON up to 250 MB
              </p>
            </div>
          </header>
          <footer>
            <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-gradient-to-r from-primary to-secondary text-on-primary hover:opacity-95 transition-opacity duration-150 shadow-lg shadow-primary/25 cursor-pointer whitespace-nowrap">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                cloud_upload
              </span>
              <span className="font-label text-label-lg">Choose File</span>
              <input
                type="file"
                accept=".csv,.tsv,.json,.txt,.xlsx,.xls"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </footer>
        </article>
        <p className="text-center font-body text-body-sm text-on-surface-variant">
          © 2026 ApexData AI
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        id="app-sidebar"
        className="hidden lg:flex w-64 shrink-0 bg-surface border-r border-outline-variant min-h-screen flex-col justify-between p-5 sticky top-0 h-screen overflow-y-auto"
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-background/80 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-surface border-r border-outline-variant min-h-screen flex flex-col justify-between p-5 z-10 overflow-y-auto">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
