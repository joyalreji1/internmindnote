import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { HUB_PROJECTS, HubProject } from '@/config/projects';
import { ArrowLeft, ExternalLink, Layers, Menu, RotateCw, X } from 'lucide-react';

interface HubNavbarProps {
  activeProject?: HubProject;
  onReloadFrame?: () => void;
}

export const HubNavbar: React.FC<HubNavbarProps> = ({ activeProject, onReloadFrame }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 min-w-0">
          {activeProject ? (
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-navy-900 text-xs font-semibold transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </Link>
          ) : (
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-navy-900 text-white flex items-center justify-center shadow-xs">
                <Layers className="w-5 h-5 text-blue-400" />
              </div>
              <div className="leading-tight">
                <span className="font-display font-bold text-base text-navy-900 block">
                  College Project Hub
                </span>
                <span className="text-[11px] text-slate-500 hidden sm:block">
                  Unified Academic Platform
                </span>
              </div>
            </Link>
          )}

          {activeProject && (
            <div className="hidden sm:flex items-center gap-2 min-w-0">
              <span className="text-slate-300">/</span>
              <span className="font-display font-bold text-sm text-navy-900 truncate">
                {activeProject.name}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono text-[10px]">
                {activeProject.portLabel}
              </span>
            </div>
          )}
        </div>

        {/* Desktop Project Navigation */}
        <nav className="hidden lg:flex items-center gap-1">
          {HUB_PROJECTS.map((proj) => (
            <NavLink
              key={proj.id}
              to={`/projects/${proj.id}`}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-navy-900 text-white font-semibold'
                    : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100'
                }`
              }
            >
              {proj.name}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          {activeProject && onReloadFrame && (
            <button
              onClick={onReloadFrame}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors"
              title="Reload embedded project"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Reload
            </button>
          )}
          {activeProject && (
            <a
              href={activeProject.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold transition-colors"
            >
              <span>Open in New Tab</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5 shadow-md">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-lg text-xs font-semibold text-navy-900 bg-slate-100"
          >
            Hub Landing Page
          </Link>
          {HUB_PROJECTS.map((proj) => (
            <NavLink
              key={proj.id}
              to={`/projects/${proj.id}`}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-lg text-xs font-medium ${
                  isActive ? 'bg-navy-900 text-white' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              {proj.name}
            </NavLink>
          ))}
          {activeProject && (
            <a
              href={activeProject.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50"
            >
              <span>Open {activeProject.name} in New Tab</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}
    </header>
  );
};
